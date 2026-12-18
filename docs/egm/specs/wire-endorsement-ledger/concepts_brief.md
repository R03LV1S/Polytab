# Concepts Brief — Wire the live site to the deployed endorsement-ledger worker

- **Date:** 2026-12-18
- **Session/agent:** primary agent (EGM orchestrator / Polytab SME); owner direction: "Go" (next cycle of my SME pick)

## Idea

Set `POLYTAB_ENDORSEMENT_API` to the deployed worker URL on index.html + project.html, activating the code paths that already exist but are currently dead-gated behind an empty config. One-line-per-page change; all behavior code already shipped and tested-by-construction.

## Why now / problem (verified defect, not a preference)

- The worker (D1 + secrets + TikTok provider) is deployed and CI-managed, but the site config is `""`.
- Consequences on the live site today: creator-claim TikTok button builds an empty URL (dead); verified creator claims never unlock pages (claims fetch never runs); cloud endorsements never load; profile-edit UI says "Endorsement service not configured."
- The first real claim journey's LAST MILE (claim verified in D1 → page visibly unlocks on polytab.store) is disconnected. Cycle #1 hardened the claim machinery; this cycle connects its output to the site.

## Proposed direction (pending owner approval)

1. `window.POLYTAB_ENDORSEMENT_API = window.POLYTAB_ENDORSEMENT_API || "https://polytab-endorsement-ledger.roelvis35.workers.dev";` in both pages.
2. Honesty copy fix: endorsement-count tooltips currently say "One per person"; with two real ledgers (GitHub issues + signed-in OAuth), a person endorsing through both would count twice. Update tooltips to state the sources and per-source dedupe ("verified GitHub endorsements + signed-in community endorsements; deduped within each source").
3. No logic changes: claims gating (verified + valid wallet), timeouts, and graceful degradation already exist.

## Explicit non-goals

- No worker code changes; no D1 schema changes; no new endpoints.
- No merging of identity spaces across ledgers (impossible by design: blinded per-provider hashes).
- No visual redesign.

## Invariants touched

- [x] INV-DATA-01 — counts shown come only from real ledgers (GitHub snapshot, worker D1) or local engagement; tooltip copy corrected to be exact
- [ ] INV-DATA-02/03/04 — untouched
- [x] INV-QUOTA — config + copy only; worker already $0-deployed
- [x] INV-VERIFY — gates at push; live verification post-deploy

## Open questions for owner

- None; approval gate only.