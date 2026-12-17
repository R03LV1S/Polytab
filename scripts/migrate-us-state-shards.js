#!/usr/bin/env node
/**
 * scripts/migrate-us-state-shards.js
 * One-shot remediation (2026-12-17) for the us-state-charities-v1 schema leak.
 *
 * Problem (verified by scripts/verify-integrity.js):
 *   - 21 orphan shard files (us-state-charities-v1 schema, flat org records, no
 *     `location` field) sat on disk unmanifested.
 *   - The Dec-15 commitShardedDataset run absorbed those flat orgs into
 *     GLOBAL/_NATIONAL.json (location fallback), where 16,320 US-EIN orgs now sit
 *     mis-sharded (51 states x 320 cap = 16,320 exactly).
 *   - orgs/AN/ (invalid ISO-3166 code, Netherlands Antilles, deprecated) holds 2 orgs.
 *
 * Fix:
 *   1. Safe-move the 21 v1 orphan files + orgs/AN/ to X:\scratch quarantine
 *      (never delete; README + restore.ps1 + MANIFEST.jsonl entry). Their orgs are
 *      already represented inside GLOBAL/_NATIONAL (duplicate rids verified).
 *   2. Load the sharded master map.
 *   3. Convert every flat US-EIN:* org lacking `location` into canonical 3.0.0
 *      verification-record shape: location recovered from the org's own flat
 *      `state`/`city` fields (all 16,320 carry state; 0 missing), country US,
 *      status ACTIVE, integrity_sha256 recomputed. BMF extras (ein, ntee_code,
 *      subsection_code, ruling_date, revenue_amt, asset_amt, income_amt) are
 *      preserved as additive fields.
 *   4. Re-commit via commitShardedDataset -> proper US/<ST>.json buckets,
 *      GLOBAL/_NATIONAL.json shrinks to genuinely country-unknown orgs,
 *      manifest + index resynced, merkle root recomputed.
 *
 * Usage: node scripts/migrate-us-state-shards.js
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadShardedMasterMap, commitShardedDataset } from './lib/shard-store.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'docs', 'data');
const ORGS_ROOT = path.join(DATA_DIR, 'orgs');
const INDEX_FILE = path.join(DATA_DIR, 'verified-orgs.json');
const SCRATCH = 'X:\\scratch';

function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }

// ---------------------------------------------------------------------------
// Step 1: quarantine v1 orphans + invalid-ISO AN dir
// ---------------------------------------------------------------------------
const ts = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '');
const quarantine = path.join(SCRATCH, `polytab_us_state_migration_${ts}`);
fs.mkdirSync(quarantine, { recursive: true });

const v1Files = [];
for (const d of fs.readdirSync(ORGS_ROOT, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const dp = path.join(ORGS_ROOT, d.name);
  for (const f of fs.readdirSync(dp)) {
    if (!f.endsWith('.json')) continue;
    const fp = path.join(dp, f);
    let j;
    try { j = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { continue; }
    if (j.schema_version === 'us-state-charities-v1') v1Files.push(fp);
  }
}

const moved = [];
for (const fp of v1Files) {
  const rel = path.relative(ORGS_ROOT, fp);
  const dest = path.join(quarantine, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(fp, dest);
  moved.push(rel);
  // remove now-empty state dir? (US dir still has other files; only prune if empty)
}

const anDir = path.join(ORGS_ROOT, 'AN');
let anOrgs = 0;
if (fs.existsSync(anDir)) {
  const dest = path.join(quarantine, 'AN');
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(anDir)) {
    const fp = path.join(anDir, f);
    try { anOrgs += (JSON.parse(fs.readFileSync(fp, 'utf8')).organizations || []).length; } catch { /* count what we can */ }
    fs.renameSync(fp, path.join(dest, f));
    moved.push(path.join('AN', f));
  }
  fs.rmdirSync(anDir);
}

fs.writeFileSync(path.join(quarantine, 'README.md'),
`# PolyTab US-state shard migration quarantine (${ts})

Moved here (never deleted, per owner safe-move policy):
- ${moved.length} files: 21 orphan us-state-charities-v1 shard files (US/AK,AR,DE,GA,ID,KS,KY,ME,MS,MT,ND,NE,NH,NJ,NV,OK,SD,VA,VT,WV,WY .json)
  whose orgs were already absorbed into GLOBAL/_NATIONAL.json during the 2026-12-15 commit
  (duplicate registry_ids verified by scripts/verify-integrity.js S10).
- orgs/AN/ (${anOrgs} orgs): invalid ISO-3166-1 code (Netherlands Antilles, deprecated). Excluded from
  the dataset until provenance is reviewed.

Original v1 files (flat schema: ein/name/city/state/ntee_code/revenue_amt/...) are preserved here
in full. The migrated canonical copies live in docs/data/orgs/US/<ST>.json with BMF extras preserved.

Restore: run restore.ps1 (moves files back to docs/data/orgs/...).
`);

