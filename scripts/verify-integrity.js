#!/usr/bin/env node
/**
 * scripts/verify-integrity.js
 * PolyTab cross-layer data integrity spine (offline, $0, no network).
 *
 * Verifies that every data layer agrees with every other layer:
 *   S1  shard coverage      : every shard file on disk is in the manifest (and vice versa)
 *   S2  schema uniformity   : every shard is schema_version 3.0.0 (no legacy schemas)
 *   S3  count coherence     : sum(shard .count) == sum(organizations[]) == manifest.total == index.total
 *   S4  merkle coherence    : index.merkle_root_sha256 == recomputed merkle over manifest shard digests
 *   S5  ISO validation      : country shard dirs are valid ISO-3166-1 alpha-2 (GLOBAL pseudo-code allowed)
 *   S6  honest-zero         : fundedUSD/votesCount/odds/volume are 0 or null everywhere (feed + shelves)
 *   S7  zero-coordinates    : no non-null lat/lng and no georss:point in feed, shelves, XML feeds, pages (INV-DATA-02)
 *   S8  feed freshness      : feed.json updated_at not older than orgs manifest generated_at (WARN)
 *   S9  US-EIN located      : every US-EIN:* org carries location.country_iso2 (no GLOBAL fallback for US orgs)
 *   S10 duplicate registry  : no registry_id appears in more than one shard file
 *   S11 canonical-docs SSOT : docs/ssot-manifest.json present, every registry file exists,
 *                             per-file sha256 + size match, merkle recomputation matches
 *
 * Exit code: 0 = pass (warnings allowed), 1 = any FAIL. --json for machine output.
 * Usage: node scripts/verify-integrity.js [--json]
 */

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT, "docs", "data");
const ORGS_ROOT = path.join(DATA_DIR, "orgs");
const MANIFEST_FILE = path.join(ORGS_ROOT, "manifest.json");
const INDEX_FILE = path.join(DATA_DIR, "verified-orgs.json");
const FEED_FILE = path.join(ROOT, "docs", "feed.json");
const SHELVES_DIR = path.join(DATA_DIR, "shelves");
const PAGES = [path.join(ROOT, "docs", "index.html"), path.join(ROOT, "docs", "project.html")];
const XML_FEEDS = [path.join(ROOT, "docs", "feed.xml")].concat(
  fs.existsSync(path.join(ROOT, "docs", "feeds"))
    ? fs.readdirSync(path.join(ROOT, "docs", "feeds")).filter((f) => f.endsWith(".xml")).map((f) => path.join(ROOT, "docs", "feeds", f))
    : []
);

// ISO-3166-1 alpha-2 (official + widely-used XK). GLOBAL is the store's documented pseudo-code fallback.
const ISO_CODES = new Set(("AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK").split(" "));

const ZERO_METRIC_KEYS = ["fundedUSD", "votesCount", "odds", "volume"];

function sha256(s) { return crypto.createHash("sha256").update(s).digest("hex"); }

function readJson(p) { return JSON.parse(fs.readFileSync(p, "utf8")); }

