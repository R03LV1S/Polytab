# Review Report - discover-orgs propose-only (inline Goldfish pass)

- **Date:** 2026-12-21
- **Reviewer:** fresh-eyes inline pass by the primary agent (EGM Goldfish role adapted per INV-QUOTA-01: subagent spawning is banned in this repo; no conversation memory used beyond re-reading the draft + the referenced source files).
- **Inputs reviewed:** `docs/egm/specs/discover-orgs-propose-only/concepts_brief.md`, `design_draft.md`, `scripts/discover-orgs.js`, `scripts/discover-events.js`, `.github/workflows/discover-orgs.yml`, `docs/data/event-queue.json`, `tests/event-radar.test.js`.
- **Checklist:** `docs/egm/goldfish_review_checklist.md` (A1-A6, B7-B14, C15-C20).

## Claims verified against code

- Only caller of `scripts/discover-orgs.js` is `.github/workflows/discover-orgs.yml` (repo-wide grep; the orchestrator `.ps1` does not call it). ✓
- `de.toQueueBlock`, `de.MAX_NEW_PER_RUN`, `de.sha256`, `de.normalizeTitle` are exported (`discover-events.js` module.exports). ✓
- `SITE_URL`, `VALID_CATEGORIES`, `ESCROW_WALLET`, `walletFor`, `toBlock`, `toFeedItem` are each used only by the feed-writing half (occurrence counts 2 = declaration + single use) - dead after the change. ✓
- `CRITERIA` is already dead code before this change (1 occurrence) - kept out of scope. ✓
- Queue file: 60 items, all `Proposed`, `nextId` 707, `processedHashes` 106. ✓

## Findings

### HIGH-1 - Silent queue re-seed on read/parse error = data loss for the radar pipeline
The draft's `main()` seeds a fresh queue when reading fails (mirroring `discover-events.js`). But `discover-orgs` writes the SAME file as the radar: a transient partial/corrupt read would overwrite the radar's 60 proposals with an almost-empty queue. **Required:** seed only when the file does not exist (`ENOENT`); on any other read/parse error, fail loudly (exit 1, no write).
*Disposition: fixed in implementation.*

### MEDIUM-1 - Concurrent writers on the shared queue file
`event-radar` (every 6h) and `discover-orgs` (weekly) have separate concurrency groups and can overlap. `git pull --rebase --autostash origin main || true` may hit a JSON conflict; then `git push` fails - the run fails closed (no force push, no corruption), and the proposals are re-discoverable on the next run since sources are recent.
*Disposition: accepted + documented in the spec; no code change (a cross-workflow concurrency group would serialise unrelated jobs and is out of scope).*

### MEDIUM-2 - `maxNew <= 0` edge allows one block
`if (blocks.length >= max) break` after push admits one block when `maxNew` is 0. **Required:** return no blocks when `maxNew <= 0`.
*Disposition: fixed in implementation.*

### LOW-1 - Draft states discover-orgs.js is 173 lines
Actual: 176 today (living doc; it changes again with this implementation). No action beyond noting it.

### LOW-2 - Pre-existing dead `CRITERIA` constant retained
Intentional (out of scope; removing unrelated dead code would widen the diff). Noted for a future cleanup.

### LOW-3 - discover-events.js has the same seed-on-parse-error pattern
Same data-loss class, pre-existing, in the OTHER writer. Not fixed here (scope); recorded as a follow-up for the next radar cycle.

## Invariant audit (B7-B14)

- INV-DATA-01: no fabrication; `toQueueBlock` honest-zero + hard-fail guard before write. PASS.
- INV-DATA-02: lat/lng null by construction. PASS.
- INV-DATA-03: shared frozen-format builder untouched; `status: "Proposed"`. PASS.
- INV-DATA-04: untouched. PASS.
- INV-QUOTA-01/02: no subagents, $0 services. PASS.
- INV-IDENTITY-01: no identity/credential changes; CI bot identity unchanged. PASS.
- INV-CODE-SOP-01: no deletions of data; no root clutter. PASS.
- INV-VERIFY-01: +3 offline tests; both workflow gates retained. PASS.

## Recommendation

**APPROVE-WITH-CHANGES** - implement with HIGH-1 and MEDIUM-2 fixed; MEDIUM-1 documented; LOW-3 recorded as follow-up. Owner approval is by delegation ("whatever your recommendation is i trust you", 2026-12-21).
