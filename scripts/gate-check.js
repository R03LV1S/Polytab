#!/usr/bin/env node
/**
 * Polytab integrity gate - single source of truth for "must pass before publish".
 *
 * Runs, in order, FAIL-FAST (first failure stops everything, exit non-zero):
 *   1. identity guard    scripts/check-git-identity.js   (INV-IDENTITY-01)
 *      OWNER-MACHINE ONLY: skipped when GITHUB_ACTIONS=true - G1/G3 check the
 *      local repo identity + push credential, which never exist on a fresh CI
 *      runner (bot pushes use GITHUB_TOKEN under repo governance). CI gates on
 *      data integrity; owner-machine runs gate on identity + data.
 *   2. data verifier     scripts/verify-integrity.js     (S1-S10 spine)
 *   3. six test suites   tests/<name>.test.js            (INV-VERIFY-01)
 *
 * Emits a machine-readable summary line for workflow logs:
 *   GATE: PASS
 *   GATE: FAIL step=<name>
 *
 * Consumers: .github/workflows/* (ubuntu runners) and the versioned orchestrator
 * via scripts/gate-check.ps1 (Windows parity wrapper).
 * INV-VERIFY-01 standing rule: adding a test suite requires updating SUITES
 * here AND the AGENTS.md INV-VERIFY-01 list in the same commit.
 */
"use strict";
const { spawnSync } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SUITES = [
  "event-radar",
  "feeds",
  "markets",
  "bounty-id",
  "integrity",
  "campaign-schema",
];

const STEPS = [
  ...(process.env.GITHUB_ACTIONS === "true"
    ? [] // CI: identity guard is owner-machine-only (G1/G3 can't pass on fresh runners)
    : [["identity-guard", ["scripts/check-git-identity.js"]]]),
  ["verifier", ["scripts/verify-integrity.js"]],
  ...SUITES.map((s) => [`test:${s}`, [`tests/${s}.test.js`]]),
];

function fail(step, code) {
  console.error(`GATE: FAIL step=${step}`);
  process.exit(code || 1);
}

for (const [name, relArgs] of STEPS) {
  const res = spawnSync(process.execPath, relArgs.map((a) => path.join(ROOT, a)), {
    stdio: "inherit",
    cwd: ROOT,
  });
  if (res.error) fail(name, 1);
  if (res.status !== 0) fail(name, res.status || 1);
}

console.log("GATE: PASS");
process.exit(0);