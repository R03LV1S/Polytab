# Goldfish Review — AGENT_HANDOFF.md (stage: document review)

- **Date:** 2026-12-18
- **Subject:** AGENT_HANDOFF.md (canonical gap register / operational truth)
- **Reviewer mode:** inline fresh-context pass (INV-QUOTA-01 compliant); checklist `docs/egm/goldfish_review_checklist.md` sections A–D
- **Method:** read the handoff as a first-time maintainer; every factual claim spot-checked against repo state

## Findings

| # | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| 1 | HIGH | Stale CURRENT-state claims (suite counts 5/50 vs 6/54 at L82+L135; worker total 7 vs 8 at L22; org count "now 32,250" at L146). A maintainer acting on the handoff would run the wrong gate list and mis-state the store. | Repo: 6 test files on disk; CF API: 8 workers; verifier: 32,251 orgs | FIXED in this commit (see 2026-12-18_DRIFT_REPORT.md findings 1-5) |
| 2 | MEDIUM | Open security item re-surfaced: the Cloudflare API token lives as a PLAINTEXT file (`C:\Users\User\.gemini\antigravity\cloudflare_token.txt`) and holds broad permissions (zones + workers + turnstile + secrets). Handoff flags it but sets no expiry/owner deadline. | Handoff item 5 SECURITY NOTE; file exists on disk | OPEN — owner-paced; recommendation: mint a least-privilege scoped token (Workers Scripts:Edit + Turnstile + D1:Edit for ledger account 0194e0b3…), set it in GitHub secrets + worker, then delete the plaintext file |
| 3 | MEDIUM | Wrangler pinned `@3` in deploy-workers.yml while 4.x is current; upgrade deliberately deferred/untested. If a future worker feature needs 4.x semantics, the pin silently blocks it. | `.github/workflows/deploy-workers.yml` `wrangler@3` | OPEN — owner-paced; when upgraded, run the full deploy matrix once and record results here |
| 4 | LOW | Turnstile strict-mode end-to-end still awaits one human click on polytab.store (automated browsers are token-withheld BY DESIGN). Handoff records it; easy to lose track of. | Handoff item 5 addendum (E2E note) | OPEN — owner 10-second action |
| 5 | LOW | The handoff is now the only place Turnstile/like-guard rollback lives (one-line `REQUIRE_TURNSTILE = "0"` in wrangler.like-guard.toml). If a future session edits that toml without reading the handoff, rollback knowledge is lost. | workers/wrangler.like-guard.toml comments now carry the rollback note (added 2026-12-17) | MITIGATED — rollback path documented in the toml itself; no further action |
| 6 | LOW | Cross-doc consistency: AGENTS.md gate list was narrower than enforced reality (drift finding 1). Handoff and AGENTS.md must stay in sync when suites are added. | AGENTS.md L39-42 | FIXED in this commit; add a standing rule: any new test suite updates AGENTS.md INV-VERIFY-01 in the same commit |

## Unstated assumptions surfaced

- The handoff assumes the reader knows the merge protocol (cron races; take verified state on data conflicts). It IS documented (post-mortem section) — confirmed present, no action.
- The handoff assumes "orgs ≠ feed items" is internalized; L146 states it explicitly — confirmed present.

## Doc-vs-code mismatches

- None beyond findings 1 and 6 (all fixed in this commit).

## Recommendation

**APPROVE-WITH-CHANGES** — changes applied in this commit; findings 2-4 remain open and owner-paced (deliberately, per standing owner direction on security pace and deferrals).