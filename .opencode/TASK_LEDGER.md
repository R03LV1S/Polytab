# PolyTab Integrity Remediation Ledger (2026-12-17)

Owner/lead: PolyTab SME session. Mandate: "proceed with your recommendations/plans."

## Batch 1 — Forensics (inform design)
- [ ] A1: manifest shard list vs disk file diff (which 21 files unmanifested?)
- [ ] A2: sample NATIONAL.json vs _NATIONAL.json contents; shard lat/lng check
- [ ] A3: locate source of 276 coordinate items (shelves vs feed-gen)
- [ ] A4: generate-feeds.js lat/lng handling

## Batch 2 — Phase A (integrity spine)
- [ ] B1: scripts/verify-integrity.js (counts/naming/ISO/invariants/freshness)
- [ ] B2: run it; capture authoritative gap list
- [ ] B3: clean temp_output.txt; move scratch_* + enhance/apply PS1 to X:\scratch (README+restore+manifest)
- [ ] B4: .gitignore update (scratch_*, stage/, .swarm/, .opencode/, temp_output.txt, *.bak)

## Batch 3 — Phase B (data remediation, owner=me)
- [ ] C1: coordinate items -> null at SOURCE (shelf/feed-gen), per INV-DATA-02 strict reading
- [ ] C2: quarantine invalid-ISO shard dirs (AN) to X:\scratch
- [ ] C3: normalize NATIONAL.json -> _NATIONAL.json admin1 convention (data migration)
- [ ] C4: resync manifest+index via loadShardedMasterMap+commitShardedDataset over disk truth
- [ ] C5: regenerate feeds (generate-feeds.js); verify invariants post-regen
- [ ] C6: re-run verify-integrity -> green/honest-warns only

## Batch 4 — Tests + commits
- [ ] D1: tests/integrity.test.js (fast, offline; mirrors feeds.test.js idiom)
- [ ] D2: commit logical units: (1) tooling+gitignore+tests, (2) data resync+coords+feeds, (3) other dirty work reviewed
- [ ] D3: NO push (publish gate: owner reviews new numbers first)

## Done log
- [x] A1-A4: forensics complete — 21 v1 orphans = US state shards (us-state-charities-v1, flat schema, no location); 16,320 US-EIN orgs (=51 states x 320) absorbed into GLOBAL/_NATIONAL by 2026-12-15 commit; all carry state field (0 missing); AN dir = 2 orgs; shelf coords live in _polytab.lat/lng (378 pairs); generate-feeds.js reads feed.json (not shelves)
- [x] B1-B2: scripts/verify-integrity.js built (S1-S10); baseline = 8 FAILs + 1 WARN in 819ms
- [x] B3: temp_output.txt + 17 root clutter files -> X:\scratch\polytab_root_clutter_20261217_065750\ (README/restore/manifest)
- [x] B4: .gitignore updated (.opencode/, stage/, .swarm/, .ruff_cache/, scratch_*, temp_output.txt, enhance_*, apply_*, *.bak-*)
- [x] C1: coords nulled at source — 756 values / 8 shelf files
- [x] C2: AN + 21 v1 orphans quarantined -> X:\scratch\polytab_us_state_migration_20261217T115433\
- [x] C3: 16,320 flat US-EIN orgs -> canonical 3.0.0 (51 states, 0 missing state; BMF extras preserved)
- [x] C4: resync via commitShardedDataset — 32,155 orgs / 276 shards / new merkle 6e6afb85...
- [x] C5: feed.json coords nulled (552 values) + updated_at; feeds regenerated (0 geotagged)
- [x] C6: verify-integrity -> RESULT: PASS (0 fails, 0 warns, 597ms); all layers coherent at 32,155
- [x] D1: tests/integrity.test.js (4 tests); all 5 suites green = 50/50
- [x] Orchestrator versioned: scripts/Polytab-Continuous-Ingest.ps1 (RepoPath fixed; integrity gate blocks commit/push on drift; GRA mode untouched)
- [x] AGENT_HANDOFF.md: Integrity Remediation section appended
- [x] D2: commits landed — f663931 (tooling spine) / 7a3009e (data resync, 185 files) / 7c6911c (ingest rebuild) / 2d10262 (run manifest chore) / 29c44ba (test hygiene)
- [x] D3: NO push (owner reviews new numbers first)
- [x] EXTRA (found in final sweep): feeds.test.js called gen.main() -> rewrote docs feeds every run (lastBuildDate churn dirtying repo). Fixed: main(outDir) override + temp-dir test. Verified side-effect-free (test x2, status clean). 29c44ba.
- FINAL STATE: 50/50 tests green; verify-integrity PASS (0/0, ~560ms); 32,155 orgs / 276 shards / all layers coherent; dirty set = 7 pending-review prior-session files only

## Pending owner review (NOT committed)
- scripts/enrich-charity-links.js (+323/-...), workers/endorsement-ledger* (+131), docs/index.html (+41), docs/project.html (+142), docs/data/shelves/community-and-creator-causes.json (+77) — prior-session in-flight work, provenance unverified this session
- Scheduled-task registration for continuous ingest (deliberately not auto-registered)
- stage/ dir (80 shadow-copy files) — merge-or-quarantine decision pending; now gitignored
- Phase-2/3 stub sources in ingest-commonwealth-charities.js (27 keyless + 2 MCP placeholders)
