# Runbook — First Real Claim (operator-facing)

**Purpose:** make the platform's first real journey — a verified claimant unlocking their page and receiving direct on-chain support — safe, repeatable, and audit-safe. Written 2026-12-18 (Cycle #1).

**Standing rule (owner ruling, 2026-12-18):** the owner's personal TikTok/wallet are NEVER used to test or run claims. Irreversible signing and account OAuth never route through a non-technical person via a walkthrough. Tests of the journey are code/endpoint-level; real journeys use real external claimants.

## A. Organization / charity claim (manual verification rail)

1. Claimant opens their bounty page and uses "Is This Your Org? Claim This Page" (prefilled GitHub issue `org-claim.yml`), or emails support@polytab.store with the same fields.
2. Operator verifies BOTH required proofs:
   - **Registry match:** government/recognized registry listing (IRS EIN, CRA BN, UK Charity Commission, state nonprofit registry, equivalent) tying legal name → country + mission. Record the registry lookup URL in the issue thread.
   - **Domain control:** DNS TXT `polytab-verify=<project id>` on the official domain, OR email from that domain to the registry-listed officer.
3. Reject: DMs, phone calls, social posts, personal email, third-party "friends of the CEO". No exceptions.
4. On verification: record wallet (0x..., Base chain 8453) + post a public receipt note in the issue; the page's unlock state derives from verified claim data (org shard / creator_claims), never from the issue alone.
5. Post-verify checks: `docs/data/...` claim state updated through the normal verified pipeline (gated by gate-check); live page shows "Verified Org Direct" wallet; no money exists yet (honest-zero until a real on-chain support lands).

## B. Creator claim (self-serve rail, worker-mediated)

1. Claimant clicks "1. Confirm TikTok with Polytab" on their locked Creator Cause page → worker `/auth/start?provider=tiktok` (PKCE + single-use state) → TikTok consent → `/auth/callback` → blinded identity stored (HMAC of provider:user_id with PEPPER; raw IDs never stored) → 10-minute claim token returned in the URL fragment.
2. Claimant attaches Base wallet and signs the exact message:
   `Polytab Creator Claim\nproject_id:<id>\nwallet:<address>\nchain_id:8453\nclaim_token:<token>`
3. Worker `/api/creator-claim` verifies: claim token (HMAC, expiry, project-bound, jti single-use) + EIP-191 personal_sign recovery (vendored keccak + secp256k1 — KAT-proven 2026-12-18) + identity-conflict rule (one verified identity per project; overwrite attempts 409).
4. On success: claim recorded `status=verified`; page unlocks; edit token issued (10 min) for profile overlay (`/api/creator-profile`, category restricted to "Community & Creator Causes", sanitized fields).
5. Failure modes are fail-closed by design: invalid/expired/reused token → 401; wrong signer → 401; DB read error on conflict check → 500 (fixed 2026-12-18); provider unconfigured → 400; rate limit → 429.

## C. First real support (the moment the platform becomes real)

1. Support button on an unlocked page builds an EIP-681 link/QR to the verified wallet on Base (chain 8453). Funds settle DIRECTLY to the claimant's wallet. Polytab never holds, routes, or takes a cut.
2. The on-chain transaction IS the receipt: public, auditable, hash linkable from the page. No Polytab receipt artifact exists by design (non-custodial).
3. After the first real transaction: confirm the tx appears on Base explorer for the claim wallet; post the tx hash publicly (issue thread / page proof link) per audit posture.
4. Honest-zero invariant stands until then: every fundedUSD/votesCount stays 0 until real on-chain activity exists; feeds and snapshots never seed.

## D. Never do

- Never use the owner's personal TikTok/wallet for claim testing.
- Never store raw provider IDs, access tokens, seed phrases, or private keys.
- Never unlock a page from an unverified source (no DM/social/email-only claims).
- Never fabricate counts, odds, or volume anywhere (INV-DATA-01).
- Never deploy worker changes without the gate-check green + KAT where crypto is touched.