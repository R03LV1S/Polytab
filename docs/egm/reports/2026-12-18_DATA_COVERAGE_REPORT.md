# Data Coverage Report — 2026-12-18 (Cycle #3, owner: "Proceed with all")

## Org shard store (docs/data/orgs/, verified orgs)

| Metric | Value | Share |
|---|---|---|
| Total verified orgs | 32,251 | 100% |
| With website | 3,312 | 10.3% |
| With location | 32,251 | 100% |
| Status ACTIVE | 32,251 | 100% |
| Social links field | not a field on org records (by design; socials live on the feed overlay + enrichment files) | n/a |

## Feed overlay (docs/feed.json `_polytab`, 32,749 items)

| Metric | Value | Share |
|---|---|---|
| With website | 4,495 | 13.7% |
| With socials | 602 | 1.8% |

## Interpretation

- The org store is registry-verified and location-complete; the GAP is actionable contact surface (website/socials), not verification.
- Coverage grows through the existing daily `enrich-charity-links` cron (free public sources only; writes feed.json / global-charities.json / propublica-master-list.json), so the numbers above are a snapshot, not a ceiling.
- No fabricated fields: empty means empty (honest-zero applies to contact data too — no placeholder URLs).

## Gap-closing plan (no new invariants, $0)

1. Let the enrich cron keep running (it is gated and honest).
2. When the owner wants a push on coverage: add free-source enrichers (registry-provided URLs already present for many orgs; official-domain discovery from registry records) as new fetchers behind the same ISO/honest gates — propose as a future cycle with its own draft/approval.
3. Never bulk-import contact data from paid or scraped-PII sources (privacy + invariant posture).