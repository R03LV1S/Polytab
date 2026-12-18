# Drift Report — 2026-12-18

> EGM drift pass (first run under the new integration). Scope: AGENTS.md, AGENT_HANDOFF.md, README.md vs current repo/data state. Method: claims verified against verifier output, manifest, test files on disk, and CF account API probes where external.

## Findings

| # | Doc:line | Claim | Actual state | Kind | Disposition |
|---|---|---|---|---|---|
| 1 | AGENTS.md L39-42 | INV-VERIFY-01 lists 4 suites (event-radar, feeds, markets, bounty-id) | 6 suites on disk (also `integrity`, `campaign-schema`); both are run as gates by the orchestrator and by every push in practice | doc-wrong (gate list narrower than enforced reality) | FIXED in commit (2 lines added; no policy change — governance already requires green gates) |
| 2 | AGENT_HANDOFF.md L82 | "now 5 suites / 50 tests" | 6 suites / 54 tests (campaign-schema added after that line was written) | stale-current | FIXED in commit |
| 3 | AGENT_HANDOFF.md L135 | "local verification gate is now 5 suites / 50 tests" | 6 suites / 54 tests | stale-current | FIXED in commit |
| 4 | AGENT_HANDOFF.md L22 (item 5) | "7 workers total on account" | 8 workers (5 polytab incl. like-guard + owner's botmanager/querybot/wikibot); like-guard deployed same day | stale-current | FIXED in commit |
| 5 | AGENT_HANDOFF.md L146 | "(Org count is now 32,250 after …)" presented as current | 32,251 after the NIMD re-add (feb6322, 2026-12-17); 32,250 was pre-NIMD | stale-current inside a historical note | FIXED in commit (superseded marker added; historical numbers retained) |
| 6 | AGENT_HANDOFF.md L82/L154 | "deployed manifest 32,250 orgs" / "store = 32,250 orgs" | Historical verification snapshots (correct at the time); current store = 32,251 | historical-OK | No change — history preserved; current-state marker added at L146 (finding 5) |
| 7 | AGENT_HANDOFF.md L18/L20 | feed items = 32,749 | feed.json = 32,749 items | TRUE | Confirmed |
| 8 | README.md | (no operational claims: no worker/deploy/test-count statements) | n/a | TRUE (no drift possible) | Confirmed — README is product-level and stable |

## Positive confirmations

- Verifier PASS (0 warnings) at report time; manifest merkle + shard count (278) consistent with store.
- All six suites green at report time (54 tests).
- CF account worker list matches handoff item 5/6 claims after the like-guard addition.

## Actions taken in this commit

- AGENTS.md: INV-VERIFY-01 suite list completed (integrity + campaign-schema).
- AGENT_HANDOFF.md: L82/L135 suite counts, L22 worker count, L146 superseded marker; new item 8 pointing at the EGM integration.