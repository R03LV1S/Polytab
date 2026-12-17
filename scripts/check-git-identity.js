#!/usr/bin/env node
/**
 * scripts/check-git-identity.js
 * PolyTab identity/credential pre-flight guard (INV-IDENTITY-01). FAIL-CLOSED.
 *
 * WHY: this machine hosts multiple projects (PolyTab/R03LV1S, GRA/GlobalRestitutionAlliance,
 * Monolith/MonolithBeta) and agent sessions switch the global `gh auth` active account.
 * Commits/pushes under the wrong account = cross-contamination. Never assume - verify.
 *
 * CHECKS:
 *   G1 (FAIL) repo-local git identity email must map to R03LV1S (commit attribution)
 *   G2 (FAIL) remote URL owner path must be R03LV1S/Polytab
 *   G3 (FAIL) effective push credential must belong to R03LV1S:
 *       - token embedded in remote URL -> token owner verified via GitHub API
 *       - tokenless URL               -> active `gh` account must be R03LV1S
 *   G4 (PASS/INFO) embedded token present -> STANDING OWNER DECISION 2026-12-17: retained
 *                    for multi-agent use; owner re-verified via G3 every run; do not rotate
 *                    or replace without explicit owner sign-off
 *   G5 (WARN) gh active account drift -> fatal only once the URL is tokenless (G3b)
 *
 * Exit 0 = no FAILs (warnings allowed). Exit 1 = any FAIL -> do NOT commit/push.
 * Usage: node scripts/check-git-identity.js [--json]
 * NOTE: PolyTab-specific. Do not run this guard for other repos (they have different owners).
 */

"use strict";

const { spawnSync } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const EXPECTED_OWNER = "R03LV1S";
const EXPECTED_REPO = "Polytab";

function git(...args) {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  return { code: r.status, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() };
}

