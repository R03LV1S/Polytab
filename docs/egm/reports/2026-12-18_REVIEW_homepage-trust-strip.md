# Goldfish Review — homepage trust strip design draft (stage: design review)

- **Date:** 2026-12-18
- **Subject:** docs/egm/specs/homepage-trust-strip/design_draft.md (+ concepts_brief.md)
- **Reviewer mode:** inline fresh-context pass (INV-QUOTA-01 compliant); checklist sections A–D
- **Method:** read draft + referenced source (index.html structure, verified-orgs.json keys) only

## Findings

| # | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| 1 | MEDIUM | Step-2 copy "Your support goes straight to the org's own wallet" could read as a claim that money is moving TODAY, colliding with honest-zero optics | Draft §3 copy | FIX-AT-IMPLEMENT: phrase as mechanism ("When you support, it settles directly to the verified org's own Base wallet. Polytab never holds funds.") |
| 2 | MEDIUM | Fetch-failure fallback text ("registry-verified" / "see feeds") is vague and half-fabricated-feeling | Draft §3 graceful degradation | FIX-AT-IMPLEMENT: on fetch failure HIDE the two live chips entirely; keep only the two static-true chips ($0.00 fees / $0.00 held). No placeholders, no guesses |
| 3 | LOW | Mobile: a tall strip above the pills pushes 32k-card content below the fold on phones | Draft §3 layout | FIX-AT-IMPLEMENT: compact mobile metrics (small text, tight padding, stacked steps) |
| 4 | LOW | Number formatting must come from the fetched integer only, client-side | Draft §3 | Confirmed safe: `Number(...).toLocaleString("en-US")` on the fetched integer; no server-side or hardcoded count |
| 5 | LOW | Insertion point vs skip-link/anchors: strip lands inside `<main id="main-workspace">` before `#tab-shelf`; skip link and tab JS unaffected | index.html L178/L217/L219 | Confirmed safe |
| 6 | LOW | Id/class collisions: `pt-trust-strip`, `vitalOrgs`, `vitalDate` checked against existing markup | grep of index.html | Confirmed unique |
| 7 | — | Invariant sweep: INV-DATA-01 (activity counts + static $0.00 truths only), INV-DATA-04 (mechanism copy only), CSP (same-origin fetch, `'self'`), INV-QUOTA (static) | Checklist §B | PASS |

## Unstated assumptions surfaced

- Draft assumes `data/verified-orgs.json` is published to the site root path — verified: docs/ is the Pages root and the file exists in docs/data/.
- Draft assumes owner wants English-only copy — site is English-only today; consistent.

## Doc-vs-code mismatches

- None.

## Recommendation

**APPROVE-WITH-CHANGES** — findings 1–3 are implementation-time copy/layout rules (recorded here so the implementer cannot miss them); nothing structural. Owner approval gate still applies before implementation.