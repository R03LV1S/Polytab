# Goldfish Review — First Real Claim Journey (Cycle #1, owner: "Proceed with all")

- **Date:** 2026-12-18
- **Scope:** workers/endorsement-ledger.js (claim/unlock/receipt path), live endpoint probes, site consumption of claims (index.html), wallet-proof cryptography
- **Reviewer mode:** inline fresh-context pass; checklist sections A-D
- **Owner ruling on record:** the first real claim NEVER routes through the owner's personal TikTok/wallet ("absolutely fucking not", 2026-12-18). Journey validation is code/endpoint-level (this review) plus real external claimants later via the runbook. Owner personal accounts are excluded from every flow the agent proposes.

## Findings

| # | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| 1 | **CRITICAL** | Hand-rolled keccak256 in the worker was mathematically wrong (fails standard KAT vectors: keccak256("") and keccak256("abc")). Consequence: `hashPersonalMessage` wrong → `recoverPersonalSignAddress` returns garbage → EVERY genuine EIP-191 wallet signature rejected with `signature_wallet_mismatch` (401). The first real creator claim would have died silently at wallet proof. | KAT in scratch (ethers cross-check): old code failed all; fixed code passes all | **FIXED**: broken block replaced with vendored js-sha3 (MIT, (c) emn178, build/sha3.mjs) via workers/lib/sha3-keccak.mjs + adapter; secp256k1 ecrecover block retained (KAT-proven correct). KAT re-run on code EXTRACTED FROM THE PATCHED WORKER: 6/6 pass |
| 2 | MEDIUM | Identity-conflict check (`claim_exists_for_different_identity`) sat in `try/catch {}` — a DB read error silently skipped it, leaving a window where a second verified identity could overwrite an existing claim (fail-open on an identity-integrity path). | workers/endorsement-ledger.js handleCreatorClaim | **FIXED**: catch now returns 500 db_error (fail closed, consistent with the INSERT below which 500s on DB failure anyway) |
| 3 | LOW | Live probes (2026-12-18): creator-claims.json / creator-profiles.json return honest empty structures; endorsements.json reports real counts only; POST /api/creator-claim empty body → 400 invalid_project_id; bogus token + invalid wallet → 400 invalid_wallet; /auth/start → 302 to provider; ADMIN_TOKEN unset → 503 admin_not_configured (fail closed). | endpoint probe log in ledger Phase M | No action — correct fail-closed behavior |
| 4 | LOW | Site consumption audit: claims enter the UI only from the worker endpoint with `status === "verified"` + `isValidAddress` gate; unlock paths gated by `orgClaimBadgeFor(...) !== "unclaimed"`; claim tokens stored in sessionStorage per-project; OAuth return_to restricted to allowlisted origins/paths; claim token delivered in URL fragment (referrer-safe). | index.html L787-790, L1407-1415, L2434-2491, L2582-2602 | No action — no client-side trust |
| 5 | LOW | Claim-token hygiene: 10-minute expiry, jti single-use (unique-constraint insert), HMAC-signed with PEPPER, project-bound, blinded identity (HMAC of provider:user_id), access tokens never stored. | worker L241-267, L419-427 | No action — strong |
| 6 | LOW | Receipt visibility: support buttons route donor funds directly to the verified wallet via EIP-681 link/QR; the on-chain transaction IS the receipt (public ledger). No Polytab-held receipt artifact exists by design (non-custodial). | index.html action modal; claim.html copy | No action — matches non-custodial invariant; documented in runbook |

## KAT evidence (scratch, repo untouched by tests)

- keccak256("") == c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470: PASS
- keccak256("abc") == 4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45: PASS
- hashPersonalMessage == ethers.hashMessage: PASS
- recoverPersonalSignAddress(valid ethers sig) == signer address: PASS
- tampered signature rejected: PASS
- wrong-wallet message rejected: PASS
- All six re-run against code extracted verbatim from the PATCHED worker (shipped == tested).

## Recommendation

APPROVE (cycle complete). Critical fix deployed via CI; runbook for real external claimants at docs/RUNBOOK-first-real-claim.md.