function listShardFiles() {
  const out = [];
  if (!fs.existsSync(ORGS_ROOT)) return out;
  for (const d of fs.readdirSync(ORGS_ROOT, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const dp = path.join(ORGS_ROOT, d.name);
    for (const f of fs.readdirSync(dp)) {
      if (f.endsWith(".json")) out.push(path.join(dp, f));
    }
  }
  return out.sort();
}

function runAll(opts = {}) {
  const fails = [];
  const warns = [];
  const info = {};
  const shardFiles = listShardFiles();

  // Parse all shards once
  const shards = []; // { file, rel, cc, data, orgs }
  for (const f of shardFiles) {
    const rel = "orgs/" + path.relative(ORGS_ROOT, f).replace(/\\/g, "/");
    let data;
    try { data = readJson(f); } catch (e) { fails.push({ id: "S2", msg: `unreadable/invalid JSON: ${rel}: ${e.message}` }); continue; }
    shards.push({ file: f, rel, cc: rel.split("/")[1], data, orgs: Array.isArray(data.organizations) ? data.organizations : [] });
  }
  info.shardFiles = shards.length;
  info.orgsOnDisk = shards.reduce((a, s) => a + s.orgs.length, 0);

  const manifest = fs.existsSync(MANIFEST_FILE) ? readJson(MANIFEST_FILE) : null;
  const index = fs.existsSync(INDEX_FILE) ? readJson(INDEX_FILE) : null;

  // S1 coverage
  if (manifest && Array.isArray(manifest.shards)) {
    const listed = new Set(manifest.shards.map((s) => s.shard));
    const onDisk = new Set(shards.map((s) => s.rel));
    const missingFromManifest = [...onDisk].filter((r) => !listed.has(r));
    const missingFromDisk = [...listed].filter((r) => !onDisk.has(r));
    if (missingFromManifest.length) fails.push({ id: "S1", msg: `${missingFromManifest.length} shard file(s) on disk NOT in manifest: ${missingFromManifest.slice(0, 25).join(", ")}${missingFromManifest.length > 25 ? " ..." : ""}` });
    if (missingFromDisk.length) fails.push({ id: "S1", msg: `${missingFromDisk.length} manifest shard(s) MISSING on disk: ${missingFromDisk.slice(0, 25).join(", ")}` });
    info.manifestShards = listed.size;
  } else {
    fails.push({ id: "S1", msg: "manifest.json missing or has no shards[]" });
  }

  // S2 schema uniformity
  const badSchema = shards.filter((s) => s.data.schema_version !== "3.0.0");
  if (badSchema.length) fails.push({ id: "S2", msg: `${badSchema.length} shard(s) with non-3.0.0 schema: ${badSchema.slice(0, 25).map((s) => `${s.rel}(${s.data.schema_version})`).join(", ")}` });

  // S3 count coherence
  const countFieldSum = shards.reduce((a, s) => a + (Number(s.data.count) || 0), 0);
  const orgArrSum = info.orgsOnDisk;
  const internalBad = shards.filter((s) => Number(s.data.count) !== s.orgs.length);
  if (internalBad.length) fails.push({ id: "S3", msg: `${internalBad.length} shard(s) where .count != organizations.length: ${internalBad.slice(0, 10).map((s) => s.rel).join(", ")}` });
  info.countFieldSum = countFieldSum;
  info.orgArrSum = orgArrSum;
  if (manifest) {
    info.manifestTotal = manifest.total_verified_orgs;
    if (Number(manifest.total_verified_orgs) !== orgArrSum) fails.push({ id: "S3", msg: `manifest.total_verified_orgs (${manifest.total_verified_orgs}) != orgs on disk (${orgArrSum})` });
  }
  if (index) {
    info.indexTotal = index.total_verified_orgs;
    if (Number(index.total_verified_orgs) !== orgArrSum) fails.push({ id: "S3", msg: `index.total_verified_orgs (${index.total_verified_orgs}) != orgs on disk (${orgArrSum})` });
  }

  // S4 merkle coherence (recompute over manifest shard entries, same formula as shard-store.js)
  if (manifest && Array.isArray(manifest.shards) && index) {
    const h = crypto.createHash("sha256");
    for (const entry of manifest.shards) h.update(`${entry.shard}:${entry.sha256}\n`);
    const recomputed = h.digest("hex");
    info.merkleManifestRecomputed = recomputed;
    info.merkleIndex = index.merkle_root_sha256;
    if (index.merkle_root_sha256 && index.merkle_root_sha256 !== recomputed) fails.push({ id: "S4", msg: `index merkle root != recomputed from manifest shard digests` });
    // per-shard digest verification (sample all).
    // Line-ending normalization: the manifest hashes the canonical LF content written by
    // commitShardedDataset; a Windows autocrlf checkout materializes CRLF in the working
    // tree, which must NOT count as drift (fixed repo-wide via .gitattributes eol=lf on
    // 2026-12-17; this normalization is defense-in-depth for pre-existing clones).
    let digestBad = 0;
    for (const s of shards) {
      const entry = manifest.shards.find((m) => m.shard === s.rel);
      if (!entry) continue;
      const actual = sha256(fs.readFileSync(s.file, "utf8").replace(/\r\n/g, "\n"));
      if (actual !== entry.sha256) digestBad++;
    }
    if (digestBad) fails.push({ id: "S4", msg: `${digestBad} shard file(s) whose content hash != manifest entry sha256` });
  }

  // S5 ISO validation
  const badIso = [...new Set(shards.map((s) => s.cc))].filter((cc) => cc !== "GLOBAL" && !ISO_CODES.has(cc));
  if (badIso.length) fails.push({ id: "S5", msg: `invalid ISO-3166-1 country dir(s): ${badIso.join(", ")}` });
  info.countryDirs = [...new Set(shards.map((s) => s.cc))].length;

  // S6 honest-zero (feed.json + shelves)
  const feed = fs.existsSync(FEED_FILE) ? readJson(FEED_FILE) : null;
  if (!feed) fails.push({ id: "S7", msg: "docs/feed.json MISSING - the published shelf document must exist" });
  const shelfFiles = fs.existsSync(SHELVES_DIR) ? fs.readdirSync(SHELVES_DIR).filter((f) => f.endsWith(".json")).map((f) => path.join(SHELVES_DIR, f)) : [];
  const shelves = shelfFiles.map((f) => ({ f, data: readJson(f) }));
  let zeroViolations = 0; const zeroSamples = [];
  const scanMetrics = (items, where) => {
    for (const it of items || []) {
      const m = it._polytab || it;
      for (const k of ZERO_METRIC_KEYS) {
        if (Object.prototype.hasOwnProperty.call(m, k) && m[k] != null && Number(m[k]) !== 0) {
          zeroViolations++;
          if (zeroSamples.length < 5) zeroSamples.push(`${where} item#${it.id} ${k}=${m[k]}`);
        }
      }
    }
  };
  if (feed) { scanMetrics(feed.items, "feed.json"); info.feedItems = (feed.items || []).length; }
  for (const s of shelves) scanMetrics(s.data.items, path.basename(s.f));
  if (zeroViolations) fails.push({ id: "S6", msg: `${zeroViolations} non-zero metric value(s) (INV-DATA-01 honest-zero): ${zeroSamples.join(" | ")}` });

  // S7 zero-coordinates (INV-DATA-02): lat/lng must be null everywhere; no georss:point
  let coordViolations = 0; const coordSamples = [];
  const scanCoords = (items, where) => {
    for (const it of items || []) {
      const m = it._polytab || {};
      for (const k of ["lat", "lng"]) {
        if (m[k] != null) { coordViolations++; if (coordSamples.length < 5) coordSamples.push(`${where} item#${it.id} ${k}=${m[k]}`); }
      }
    }
  };
  if (feed) scanCoords(feed.items, "feed.json");
  for (const s of shelves) scanCoords(s.data.items, path.basename(s.f));
  // Hardened 2026-12-17 (post-mortem): missing published feeds are a FAIL, not a crash.
  const missingFeeds = XML_FEEDS.filter((f) => !fs.existsSync(f));
  if (missingFeeds.length) {
    fails.push({ id: "S7", msg: `published XML feed(s) MISSING (regenerate: node scripts/generate-feeds.js): ${missingFeeds.map((f) => path.basename(f)).join(", ")}` });
  }
  for (const xf of XML_FEEDS) {
    if (!fs.existsSync(xf)) continue;
    const raw = fs.readFileSync(xf, "utf8");
    const gp = (raw.match(/georss:point/g) || []).length;
    if (gp) { coordViolations += gp; if (coordSamples.length < 8) coordSamples.push(`${path.basename(xf)}: ${gp} georss:point`); }
  }
  for (const pf of PAGES) {
    if (!fs.existsSync(pf)) continue;
    const raw = fs.readFileSync(pf, "utf8");
    const gp = (raw.match(/georss:point|lat=/g) || []).length;
    if (gp) { coordViolations += gp; if (coordSamples.length < 8) coordSamples.push(`${path.basename(pf)}: ${gp} coord pattern(s)`); }
  }
  if (coordViolations) fails.push({ id: "S7", msg: `${coordViolations} coordinate value(s) published (INV-DATA-02 zero-coordinates): ${coordSamples.join(" | ")}` });

  // S8 feed freshness (WARN)
  if (feed && manifest) {
    const feedTime = Date.parse(feed.updated_at || feed.generated_at_utc || "");
    const manifestTime = Date.parse(manifest.generated_at_utc || "");
    if (!Number.isNaN(feedTime) && !Number.isNaN(manifestTime) && feedTime < manifestTime - 24 * 3600 * 1000) {
      warns.push({ id: "S8", msg: `feed.json (${new Date(feedTime).toISOString()}) is >24h older than orgs manifest (${new Date(manifestTime).toISOString()}) — regenerate feeds` });
    }
  }

  // S9 US-EIN orgs must carry US location
  let unlocatedUsEin = 0;
  for (const s of shards) {
    for (const o of s.orgs) {
      if (String(o.registry_id || "").startsWith("US-EIN:") && (!o.location || !o.location.country_iso2)) unlocatedUsEin++;
    }
  }
  info.unlocatedUsEin = unlocatedUsEin;
  if (unlocatedUsEin) fails.push({ id: "S9", msg: `${unlocatedUsEin} US-EIN:* org(s) lack location.country_iso2 (mis-sharded into fallback bucket)` });

  // S10 duplicate registry_id across shards
  const ridWhere = new Map();
  let dupCount = 0; const dupSamples = [];
  for (const s of shards) {
    for (const o of s.orgs) {
      const rid = o.registry_id;
      if (!rid) continue;
      if (ridWhere.has(rid)) { dupCount++; if (dupSamples.length < 5) dupSamples.push(`${rid} in ${ridWhere.get(rid)} AND ${s.rel}`); }
      else ridWhere.set(rid, s.rel);
    }
  }
  info.duplicateRegistryIds = dupCount;
  if (dupCount) fails.push({ id: "S10", msg: `${dupCount} duplicate registry_id occurrence(s) across shards (dedup hides them at load): ${dupSamples.join(" | ")}` });

  // S11 canonical-docs SSOT registry (docs/ssot-manifest.json)
  const SSOT_MANIFEST = path.join(ROOT, "docs", "ssot-manifest.json");
  let ssot = null;
  try { ssot = readJson(SSOT_MANIFEST); } catch (e) { fails.push({ id: "S11", msg: `docs/ssot-manifest.json missing/unreadable: ${e.message} - run: node scripts/build-ssot-manifest.js` }); }
  if (ssot) {
    const reg = Array.isArray(ssot.registry) ? ssot.registry : null;
    if (!reg) {
      fails.push({ id: "S11", msg: "docs/ssot-manifest.json has no registry[]" });
    } else {
      for (const e of reg) {
        const p = path.join(ROOT, e.path);
        if (!fs.existsSync(p)) { fails.push({ id: "S11", msg: `registry file MISSING on disk: ${e.path}` }); continue; }
        const buf = Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), "utf8");
        if (buf.length !== e.size_bytes) fails.push({ id: "S11", msg: `${e.path} size drifted (${e.size_bytes} -> ${buf.length}) - rebuild manifest` });
        if (sha256(buf) !== e.sha256) fails.push({ id: "S11", msg: `${e.path} sha256 mismatch - rebuild manifest` });
      }
      const merkleInput = reg.slice().sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)).map((r) => `${r.path}|${r.sha256}|${r.size_bytes}`).join("\n");
      const merkle = sha256(merkleInput);
      if (ssot.merkle_root_sha256 !== merkle) fails.push({ id: "S11", msg: `merkle mismatch (recorded ${String(ssot.merkle_root_sha256).slice(0, 16)}..., computed ${merkle.slice(0, 16)}...) - rebuild manifest` });
    }
  }
  info.ssotRegistryDocs = Array.isArray(ssot && ssot.registry) ? ssot.registry.length : 0;

  info.uniqueRegistryIds = ridWhere.size;
  return { fails, warns, info };
}

