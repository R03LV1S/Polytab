# Goldfish Review Checklist (Polytab adaptation)

Run this checklist with **fresh eyes**: read ONLY the draft/spec and the source files it references. Do not use conversation history or implementation memory. For every finding: file + line evidence, severity (BLOCKING / HIGH / MEDIUM / LOW), and a suggested disposition. Findings go in a report file; the owner dispositions.

## A. EGM core questions (upstream principles)

1. **Unstated assumptions** — what does the draft assume that is nowhere written down? (env, ordering, permissions, data shapes, counts)
2. **Doc-vs-code fit** — does every claim about the codebase match what the code actually does today? Quote the code.
3. **Edge cases** — empty inputs, duplicates, nulls, unicode, huge inputs, concurrent writers, partial failures.
4. **Failure modes** — what happens when each external dependency is down/wrong/slow? Is the failure honest and fail-closed, or silent?
5. **Implementation plan gaps** — steps that would silently skip a gate, overwrite verified state, or lose data.
6. **Clarity** — could a fresh maintainer execute this without asking a question? Ambiguous words: "should", "probably", "usually", "handle it".

## B. Polytab invariants (repo AGENTS.md — any violation is BLOCKING)

7. **INV-DATA-01 honest-zero** — does the change seed, estimate, or fabricate any fundedUSD / votesCount / odds / volume? Must remain 0/null until real on-chain votes.
8. **INV-DATA-02 zero coordinates** — any lat/lng/georss near private individuals? Must be null + place-name strings.
9. **INV-DATA-03 radar block frozen** — 15-field block schema untouched? `status: "Proposed"` preserved?
10. **INV-DATA-04 escrow** — any gambling/redistribution/reward mechanics introduced? 100% project escrow, 0% fees, non-monetary incentives only.
11. **INV-QUOTA-01/02** — subagent spawning introduced? Paid cloud services/billions? Must be $0, local-first.
12. **INV-IDENTITY-01** — does the change touch git identity/credentials/push paths without the guard?
13. **INV-CODE-SOP-01** — clutter in root? Permanent deletion anywhere (must be safe-move to X:\scratch with README + restore.ps1 + MANIFEST)?
14. **INV-VERIFY-01** — are all six test suites + verify-integrity.js wired as gates for the touched paths?

## C. Site/runtime specifics (verify against code)

15. **Fail-closed guards** — like-guard / Turnstile / preflight: does failure block or pass? Must block (except documented soft-mode Turnstile).
16. **CSP** — new external origin added to pages without CSP update (script-src/frame-src/connect-src)?
17. **Worker deploy pipeline** — new worker wired into deploy-workers.yml? Secrets never committed/echoed/disk-persisted?
18. **Data layer coherence** — shard store / manifest / feed.json / shelves counts agree? Merkle/verifier PASS?
19. **Frontend behavior hooks** — did the change drop a class/ID the JS depends on (hc-card, hc-btn, nav-tab-active, visual-heavy, element IDs)?
20. **Honesty of copy** — does any user-facing string overstate capability, counts, or guarantees?

## D. Report format

Use `templates/review_report.md`. Severity ladder: BLOCKING (must fix before approval), HIGH (fix before implement), MEDIUM (fix in implement), LOW (note). End with: approval recommendation (APPROVE / APPROVE-WITH-CHANGES / REJECT) and the exact list of required changes.