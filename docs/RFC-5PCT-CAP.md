# RFC: The 5% Single-Wallet Voting Cap — Enforcement Architecture

**Status:** ~~PROPOSED~~ **WITHDRAWN by owner decision (2026-12-17) — the 5% cap will NOT be built.** Decision record below; analysis preserved for the record.
**Date:** 2026-12-17
**Author:** PolyTab SME session (brainstorm/plan/red-team cycle)
**Trigger:** README core principle — "Fair Participation: A 5% single-wallet voting cap prevents wealthy donors or special interests from buying out community votes." Audit (2026-12-17, grep across scripts/ + workers/): **the cap is implemented nowhere.**

## Decision record (2026-12-17, owner)

1. **The cap was never owner intent.** Owner: "to no one, i never mentioned this" — it existed only as a README bullet. The bullet was REPLACED with a transparency-based Fair Participation statement (same commit).
2. **Positioning (owner):** "polytab isnt facebook this is closer to polymarket+kickstarter" — public, transparent ledgers are the control surface; artificial caps are off-brand.
3. **Attribution concern dissolved (owner):** "we can clearly see the payments being made via transaction IDs, why does it matter who gives to what?" — correct: claim-first settlement into org-specific verified wallets + public Base transactions make contributions attributable without memo infrastructure. Option B's hard problem was overstated.
4. **The REAL gamification vector (owner's own example, escalated):** the YES/NO accountability mechanic is ASYMMETRIC — YES needs ≥60%, so NO captures the pot at YES<60%, and LOW TURNOUT favors NO. The owner's fire-department scenario exploits this hole, not donation concentration. Fix options (product economics, owner decision pending): (a) symmetric supermajority — both outcomes need ≥60%, unclaimed pools carry over (RECOMMENDED: simplest, no refund/escrow complexity); (b) flip the asymmetry — NO needs ≥60% to capture; (c) quorum gate — minimum turnout before either outcome settles. Tracked in AGENT_HANDOFF.md gap register #1.
5. **Nothing implemented:** no code, no fake caps, no fabricated numbers. Honest-zero gates any future build on real contribution data existing.

---

## 1. The constraint that shapes everything

PolyTab is **claim-first and non-custodial** (CAMPAIGN_FRAMEWORK, ESCROW_WATCH): supporters pay **directly into the verified organization's wallet**. The platform never intercepts or holds contribution funds. Therefore:

> **The platform cannot hard-block an on-chain wallet-to-wallet transfer. Any "cap" is one of: (a) enforce at a mediation point the contributor voluntarily passes through, (b) detect-and-act after the fact, or (c) deter in the flows PolyTab itself operates.**

Honest-zero also binds: **zero contributions exist yet** (fundedUSD=0 everywhere). A cap mechanism has no data to act on until real on-chain contributions arrive. Building enforcement now = building against an empty ledger; building fake cap *display* = fabricating product mechanics. Both rejected.

## 2. Options (red-teamed)

### Option A — Contract-mediated contributions (hard enforcement)
A contribution-router contract on Base: contributor → router (validates per-wallet % cap per campaign) → forwards to org wallet in the same transaction.
- **Pros:** real enforcement; funds still never *rest* in platform custody (transit-only).
- **Cons:** introduces a contract PolyTab operates (deployment gas, audit cost, upgrade governance, bug risk); tension with "direct to org wallet" optics (disclosure needed in Terms); per-campaign cap state = on-chain storage cost; **5% of what?** (see §3 Q1).
- **Red team:** highest complexity, highest trust burden. Wrong tool until contribution volume makes buyouts a real threat.

### Option B — Ledger-based detection (post-hoc accounting)
Index public Base activity for campaign wallets (free public RPCs — same pattern as escrow-watchdog); compute per-wallet share; flag wallets >5% in the public accounting; governance review + page-level consequences (support-lock, like the existing unverified-page lock).
- **Pros:** no contract; $0 (public RPCs); fits "100% public accounting" promise; works the day contributions exist; honest (detection, not fake prevention).
- **Cons:** detection ≠ prevention; needs a contribution→campaign attribution map (on-chain memos? payment links? — depends on how contributions arrive).
- **Red team:** attribution is the hard part. Direct wallet-to-wallet transfers are unattributable unless the contributor references the campaign (memo/payment-link). B would only cover attributed flows.

### Option C — PolyTab-flow deterrence (client/worker-side)
When contributions route through any PolyTab-operated flow (widget, payment links, claim page): the flow refuses to generate/accept a contribution from a wallet already >5% into that campaign (data from Option B's ledger, or from the flow's own records).
- **Pros:** blocks the common path (using PolyTab's tools); no contract; degrades to B's data when available; aligns with like-guard's "best-effort deterrence" precedent.
- **Cons:** raw on-chain transfers bypass it (unblockable without custody — accepted, disclosed).
- **Red team:** only as strong as the attribution data; must never *claim* enforcement it doesn't have (copy must say "PolyTab-routed contributions respect the cap" — not "contributions are capped").

## 3. Decision points for the owner

1. **Scope:** does the 5% cap apply to (a) campaign contributions only, (b) futarchy stakes too, (c) both? (README says "voting cap"; futarchy stakes ARE contributions per markets.json v2 — ambiguity is real.)
2. **Denominator:** 5% of what — the campaign's *current* pool (moving target), the *threshold* ($5,000 accountability funds → $250/wallet), or total-to-date?
3. **Enforcement posture:** C-now + B-accounting (recommended), or wait for A if buyout risk materializes?
4. **Attribution mechanism:** payment links/memos that make contributions attributable (prerequisite for B and C)?
5. **Consequence:** flag-only (public accounting) vs support-lock (existing lock machinery) vs both?

## 4. Recommendation

**C (flow deterrence) + B (public-ledger detection/accounting), built when real contributions exist; A held in reserve.** Rationale: matches the non-custodial model, $0, honest (no fake enforcement claims), reuses existing machinery (watchdog patterns, support-lock), and defers contract risk until volume justifies it. **Nothing to implement until fundedUSD > 0 somewhere** — honest-zero gates the build, not the plan.

## 5. What was done instead (this cycle)

- Audit: cap absent from code (documented in AGENT_HANDOFF gap register #1).
- This RFC: the plan-of-record + decision points.
- **No code, no fake UI, no fabricated cap numbers.** When the owner decides §3, implementation is a bounded follow-up (B: a watchdog-pattern script; C: flow-side check; A: contract spec + audit budget).
