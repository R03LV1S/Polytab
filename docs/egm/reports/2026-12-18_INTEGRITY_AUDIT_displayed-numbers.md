# Integrity Audit — Displayed Numbers (Cycle #2, owner: "Proceed with all")

- **Date:** 2026-12-18
- **Method:** walked every user-visible number surface in the static site and every worker JSON endpoint; checked each against INV-DATA-01 (honest-zero) and the "no fabricated activity" rule.
- **Verdict: PASS — no fabricated, seeded, or mislabeled numbers found. No fixes required.**

## Surfaces checked

| Surface | Source of truth | Verdict |
|---|---|---|
| Hero stat chips (Active Bounties / Support Status / Micro-Votes) | computed live from docs/feed.json (item count; summed fundedUSD = 0; summed votes = 0) | honest |
| "Gas < $0.002" microcopy | labeled estimate of network gas, not a platform metric; prefixed "<" | acceptable (labeled estimate) |
| Prediction Markets pilot (index.html markets tab) | docs/data/markets.json: 2 pilot markets, `totalVolumeUSD: 0`, unset forecast splits; `stakePriceUSD: 0.5` is a DECLARED PRICE (like a ticket price), not activity; site coerces missing volume to 0 (`Number(m.totalVolumeUSD) \|\| 0`); FALLBACK_MARKETS = [] | honest-zero |
| Card rows (raised/threshold/votes/endorsements) | feed.json fields; all zero until real on-chain activity; verified-endorsement counts from unique-GitHub-user snapshots ("Not fabricated" source note) | honest-zero |
| Worker endpoints (live probes 2026-12-18) | /api/endorsements.json (real counts only), /api/creator-claims.json ({}), /api/creator-profiles.json ({}) — each carries a "Not fabricated" source note | honest |
| Claim/unlock UI | derives only from verified claim data + wallet validity gates; no numeric claims rendered without data | honest |
| claim.html / FAQ copy | mechanism descriptions; no activity numbers asserted | honest |

## Notes

- markets.json's fundingPolicy block states 100% project escrow / 0% fee / 0% staker payout in data as well as copy (INV-DATA-04 aligned).
- If any future feature renders a number, INV-VERIFY standing rule applies: it must come from a real source (feed, D1, on-chain) or be labeled as an estimate/policy constant.