function main() {
  const asJson = process.argv.includes("--json");
  const t0 = Date.now();
  const { fails, warns, info } = runAll();
  const ms = Date.now() - t0;
  if (asJson) {
    console.log(JSON.stringify({ ok: fails.length === 0, ms, info, fails, warns }, null, 2));
  } else {
    console.log("=== PolyTab Integrity Verification ===");
    console.log(`shards: ${info.shardFiles} | orgs on disk: ${info.orgsOnDisk} | manifest total: ${info.manifestTotal} | index total: ${info.indexTotal} | unique registry_ids: ${info.uniqueRegistryIds}`);
    console.log(`feed items: ${info.feedItems} | country dirs: ${info.countryDirs} | unlocated US-EIN: ${info.unlocatedUsEin} | duplicate rids: ${info.duplicateRegistryIds}`);
    if (warns.length) { console.log(`\nWARNINGS (${warns.length}):`); for (const w of warns) console.log(`  [${w.id}] ${w.msg}`); }
    if (fails.length) { console.log(`\nFAILURES (${fails.length}):`); for (const f of fails) console.log(`  [${f.id}] ${f.msg}`); }
    console.log(`\n${fails.length === 0 ? "RESULT: PASS" : "RESULT: FAIL"} (${warns.length} warnings, ${ms}ms)`);
  }
  process.exitCode = fails.length === 0 ? 0 : 1;
}

module.exports = { runAll, ISO_CODES };

if (require.main === module) main();
