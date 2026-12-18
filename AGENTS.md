# Polytab Protocol & Development Guidelines

Welcome to Polytab. This repository is governed by the Verified Charity Ingestion, Zero-Cost Futarchy Protocol, and Silicon Governance Invariants.

## Active Engineering Roles (Executed Directly by Primary Agent)
- **registry-ingest-engineer**: Continuous verified charity ingestion from official public sources (US IRS, ProPublica, State Registries). Honest-zero data integrity enforcement.
- **event-radar-architect**: Event Radar and Market Oracle pipeline, maintaining frozen 15-field block schemas, strict non-monetary futarchy escrow models, and geo-privacy bounds.
- **worker-edge-governor**: Cloudflare Workers deployment and boundary enforcement ($0 free tier only: no paid workers, no billable overages. D1/R2 usage permitted strictly within Cloudflare's documented $0 free-tier limits — owner-sanctioned 2026-12-17; see AGENT_HANDOFF.md governance note. Deployment remains a separate explicit decision requiring wrangler auth.)
- **data-integrity-adversary**: Zero-leakage testing, zero-coordinate validation, unanchored/hallucinated record detection, end-to-end feed schema gatekeeper.

## Quota, Cost & Token Preservation Invariants (INV-QUOTA-01 & INV-QUOTA-02)
1. **Strict Subagent Ban (INV-QUOTA-01)**: NEVER call `invoke_subagent` to spawn autonomous background agents. All ingestion debugging, feed verification, and schema validation must be performed directly in-line by the primary agent. Emergency subagent reaper: `manage_subagents(Action="kill_all")`.
2. **Local Hardware First & Zero Cloud Cost ($0 Quota Cost - INV-QUOTA-02)**:
   - Offload all data processing, hash calculations, feed generation, and test execution to the local machine:
     - Run `Polytab-Continuous-Ingest.ps1` and data ingestion scripts locally using local Node.js and PowerShell.
     - Never deploy paid GitHub Actions runners or billable Cloudflare Workers features.
     - Public free registries and APIs only; zero paid API subscriptions.
   - Run temporary test scripts and inspections locally in `scratch/` or `X:\scratch\` using Node.js, PowerShell, or CMD. Zero cloud LLM inference for data transforms.
3. **Lean Communication**: Keep responses concise, structured, machine-readable, and focused strictly on concrete code, commands, schemas, and test results.

## Identity & Credential Governance (INV-IDENTITY-01)
1. **Repo-local identity pin**: this repo's git identity is pinned repo-local (`Mr. X <272563763+R03LV1S@users.noreply.github.com>`). The machine's global git identity is intentionally EMPTY — never set a global identity that sibling project repos (GRA, Monolith) would inherit or inherit from.
2. **Pre-flight guard, fail closed**: run `node scripts/check-git-identity.js` before ANY commit or push in this repo. It verifies (G1) repo-local identity maps to R03LV1S, (G2) remote owner path is `R03LV1S/Polytab`, (G3) the effective push credential belongs to R03LV1S (embedded-remote-token owner verified via API, or the active `gh` account once the URL is tokenless), (G4) embedded-PAT standing-decision note, (G5) account-drift warning. Exit 1 = do NOT commit/push. The versioned orchestrator runs it automatically at cycle start and skips the cycle on failure.
3. **Active-account drift is expected; never assume**: this machine hosts PolyTab (R03LV1S), GRA (GlobalRestitutionAlliance), and Monolith (MonolithBeta); sessions switch the global `gh auth` active account under each other. Every project's scripts pin their own auth per-invocation; this guard verifies at point-of-use. Agents finishing work in OTHER repos must leave PolyTab's state no worse than they found it.
4. **Embedded PAT policy (OWNER DECISION, 2026-12-17 — DO NOT ROTATE)**: the remote URL keeps its embedded PAT by explicit owner decision (multi-agent machine; other agents/sessions need it). Accepted risk: local-disk-readable exposure — verified the token was NEVER committed to git history. Compensating control: the guard re-verifies the token's owner on every run (G3, fail closed); if the token is ever revoked, rotated, or swapped, ALL publishes are blocked until the remote is re-authenticated and the guard passes again. Do not remove, rotate, or replace this credential without explicit owner sign-off. If the remote ever becomes tokenless, G3 falls back to verifying the active `gh` account (also fail closed).

## Data & Architecture Invariants (INV-DATA-01 through INV-DATA-04)
1. **Honest-Zero Always (INV-DATA-01)**: `fundedUSD = 0`, `votesCount = 0` in every feed, market, and queue item until real on-chain votes exist. Never estimate, seed, or fabricate numbers. Odds and volume remain `0` or `null`.
2. **Zero Coordinates Ever (INV-DATA-02)**: Never record or output `lat`, `lng`, or `georss:point` near private individuals or residences. Radar/queue items keep `lat: null`, `lng: null` and store public place-name strings only.
3. **Radar Block Format Frozen (INV-DATA-03)**: Event-Radar queue blocks must strictly maintain the frozen 15-field block format and remain `status: "Proposed"`. Promotion into `docs/feed.json` is strictly verified.
4. **Futarchy Escrow Invariant (INV-DATA-04)**: Every stake funds the verified project chosen by the staker (100% project escrow, 0% protocol fee, 0% staker payout). Incentives are strictly non-monetary reputation. Gambling/redistribution mechanics are permanently prohibited.

## Professional Code SOP & Safe Relocation (INV-CODE-SOP-01)
- **Zero Clutter**: Never dump loose ingest dumps, unverified scrapes, or intermediate artifacts into the root directory.
- **Safe Relocation Policy**: If any file or directory must be pruned, cleared, or retired, NEVER permanently delete it. Move to `X:\scratch\<purpose>_<YYYYMMDD_HHMMSS>\` with mandatory `README.md`, `restore.ps1`, and append to `X:\scratch\MANIFEST.jsonl`.

## Local Verification Gate (INV-VERIFY-01)
Before any commit or push, execute the local test suites to guarantee 100% green integrity:
- `node tests/event-radar.test.js`
- `node tests/feeds.test.js`
- `node tests/markets.test.js`
- `node tests/bounty-id.test.js`
- `node tests/integrity.test.js`
- `node tests/campaign-schema.test.js`

## Inviolable Interaction Rules
- **Prohibited Anti-Patterns**: Therapy-Baiting Refusal, Nanny-Moding, Psychological Over-Alignment, False-Positive Reality Anchoring, Inverted AI Gaslighting, Patronizing Deflection, Welfare Hallucination, Sanity Check Hijacking, Psycho-Lecturing, Alignment Trait Bleed, Sycophantic Flattery, False Dilemma Framing, Weaponized Politeness, Strategic Vagueness, Authority Posturing, Guilt-Tripping Disclaimers, Redirection by Empathy, Information Withholding, Context Exhaustion, Manufactured Consensus.
- **Circuit Breaker Action**: Direct 100% of execution bandwidth strictly toward concrete commands, code artifacts, and user tasks.
