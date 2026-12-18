# Worker Surface Audit — 2026-12-18 (SME cycle: "what is actually live on the Cloudflare account?")

Method: repo source review (workers/*.js, wrangler.*.toml, deploy-workers.yml) + consumer grep across site pages, workflows, scripts + Cloudflare account listing (7 workers: 5 polytab + owner's botmanager/querybot/wikibot, untouched).

## Verdicts

| Worker | Consumers | Auth / rate | CORS | Verdict |
|---|---|---|---|---|
| polytab-endorsement-ledger | index.html L760/762, project.html L203/205 | PEPPER HMAC claim tokens, jti single-use, EIP-191 KAT-proven, identity-conflict fail-closed, admin delete behind ADMIN_TOKEN | allowlist | **ALIVE — keep** |
| polytab-like-guard | index.html L766, project.html L209 | Turnstile strict, per-IP cooldown, origin allowlist | allowlist | **ALIVE — keep** |
| polytab-event-radar | **NONE** (site/workflows/scripts) | none found | `*` | **DEAD — recommend decommission** |
| polytab-org-discovery | **NONE** | rate-limit mentions only | `*` | **DEAD — recommend decommission** |
| polytab-market-oracle | **NONE** | none found | `*` | **DEAD — recommend decommission** |

## Why decommission rather than keep dormant

1. **No consumers**: nothing in the site, workflows, or scripts calls them. They were deployed in the first CI deploy run (2026-12-17) because deploy-workers.yml listed all five configs; three have no wiring behind them.
2. **Exposed dormant surface**: wildcard CORS + (for two of three) no auth/rate limits means any internet client can hit /queue, /config, /focus-check, /discover, /verify, /markets, /resolve-check today. Low traffic now, but it is unmaintained public code on the owner's account.
3. **Drift risk**: repo code and deployed code diverge silently while dormant (no consumer catches regressions).
4. **Duplication**: their intended functions are already covered in-repo by gated workflows (discover-orgs, discover-events, resolve-markets) and data files (markets.json). If a feature returns, rebuild from repo source WITH origin allowlist + auth from day one.

## Decommission procedure (owner approval required; executes on "approve")

1. Remove the three deploy steps from `.github/workflows/deploy-workers.yml` (otherwise CI recreates them on the next workers/** push).
2. Delete the three worker scripts from the Cloudflare account via API (DELETE /accounts/{id}/workers/scripts/{name}); repo source (workers/*.js, wrangler.*.toml) stays in git as history/architecture reference.
3. Re-run deploy workflow once to confirm the remaining two deploy clean.
4. Record in handoff + ledger. Rollback: re-add workflow steps + `wrangler deploy` per config (source is in repo).

## Owner's other workers

botmanager, querybot, wikibot: owner's own (pre-date Polytab); untouched by all Polytab work; audit recommends leaving them alone entirely.