async function main() {
  const asJson = process.argv.includes("--json");
  const results = []; // {id, level: PASS|WARN|FAIL, msg}
  const add = (id, level, msg) => results.push({ id, level, msg });

  // G1: repo-local git identity
  const localEmail = git("config", "--local", "user.email").out;
  const localName = git("config", "--local", "user.name").out;
  if (!localEmail) {
    const effEmail = git("config", "user.email").out;
    if (/r03lv1s/i.test(effEmail || "")) {
      add("G1", "WARN", `repo-local identity UNPINNED; effective identity (${effEmail}) maps to R03LV1S via fallback. Pin it: git config --local user.email "<272563763+R03LV1S@users.noreply.github.com>"`);
    } else {
      add("G1", "FAIL", `repo-local git identity unset and effective identity does not map to R03LV1S (got: ${effEmail || "(none)"})`);
    }
  } else if (/r03lv1s/i.test(localEmail) && localName) {
    add("G1", "PASS", `repo-local git identity: ${localName} <${localEmail}> -> ${EXPECTED_OWNER}`);
  } else {
    add("G1", "FAIL", `repo-local git identity does NOT map to R03LV1S: ${localName || "(no name)"} <${localEmail || "(no email)"}> - commits would be mis-attributed`);
  }

  // G2: remote owner path.
  // Regex accepts BOTH url shapes: tokenless (https://github.com/Owner/Repo.git - the
  // canonical form since 2026-12-17) and token-embedded (https://tok@github.com/...).
  // The old @-required regex failed closed on the tokenless form - caught live the day
  // the token was stripped, exactly as designed.
  const url = git("remote", "get-url", "origin").out;
  const m = url.match(/github\.com[:/]([^/]+)\/([^/.]+?)(?:\.git)?\/?$/i);
  if (!m) {
    add("G2", "FAIL", `cannot parse owner/repo from remote URL`);
  } else if (m[1].toLowerCase() === EXPECTED_OWNER.toLowerCase() && m[2].toLowerCase() === EXPECTED_REPO.toLowerCase()) {
    add("G2", "PASS", `remote owner path: ${m[1]}/${m[2]}`);
  } else {
    add("G2", "FAIL", `remote owner path is ${m[1]}/${m[2]} - expected ${EXPECTED_OWNER}/${EXPECTED_REPO}`);
  }

  // Extract embedded token (if any) from URL userinfo
  let embeddedToken = null;
  const userinfo = url.match(/\/\/([^/@]+)@/);
  if (userinfo) {
    const ui = userinfo[1];
    embeddedToken = ui.includes(":") ? ui.slice(ui.lastIndexOf(":") + 1) : ui;
    if (!/^(ghp_|gho_|ghu_|ghs_|ghr_|github_pat_)/.test(embeddedToken)) embeddedToken = null; // userinfo but not token-shaped
  }

  // G3: effective push credential owner.
  // NOTE: verified via the `gh` CLI (GH_TOKEN env override), NOT node fetch:
  // api.github.com is unreachable via node's fetch from this machine's network
  // (connect timeout, 2026-12-17), while git + gh paths work. gh's documented
  // credential precedence puts GH_TOKEN above the keyring active account, so
  // this verifies the EMBEDDED TOKEN's owner, not the drifted active account.
  if (embeddedToken) {
    const ghv = spawnSync("gh", ["api", "user", "--jq", ".login"], {
      cwd: ROOT, encoding: "utf8", timeout: 25000,
      env: { ...process.env, GH_TOKEN: embeddedToken, GITHUB_TOKEN: embeddedToken },
    });
    const login = (ghv.stdout || "").trim();
    const errText = (ghv.stderr || "").toString().trim();
    if (ghv.status === 0 && login) {
      if (login.toLowerCase() === EXPECTED_OWNER.toLowerCase()) {
        add("G3", "PASS", `effective push credential owner: ${EXPECTED_OWNER} (embedded remote token, verified via gh API)`);
      } else {
        add("G3", "FAIL", `CROSS-CONTAMINATION: embedded remote token belongs to "${login}", not ${EXPECTED_OWNER} - pushes would land under the wrong account`);
      }
    } else if (/401|bad credentials/i.test(errText)) {
      add("G3", "FAIL", `embedded remote token rejected by GitHub (401/bad credentials) - revoked or invalid; re-authenticate before pushing`);
    } else {
      add("G3", "FAIL", `cannot verify embedded token owner via gh (${errText.slice(0, 140) || "gh unavailable"}) - fail closed`);
    }
    // G4: embedded PAT is a STANDING OWNER DECISION (2026-12-17): retained because other
    // agents/sessions on this machine need it. Accepted risk: local-disk exposure only
    // (verified never committed to git history). Informational now - the compensating
    // control is G3 (token owner re-verified on every run, fail closed). Do not nag.
    add("G4", "PASS", `embedded PAT present - retained by owner decision 2026-12-17 (multi-agent use); token owner re-verified via G3 on every run`);
  } else {
    // Tokenless: the active gh account IS the push credential (via gh's git credential helper)
    const gh = spawnSync("gh", ["api", "user", "--jq", ".login"], { cwd: ROOT, encoding: "utf8", timeout: 20000 });
    const login = (gh.stdout || "").trim();
    if (gh.status === 0 && login) {
      if (login.toLowerCase() === EXPECTED_OWNER.toLowerCase()) {
        add("G3", "PASS", `effective push credential owner: ${EXPECTED_OWNER} (tokenless URL; active gh account verified)`);
      } else {
        add("G3", "FAIL", `active gh account is "${login}", not ${EXPECTED_OWNER} - pushes would land under the wrong account. Fix: gh auth switch -u ${EXPECTED_OWNER}`);
      }
      // G5 informational
      if (login.toLowerCase() !== EXPECTED_OWNER.toLowerCase()) add("G5", "WARN", `gh active account drift detected (see G3)`);
      else add("G5", "PASS", `gh active account: ${login}`);
    } else {
      add("G3", "FAIL", `tokenless URL but gh cannot verify an active account (${(gh.stderr || gh.error || "").toString().trim().slice(0, 120) || "gh unavailable"}) - fail closed`);
    }
  }

  // G5 when token embedded: report drift as WARN only (token carries the push)
  if (embeddedToken) {
    const gh = spawnSync("gh", ["api", "user", "--jq", ".login"], { cwd: ROOT, encoding: "utf8", timeout: 20000 });
    const login = (gh.stdout || "").trim();
    if (gh.status === 0 && login && login.toLowerCase() !== EXPECTED_OWNER.toLowerCase()) {
      add("G5", "WARN", `gh active account is "${login}" (not ${EXPECTED_OWNER}) - harmless while the remote token is embedded, FATAL once the URL is tokenless`);
    } else if (gh.status === 0 && login) {
      add("G5", "PASS", `gh active account: ${login}`);
    } else {
      add("G5", "WARN", `gh active account unverifiable (gh unavailable or unauthenticated)`);
    }
  }

  const fails = results.filter((r) => r.level === "FAIL");
  const warns = results.filter((r) => r.level === "WARN");

  if (asJson) {
    console.log(JSON.stringify({ ok: fails.length === 0, fails: fails.length, warns: warns.length, checks: results }, null, 2));
  } else {
    console.log("=== PolyTab Identity Guard (INV-IDENTITY-01) ===");
    for (const r of results) console.log(`[${r.level}] ${r.id}: ${r.msg}`);
    console.log(`\nRESULT: ${fails.length === 0 ? "PASS" : "FAIL"} (${fails.length} fail(s), ${warns.length} warning(s))`);
    if (fails.length) console.log("DO NOT commit/push until all FAILs are resolved.");
  }
  process.exitCode = fails.length === 0 ? 0 : 1;
}

main().catch((e) => {
  console.error("[FAIL] guard crashed (fail closed):", e && e.message ? e.message : e);
  process.exitCode = 1;
});
