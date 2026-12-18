# Design Draft — <feature name>  (STATUS: DRAFT — NOT APPROVED)

> EGM draft output. Sectioned; the owner approves each section before the next is written. **No implementation until the owner approves this document.** Status flips to APPROVED only with an explicit owner decision recorded in the header and the ledger.

- **Date:** YYYY-MM-DD · **Brief:** ../concepts_brief.md (or link) · **Status:** DRAFT
- **Approval:** (owner decision + date, or PENDING)

## 1. Context & current state

<what exists today, verified against code with file:line quotes>

## 2. Goals / non-goals

**Goals:** <bullets>
**Non-goals:** <bullets>

## 3. Design

<the mechanism; schemas; control flow; failure modes. Quote code where it constrains the design.>

## 4. Invariant impact

| Invariant | Impact | Mitigation |
|---|---|---|
| INV-DATA-01 | none / … | … |
| INV-DATA-02 | | |
| INV-DATA-03 | | |
| INV-DATA-04 | | |
| INV-QUOTA | | |
| INV-IDENTITY | | |
| INV-VERIFY | | |

## 5. Verification plan

- Gates: `node scripts/check-git-identity.js` → `node scripts/verify-integrity.js` → six suites (`event-radar`, `feeds`, `markets`, `bounty-id`, `integrity`, `campaign-schema`)
- <feature-specific checks: live endpoint probes, browser verification, screenshot evidence>
- Exit criterion: <what "done" means, measurably>

## 6. Rollout & rollback

- Rollout: <order of operations, e.g. schema-before-code, soft-before-strict>
- Rollback: <exact revert path, one line where possible>

## 7. Review

Goldfish pass per `docs/egm/goldfish_review_checklist.md` → report at `docs/egm/reports/YYYY-MM-DD_REVIEW_<feature>.md`. Findings dispositioned by owner before APPROVED.

## 8. Open questions

- <question> (owner answer: )