fs.writeFileSync(path.join(quarantine, 'restore.ps1'),
`# Restores quarantined us-state v1 shards + AN dir back into the repo dataset.
# WARNING: re-introduces the pre-migration state (unmanifested v1 files, invalid ISO dir).
# Run scripts/verify-integrity.js afterwards if you do this.
$ErrorActionPreference = "Stop"
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$dst = "X:\\PolyTab\\docs\\data\\orgs"
Get-ChildItem $src -Recurse -File -Filter *.json | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length + 1)
  $target = Join-Path $dst $rel
  New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force | Out-Null
  Copy-Item $_.FullName $target -Force
  Write-Output "Restored: $rel"
}
Write-Output "Done."
`);

fs.appendFileSync(path.join(SCRATCH, 'MANIFEST.jsonl'),
JSON.stringify({
  ts: new Date().toISOString(),
  action: 'safe_move_quarantine',
  src: 'X:\\PolyTab\\docs\\data\\orgs (21 us-state-charities-v1 orphan files + AN dir)',
  dest: quarantine,
  reason: 'us-state v1 schema leak remediation: orphans duplicated GLOBAL-absorbed orgs; AN is invalid ISO-3166. See scripts/migrate-us-state-shards.js',
  restore: path.join(quarantine, 'restore.ps1'),
}) + '\n');

console.log(`[QUARANTINE] ${moved.length} file(s) + AN dir (${anOrgs} orgs) -> ${quarantine}`);

// ---------------------------------------------------------------------------
// Step 2: load master map (post-quarantine)
// ---------------------------------------------------------------------------
const masterMap = loadShardedMasterMap(DATA_DIR, INDEX_FILE);
console.log(`[LOAD] masterMap: ${masterMap.size} unique registry_ids`);

// ---------------------------------------------------------------------------
// Step 3: transform flat US-EIN orgs -> canonical 3.0.0 records
// ---------------------------------------------------------------------------
let transformed = 0;
const stateCounts = new Map();
const missingState = [];

for (const [rid, org] of masterMap) {
  if (!String(rid).startsWith('US-EIN:')) continue;
  if (org.location && org.location.country_iso2) continue; // already canonical
  const state = org.state ? String(org.state).toUpperCase() : null;
  if (!state) missingState.push(rid);
  const record = {
    registry_id: rid,
    name: String(org.name || '').trim(),
    status: 'ACTIVE',
    verification_tier: org.verification_tier || (org.independently_audited ? 'TIER_1_AUDITED' : 'TIER_2_STATUTORY'),
    audit_verified: Boolean(org.independently_audited),
    audit_signals: Array.isArray(org.audit_signals) ? [...new Set(org.audit_signals)] : [],
    location: {
      country_iso2: 'US',
      admin1_state_province: state,
      admin2_county_district: null,
      locality_city_town: org.city ? String(org.city) : null,
    },
    website: null,
    source_authority: org.source_authority || 'IRS EO BMF',
    last_verified_utc: org.captured_at || new Date().toISOString(),
    // BMF extras preserved (additive; canonical consumers ignore unknown keys)
    ...(org.ein !== undefined ? { ein: org.ein } : {}),
    ...(org.ntee_code !== undefined ? { ntee_code: org.ntee_code } : {}),
    ...(org.subsection_code !== undefined ? { subsection_code: org.subsection_code } : {}),
    ...(org.ruling_date !== undefined ? { ruling_date: org.ruling_date } : {}),
    ...(org.revenue_amt !== undefined ? { revenue_amt: org.revenue_amt } : {}),
    ...(org.asset_amt !== undefined ? { asset_amt: org.asset_amt } : {}),
    ...(org.income_amt !== undefined ? { income_amt: org.income_amt } : {}),
  };
  record.integrity_sha256 = sha256(`${record.registry_id}|${record.name}|${record.status}|${record.location.country_iso2}`);
  masterMap.set(rid, record);
  transformed++;
  if (state) stateCounts.set(state, (stateCounts.get(state) || 0) + 1);
}

console.log(`[TRANSFORM] ${transformed} flat US-EIN orgs converted to canonical 3.0.0 (states: ${stateCounts.size}, missing state: ${missingState.length})`);
if (missingState.length) console.log(`[WARN] orgs without state (bucketed US/_NATIONAL): ${missingState.slice(0, 10).join(', ')}${missingState.length > 10 ? ' ...' : ''}`);

// ---------------------------------------------------------------------------
// Step 4: re-commit (proper US/<ST> buckets, GLOBAL shrinks, manifest+index resync)
// ---------------------------------------------------------------------------
const summaryMetrics = {
  source: 'migrate-us-state-shards (one-shot remediation 2026-12-17)',
  quarantined_files: moved.length,
  quarantined_an_orgs: anOrgs,
  transformed_us_ein_orgs: transformed,
  states: stateCounts.size,
  note: 'v1 flat schema absorbed into GLOBAL on 2026-12-15; converted to canonical 3.0.0 with location from flat state/city fields; BMF extras preserved',
};
const { merkleRoot, totalShards } = commitShardedDataset(masterMap, DATA_DIR, INDEX_FILE, summaryMetrics, 2500);
console.log(`[COMMIT] total orgs: ${masterMap.size} | shards: ${totalShards} | merkle: ${merkleRoot}`);
console.log('[DONE] Run `node scripts/verify-integrity.js` to confirm all checks pass.');
