// Offline cross-layer integrity tests — runs the verification spine (scripts/verify-integrity.js)
// against the live dataset. No network needed.
//
// These tests exist because the 2026-12-17 audit found four data layers silently drifting
// (shards on disk vs orgs manifest vs index vs feed.json) with nothing watching. Every
// FAIL or WARN here means the dataset or the feeds must be repaired/regenerated before
// commit or push — this is the local verification gate for data integrity.

const assert = require("assert");
const path = require("path");
const { runAll, ISO_CODES } = require(path.join(__dirname, "..", "scripts", "verify-integrity.js"));
const { isWithheldIso, normalizeIsoCode } = require(path.join(__dirname, "..", "scripts", "lib", "iso-gate.js"));

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("PASS - " + name); }
  catch (e) { failed++; console.log("FAIL - " + name + "\n      " + e.message); }
}

// Single scan, memoized (runAll parses ~46MB of data; ~600ms).
let cached = null;
function result() {
  if (!cached) cached = runAll();
  return cached;
}

test("ISO code list: valid codes present, deprecated AN absent", () => {
  assert.ok(ISO_CODES.has("US"));
  assert.ok(ISO_CODES.has("GB"));
  assert.ok(ISO_CODES.has("DE"));
  assert.ok(!ISO_CODES.has("AN"), "AN (Netherlands Antilles) is deprecated and must not validate");
});

test("ISO withhold gate: invalid/deprecated codes are withheld", () => {
  assert.ok(isWithheldIso("AN"), "AN (Netherlands Antilles, deprecated) must be withheld");
  assert.ok(isWithheldIso("QQ"), "non-ISO code QQ must be withheld");
  assert.ok(isWithheldIso("123"), "numeric-looking code must be withheld");
  assert.ok(isWithheldIso(" an "), "padded AN must be withheld");
});

test("ISO withhold gate: GLOBAL + valid codes pass (padded/lowercase normalized)", () => {
  assert.ok(!isWithheldIso("GLOBAL"), "GLOBAL pseudo-code must be allowed");
  assert.ok(!isWithheldIso(" global "), "padded GLOBAL must be allowed");
  assert.ok(!isWithheldIso("US"), "valid US must be allowed");
  assert.ok(!isWithheldIso("  US  "), "padded valid US must be allowed after trim");
  assert.ok(!isWithheldIso("us"), "lowercase valid code must be allowed after upper");
  assert.ok(!isWithheldIso(""), "empty must be allowed (GLOBAL fallback happens downstream)");
  assert.strictEqual(normalizeIsoCode(" nl "), "NL", "normalizeIsoCode trims + uppercases");
});

test("cross-layer integrity: zero FAILs and zero WARNs on live data", () => {
  const { fails, warns } = result();
  assert.strictEqual(fails.length, 0, "integrity FAILURES:\n      " + fails.map((f) => `[${f.id}] ${f.msg}`).join("\n      "));
  assert.strictEqual(warns.length, 0, "integrity WARNINGS (repair or regenerate feeds):\n      " + warns.map((w) => `[${w.id}] ${w.msg}`).join("\n      "));
});

test("counts coherent: orgs on disk == manifest total == index total == unique registry_ids", () => {
  const { info } = result();
  assert.ok(info.orgsOnDisk > 0, "dataset must not be empty");
  assert.strictEqual(info.orgsOnDisk, info.manifestTotal, "disk vs manifest");
  assert.strictEqual(info.orgsOnDisk, info.indexTotal, "disk vs index");
  assert.strictEqual(info.orgsOnDisk, info.uniqueRegistryIds, "disk vs unique registry_ids (duplicates found)");
});

test("invariants: every US-EIN org is located; no duplicate registry_ids; feed populated", () => {
  const { info } = result();
  assert.strictEqual(info.unlocatedUsEin, 0, "US-EIN orgs missing location.country_iso2 (GLOBAL fallback leak)");
  assert.strictEqual(info.duplicateRegistryIds, 0, "duplicate registry_ids across shards");
  assert.ok(info.feedItems > 0, "feed.json must contain items");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
