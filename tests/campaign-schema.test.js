// Campaign data-contract tests (CAMPAIGN_FRAMEWORK §7 alignment, 2026-12-17).
//
// Framework §7: "Campaign/project records should evolve to include: campaignType
// (fixed|open_ended), open-ended/active semantics, target optionality as applicable,
// and fields/refs for steward and endorsed members."
//
// This suite ENFORCES the contract going forward WITHOUT fabricating data:
//   - campaignType: every item must carry one (fixed|open_ended), except a documented
//     legacy allowlist (81001, 83001 - hand-authored prediction-style items predating
//     the framework; the only items in their categories; no current generator produces
//     them). Owner decides: assign type or retire. NO type is inferred here.
//   - steward / endorsedMembers: OPTIONAL forward-looking fields (framework §4-5).
//     Absence is legal (0 items carry them today). When present, shape is validated.
//
// Canonical shapes (additive contract):
//   steward:         { provider: string, handle: string, verifiedAt: ISO8601 }
//                    // the verified account/entity that unlocked the campaign becomes
//                    // its official steward/arbiter (framework §4) - no custody implied
//   endorsedMembers: [ { provider: string, handle: string,
//                        basis: "attestation"|"vouch", vouchedBy?: string, at: ISO8601 } ]
//                    // §5: endorsed via verification process OR steward vouch

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const feed = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "docs", "feed.json"), "utf8"));
const items = feed.items || [];

const LEGACY_NO_CAMPAIGN_TYPE = new Set(["81001", "83001"]);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("PASS - " + name); }
  catch (e) { failed++; console.log("FAIL - " + name + "\n      " + e.message); }
}

test("campaignType present on every item except documented legacy allowlist", () => {
  const missing = items.filter((it) => {
    const m = it._polytab || {};
    return !m.campaignType && !LEGACY_NO_CAMPAIGN_TYPE.has(String(it.id));
  });
  assert.strictEqual(missing.length, 0,
    "items missing campaignType: " + missing.slice(0, 5).map((it) => it.id).join(",") +
    (missing.length > 5 ? " ..." : ""));
  for (const id of LEGACY_NO_CAMPAIGN_TYPE) {
    assert.ok(items.some((it) => String(it.id) === id), `allowlist id ${id} should exist in feed (remove from allowlist if retired)`);
  }
});

test("campaignType values are framework-defined (fixed | open_ended)", () => {
  const seen = {};
  for (const it of items) {
    const t = (it._polytab || {}).campaignType;
    if (t === undefined) continue;
    seen[t] = (seen[t] || 0) + 1;
    assert.ok(t === "fixed" || t === "open_ended", `item ${it.id} has campaignType="${t}" (framework defines fixed|open_ended)`);
  }
  console.log("      distribution: " + JSON.stringify(seen));
});

test("steward field shape matches framework contract when present", () => {
  let present = 0;
  for (const it of items) {
    const s = (it._polytab || {}).steward;
    if (s === undefined || s === null) continue;
    present++;
    assert.strictEqual(typeof s, "object", `item ${it.id}: steward must be an object`);
    assert.ok(typeof s.provider === "string" && s.provider, `item ${it.id}: steward.provider required`);
    assert.ok(typeof s.handle === "string" && s.handle, `item ${it.id}: steward.handle required`);
    assert.ok(!Number.isNaN(Date.parse(s.verifiedAt || "")), `item ${it.id}: steward.verifiedAt must be an ISO date`);
  }
  console.log(`      steward present on ${present} item(s) - 0 today; forward-looking per framework §4`);
});

test("endorsedMembers shape matches framework contract when present", () => {
  let present = 0;
  for (const it of items) {
    const em = (it._polytab || {}).endorsedMembers;
    if (em === undefined || em === null) continue;
    present++;
    assert.ok(Array.isArray(em), `item ${it.id}: endorsedMembers must be an array`);
    for (const m of em) {
      assert.ok(typeof m.provider === "string" && m.provider, `item ${it.id}: member.provider required`);
      assert.ok(typeof m.handle === "string" && m.handle, `item ${it.id}: member.handle required`);
      assert.ok(m.basis === "attestation" || m.basis === "vouch", `item ${it.id}: member.basis must be "attestation" or "vouch"`);
    }
  }
  console.log(`      endorsedMembers present on ${present} item(s) - 0 today; forward-looking per framework §5`);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
