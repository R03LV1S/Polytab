# Design Draft — Complete workflow gating + wire orchestrator --promote  (STATUS: APPROVED)

- **Date:** 2026-12-18 · **Source:** ledger follow-up ("wire --promote (tested behavior change); gate remaining 7 workflows") · **Status:** APPROVED
- **Approval:** APPROVED by owner 2026-12-18 via EGM orchestration loop (plain-English yes/no; "Approve — go ahead (Recommended)"). Implementation proceeds in the phased rollout order below; each phase gated and independently revertible.

## 1. Context & current state

- `scripts/verify-integrity.js` (S1–S10) is a hard fail-closed gate in the versioned orchestrator (`scripts/Polytab-Continuous-Ingest.ps1`) and in the 3 data-writing GitHub workflows.
- 7 workflows still run ungated on their data paths (audit finding, ledger Phase D).
- The orchestrator has a `--promote` flag whose behavior was tested but never wired into the cycle (ledger follow-up).
- Push discipline is post-mortem-documented: never chain a push without gating on every prior check's exit code.

## 2. Goals / non-goals

**Goals:**
- Every workflow that WRITES data paths runs the verifier + six suites before commit/push (fail closed).
- `--promote` becomes a real, guarded orchestrator path (radar queue → feed promotion only via the already-verified promotion route).
- One shared gate helper so workflows and the orchestrator cannot drift apart.

**Non-goals:**
- No new invariants; no changes to feed schema, radar block format, or escrow model.
- No new cloud services; stays $0 (INV-QUOTA-02).

## 3. Design

- New `scripts/gate-check.ps1`: runs identity guard → verifier → six suites; exits non-zero on first failure; prints a machine-readable summary line workflows can log.
- Workflows: replace ad-hoc verification steps with a single call to `gate-check.ps1` (or its node equivalent for ubuntu runners: `scripts/gate-check.js` — same checks, cross-platform).
- Orchestrator `--promote`: after the normal cycle gates pass, invoke the existing verified promotion script (the one that produced current feeds) with `--confirm <merkle-prefix>` matching the cycle's manifest; refuse to run if the manifest merkle changed mid-cycle (race guard against the 6-hour cron).
- Failure behavior: any gate failure = workflow red + no commit + no push (current fail-closed pattern, extended).

## 4. Invariant impact

| Invariant | Impact | Mitigation |
|---|---|---|
| INV-DATA-01..04 | none (no data semantics change) | verifier continues to enforce S1–S10 |
| INV-QUOTA | none ($0, local/CI free tier) | — |
| INV-IDENTITY | gate now includes identity guard in every workflow | guard is first step of gate-check |
| INV-VERIFY | gate list = six suites everywhere; AGENTS.md updated (2026-12-18) | single source: gate-check |
| INV-CODE-SOP | none | — |

## 5. Verification plan

- Unit: gate-check exits 1 when verifier is sabotaged (temp fixture in scratch, never in repo).
- Integration: push a no-op commit touching each gated workflow path; confirm green run + gate log line.
- Race: run orchestrator twice concurrently in a test worktree; second cycle must refuse promote on merkle mismatch.
- Exit criterion: all 10 workflows (3 existing + 7 newly gated) show the gate step in their latest run logs; --promote dry-run produces byte-identical feeds to current verified state.

## 6. Rollout & rollback

- Rollout: gate-check first (read-only step), then flip workflows one at a time, then --promote last.
- Rollback: removing the gate-check step from a workflow yaml restores prior behavior (one-line revert per workflow).

## 7. Review

Goldfish pass per `docs/egm/goldfish_review_checklist.md` required BEFORE approval; report to `docs/egm/reports/YYYY-MM-DD_REVIEW_workflow-gating.md`.

## 8. Open questions for owner

- Should the 7 ungated workflows be gated in one push or one-per-push (safer, slower)? (Owner approved the whole plan; implemented as one push per phase.)
- Confirm --promote should stay manual-flag-only (never automatic in cron)? (Stays manual-flag-only; cron cycles use the guarded path.)

## 9. Post-implementation note (2026-12-18)

Implemented in three gated pushes: f365965 (gate helpers), f245414 (10 workflows), 09a2125 + cb46783 (race guard + orchestrator + CI adaptation). The first dispatched gated run (50285722691) **fail-closed in the wild** and exposed a composition error the plan missed: the identity guard's G1/G3 checks cannot pass on a fresh CI runner, so gate-check now runs the identity guard only outside CI (CI gates data integrity; owner-machine/orchestrator gates identity + data). Re-dispatched run 50286769872: green, `GATE: PASS` after all six suites. Race guard verified: stale `--confirm` prefix refuses in <1s (exit 1, RACE-GUARD message); real prefix passes and dry-run completes without writes (verifier PASS afterwards = no drift). Rollback paths: per-workflow one-line gate-step removal; `--confirm` arg removal restores prior promote behavior.