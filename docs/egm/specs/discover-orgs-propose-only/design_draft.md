# Design Draft - discover-orgs propose-only  (STATUS: DRAFT -> reviewed inline -> APPROVED under owner delegation)

- **Date:** 2026-12-21 - **Brief:** ./concepts_brief.md - **Status:** APPROVED (owner delegated: "whatever your recommendation is i trust you")
- **Approval:** owner delegation 2026-12-21; inline Goldfish pass recorded in `docs/egm/reports/2026-12-21_REVIEW_discover-orgs-propose-only.md` (INV-QUOTA-01: no subagent spawning in this repo; fresh-context inline pass).

## 1. Context & current state

- `scripts/discover-orgs.js` (173 lines): `discoverOrgs()` scans GDELT/FEMA/GDACS/USGS events, filters by focus keywords + recency, calls `de.proposePairing(hay, feed)` (deterministic keyword overlap, score >= 2) and returns candidates `{score, organization, bountyId, event}`. `main()` then maps them to "Active" Projects items with ids 501+ and appends them to `docs/feed.json` via `toFeedItem()` (no `campaignType`/`parentCategory` before `6af5c58`).
- The Event Radar queue `docs/data/event-queue.json` (verified 2026-12-21): 60 items, all `status: "Proposed"`, `nextId: 707`, `processedHashes: 106` entries. Written only by `scripts/discover-events.js` (`QUEUE_PATH`), committed by `discover-events.yml`. No promotion script exists (repo-wide grep for `event-queue.json`).
- `de.toQueueBlock(ev, id)` (exported, covered by `tests/event-radar.test.js` "toQueueBlock: exact 15-field block ...") already produces the frozen block format: `status: "Proposed"`, `fundedUSD: 0`, `votesCount: 0`, `lat/lng: null`, `radar.proposedPairing`, `radar.dedupeHash`, category via `categoryFor()`.
- `discover-orgs.yml` currently: pre-run gate -> `node scripts/discover-orgs.js` -> `node scripts/generate-feeds.js` -> post-mutation gate -> commit `docs/`.

## 2. Goals / non-goals

**Goals:** discover-orgs becomes propose-only; no Projects write path remains in it; proposals keep full provenance (`radar.proposedPairing`) and dedupe; workflow commits only the queue.
**Non-goals:** radar cadence, promotion tooling/UI, feed.json content, worker code, removing the legacy `CRITERIA` constant (pre-existing dead code, out of scope).

## 3. Design

### 3.1 `scripts/discover-orgs.js`

- Keep `discoverOrgs()` as-is (feed still read for pairing). Drop the feed-writing half (`toBlock`, `toFeedItem`, `walletFor`, `ESCROW_WALLET`, `VALID_CATEGORIES`, `SITE_URL`) - it becomes dead code and a regression vector.
- New constants: `QUEUE_PATH = docs/data/event-queue.json`, `ID_START = 601`, `MAX_QUEUE_ITEMS = 60`, `MAX_PROCESSED_HASHES = 2000` (mirroring `discover-events.js`; documented as mirrors).
- New pure helper (exported for offline tests):

```js
function planQueueBlocks(discovered, queue, maxNew) {
  // dedupe by sha256(normalizeTitle(headline)|normalizeTitle(location)) against
  // queue.processedHashes AND queued radar.dedupeHash; monotonic nextId;
  // toQueueBlock + pairing; cap at maxNew (default de.MAX_NEW_PER_RUN).
  // returns { blocks, nextId, processedHashes }
}
```

- `main()`: load/seed queue (same defaults as `discover-events.js`), `plan = planQueueBlocks(await discoverOrgs(), queue)`, hard-fail honest-zero guard on every planned block (mirrors the discover-events guard), only write when `plan.blocks.length > 0`, prepend + cap at 60, persist `nextId`/`processedHashes`.
- `if (require.main === module)` guard + `module.exports = { planQueueBlocks, discoverOrgs, QUEUE_PATH, FEED_PATH, ID_START, MAX_QUEUE_ITEMS }` so tests can require it without network.

### 3.2 `.github/workflows/discover-orgs.yml`

- `name:` -> "Discover Org Pairings (propose-only)" (owner-visible clarity).
- Steps: pre-run gate (unchanged) -> `node scripts/discover-orgs.js` -> post-mutation gate (unchanged principle) -> commit **only** `docs/data/event-queue.json` with message "Radar queue: propose org-paired events" -> `git pull --rebase --autostash origin main || true` -> push (same established pattern; a rebase conflict fails the run closed, nothing is force-pushed).
- Drop the "Generate feeds" step (the queue does not feed the XML generators).

### 3.3 Tests - `tests/event-radar.test.js` (+3)

1. paired event -> exactly one block: `status "Proposed"`, metrics 0, coords null, `radar.proposedPairing = {bountyId, organization, keywordMatches}`, category derived.
2. dedupe: same event skipped when its hash is in `processedHashes` OR present as a queued `radar.dedupeHash`.
3. cap + ids: `maxNew` respected, ids monotonic from `max(601, nextId, maxItemId+1)`.

## 4. Invariant impact

| Invariant | Impact | Mitigation |
|---|---|---|
| INV-DATA-01 | positive: removes an Active-item write path | queue builder is honest-zero + hard-fail guard |
| INV-DATA-02 | none | toQueueBlock nulls coords |
| INV-DATA-03 | none | shared builder keeps frozen 15-field format, status Proposed |
| INV-DATA-04 | none | n/a |
| INV-QUOTA | none ($0; inline review) | no subagents |
| INV-VERIFY | strengthens | +3 tests; both gates kept in workflow |

## 5. Verification plan

- `node --check` on edited scripts; `node tests/event-radar.test.js` (expect 25 passed).
- `node scripts/gate-check.js` -> `GATE: PASS`.
- Dry inspection: run `planQueueBlocks` on synthetic FEMA-shaped fixtures (in tests) - no live network writes in the test.
- Post-deploy: next scheduled run writes only the queue file; confirm diff path list.

## 6. Rollout & rollback

- Rollout: single commit; workflow takes effect on next scheduled/manual run.
- Rollback: `git revert` the commit (restores feed-auto-promotion) - not recommended; or disable the workflow.

## 7. Review

Inline Goldfish pass -> `docs/egm/reports/2026-12-21_REVIEW_discover-orgs-propose-only.md`.

## 8. Open questions for owner

- None: delegated decision; recommendation = queue route.
