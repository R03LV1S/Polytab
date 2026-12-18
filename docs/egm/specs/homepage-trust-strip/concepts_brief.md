# Concepts Brief — Homepage trust strip + live verification vitals

- **Date:** 2026-12-18
- **Session/agent:** primary agent (EGM orchestrator role)
- **Owner touchpoints:** owner said "proceed" authorizing the next cycle; direction (visible improvement, SME picks) delegated per standing instruction

## Idea

A compact, visible orientation strip between the hero and the category pills on index.html: three numbered steps explaining the money-flow promise in plain English, plus a vitals row showing REAL verification activity (verified-org count and last verification-pass date fetched from the published data index), while money/vote figures stay honest-zero.

## Why now / problem

- First-time visitors land on 32k dense cards with zero orientation about how funds move or what is verified.
- Honest-zero ($0.00 raised, 0 votes everywhere) can read as "abandoned project" instead of "transparent pre-launch platform" — the positioning is transparency (owner: "closer to Polymarket + Kickstarter").
- The verification work (32,251 orgs, registry-matched) is the site's strongest REAL asset and is currently invisible on the homepage.

## Proposed direction (agreed pending owner approval)

- 3-step flow strip: 1 Verified (public registries) → 2 Direct support (straight to the org's own Base wallet; Polytab never holds funds) → 3 Public ledger (on-chain, auditable).
- Vitals chips: verified-org count + last verification-pass date, fetched client-side from the published `data/verified-orgs.json` index (real numbers, never hardcoded estimates); static-true chips: platform fees $0.00, funds held by Polytab $0.00.
- Graceful degradation: if the index fetch fails, chips show static-true values only; never a fabricated count.

## Explicit non-goals

- No changes to card rendering, data, feeds, workers, or copy elsewhere.
- No new external origins (CSP untouched beyond none).
- No money/vote figures introduced anywhere (INV-DATA-01 untouched).

## Invariants touched

- [x] INV-DATA-01 honest-zero — vitals show ACTIVITY (org count, dates), not money/votes; fee/held chips are static truths ($0.00)
- [ ] INV-DATA-02 zero coordinates — untouched
- [ ] INV-DATA-03 radar frozen — untouched
- [x] INV-DATA-04 escrow — copy describes direct-to-wallet settlement only; no reward/gambling language
- [ ] INV-QUOTA — $0 static change
- [ ] INV-IDENTITY — n/a
- [ ] INV-CODE-SOP — additive section only
- [x] INV-VERIFY — gates run at push as always

## Open questions for the owner

- None technical; approval gate only.

## Next step

- [x] Brief written → design_draft.md → inline goldfish review → owner proposal