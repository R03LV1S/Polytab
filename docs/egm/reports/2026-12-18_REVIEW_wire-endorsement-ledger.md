# Goldfish Review — Wire site to endorsement-ledger worker (design draft)

- **Date:** 2026-12-18
- **Subject:** docs/egm/specs/wire-endorsement-ledger/design_draft.md
- **Reviewer mode:** inline fresh-context pass; checklist A-D

## Findings

| # | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| 1 | MEDIUM | Tooltip copy edits must target EXACT current strings; draft says "locate by current strings" — implementer must grep both pages for the count-explaining strings before editing, and keep both pages consistent | index verifiedBadge title "People who endorsed this campaign with hands-on experience. One per person."; likeCountBox title "... community likes & shares"; project equivalents | FIX-AT-IMPLEMENT: grep-then-edit, both pages, same wording |
| 2 | LOW | GitHub Pages mirror origin (https://r03lv1s.github.io) is in the worker CORS allowlist, so the subpath-served mirror also works once wired | worker getAllowedOrigins default + ALLOWED_ORIGINS var | Confirmed safe |
| 3 | LOW | Worker down at click time → TikTok button hits a dead URL (browser error page). Acceptable: worker is CI-managed and health-probed; button only appears on locked creator pages | handleStart routing | Accepted risk, documented |
| 4 | LOW | Count composition when GitHub snapshot unavailable (gh=null): base = 0 + cloud — still a real source, never fabricated | index L1195-1211 | Confirmed honest |
| 5 | LOW | localEngaged (+1 for local like/share) stacks on top of both ledgers — pre-existing behavior, unchanged by this cycle; tooltip wording should not imply it is a third verified source | index L1209-1210 | Copy must say "your own like/share counts locally" if mentioned; keep tooltips focused on verified sources |
| 6 | — | Invariant sweep: INV-DATA-01 (real sources only + exact copy), INV-QUOTA (no new services), CSP (same-origin? NO — cross-origin fetch to workers.dev: connect-src already allows https://*.workers.dev) | index CSP connect-src includes https://*.workers.dev | PASS |

## Unstated assumptions surfaced

- Draft assumes claim unlock requires only `status==='verified'` + valid wallet in creator-claims.json — verified against worker handleCreatorClaims query (`WHERE status='verified'`) and site gate (L1415).
- Draft assumes no page reload needed after claim callback: callback redirects back with claim_token in fragment; site stores token in sessionStorage and the wallet-attach POST follows — existing flow, unchanged.

## Doc-vs-code mismatches

- None.

## Recommendation

**APPROVE-WITH-CHANGES** — finding 1 (exact grep-then-edit copy, both pages, dual-source wording) is mandatory at implement time; rest confirmed safe. Owner approval gate applies.