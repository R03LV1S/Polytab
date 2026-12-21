# Concepts Brief - discover-orgs: propose-only (queue) instead of auto-promoting into Projects

- **Date:** 2026-12-21
- **Session/agent:** primary agent (EGM orchestrator / Polytab SME); owner direction: "youre the SME, whatever your recommendation is i trust you, remember you also have the EGM if anything" (decision delegated).

## Idea

`scripts/discover-orgs.js` currently scans free public event feeds, pairs events to verified organizations, and **writes the results straight into `docs/feed.json` as "Active" Projects items**. Change it to write the same pairing proposals into the **Event Radar queue** (`docs/data/event-queue.json`) as `Proposed` blocks, so promotion to Projects stays a human/governance decision.

## Why now / problem (verified defect, not a preference)

- `discover-events.js` header (and the queue's own description) state: *"Promotion to feed.json remains manual + verified"* / *"promotion ... is NEVER automatic"*. `discover-orgs.js` contradicts that rule: it auto-promotes.
- Actual incident: origin commit `bfcd59e` ("Auto-discover verified organizations + feeds", 2026-12-20) added 9 FEMA items (ids 512-520) that lacked `campaignType`/`parentCategory`, mislabeled wildfires as "Accessibility", and broke the Pages gate for ~a day (fixed 2026-12-21 in `6af5c58`). The pre-run gate could not see what the script was about to add; the post-mutation gate now exists, but the governance bypass remains.
- The pairing text asserts more than the radar's honest wording: "Verified partner organization X converts the event into a fundable civic outcome" vs the radar's "Proposed pairing ... pending governance verification."
- The queue already exists with the exact schema, honest-zero guard, dedupe hashes, monotonic ids and `Proposed` status (`de.toQueueBlock`, already exported and unit-tested).

## Proposed direction

1. `discover-orgs.js` main() reads/seeds `docs/data/event-queue.json`, plans new blocks via a pure helper `planQueueBlocks(discovered, queue, maxNew)` (dedupe by radar hash against `processedHashes` + queued `radar.dedupeHash`, ids from the monotonic 601+ series, cap `MAX_NEW_PER_RUN`, queue cap 60), validates honest-zero, writes the queue. It **never writes feed.json**.
2. Workflow `discover-orgs.yml`: drop the feed-generation step, commit only `docs/data/event-queue.json`, keep the pre-run and post-mutation gates.
3. Add 3 offline unit tests for `planQueueBlocks` to `tests/event-radar.test.js` (schema, dedupe, cap/monotonic ids).

## Explicit non-goals

- No change to the radar scan cadence or to `discover-events.js` behavior.
- No new promotion UI/tooling (promotion remains a manual governance step).
- No changes to feed.json content (the 9 normalized items stay as fixed in `6af5c58`).
- No worker changes.

## Invariants touched

- [x] INV-DATA-01 - honest-zero enforced by `toQueueBlock` + a hard-fail guard before write
- [x] INV-DATA-02 - lat/lng null by construction
- [x] INV-DATA-03 - 15-field block format + `status: "Proposed"` via the shared builder
- [ ] INV-DATA-04 - untouched
- [x] INV-QUOTA - $0, free sources only; inline execution (no subagents)
- [x] INV-VERIFY - gates at push; unit tests added

## Open questions for owner

- None: decision delegated; the SME recommendation is the queue route.
