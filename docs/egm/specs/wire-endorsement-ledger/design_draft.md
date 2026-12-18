# Design Draft — Wire site to endorsement-ledger worker  (STATUS: APPROVED)

- **Date:** 2026-12-18 · **Brief:** ./concepts_brief.md · **Status:** APPROVED
- **Approval:** APPROVED by owner 2026-12-18 via EGM orchestration loop ("Approve — wire it (Recommended)"). Review finding 1 (grep-then-exact tooltip copy, both pages) applied at implement time.

## 1. Context & current state

- index.html L762 / project.html L205: `POLYTAB_ENDORSEMENT_API || ""` (empty on live site).
- Configured-state code already present and guarded: cloud endorsements fetch (index L1340-1347, project L498-502), creator claims + profiles fetch (index L1405-1422, project L630-633), TikTok auth URL builders (index L1297-1300, project L316-319), claim POST (index L2771, project L1127), profile POST (project L598), provider buttons (index L3447-3451, project L958-965).
- Count composition (index L1195-1211): `verifiedEndorsementCount = githubSnapshot + cloudTotal + localEngaged`; both ledgers are real verified sources with different identity spaces.
- Worker CORS allowlist already includes https://polytab.store and https://r03lv1s.github.io.

## 2. Goals / non-goals

**Goals:** activate configured-state paths; make count tooltips exact about sources.
**Non-goals:** worker/D1 changes; identity-space merging; redesign.

## 3. Design

- Two config-line edits (index + project) setting the default to the worker URL (keeps `||` override pattern).
- Tooltip/copy edits where counts are explained: index likeCountBox title + verifiedBadge title; project equivalents (locate by current strings "community likes & shares" / "People who endorsed this campaign with hands-on experience. One per person.").
- Nothing else. All failure paths already degrade: worker down → cloud counts null → GitHub snapshot only; claims fetch fails → pages stay locked (fail closed).

## 4. Invariant impact

| Invariant | Impact | Mitigation |
|---|---|---|
| INV-DATA-01 | none negative; tooltip copy becomes exact | copy edit in same commit |
| INV-DATA-04 | none | n/a |
| INV-QUOTA | none (worker deployed, $0) | n/a |
| INV-VERIFY | gates at push | standard |

## 5. Verification plan

- Local: none needed beyond gates (config/copy only).
- Live post-deploy: fetch page HTML (config present); browser-less probe of worker CORS preflight with Origin https://polytab.store (expect allow); confirm claims/endorsements endpoints 200 (already probed today: honest empties).
- Exit criterion: live pages contain worker URL in config; worker OPTIONS preflight from polytab.store origin allowed; tooltips show dual-source wording.

## 6. Rollout & rollback

- Rollout: single commit, Pages auto-deploy.
- Rollback: revert config lines (back to ""), one commit.

## 7. Review

Inline goldfish pass → docs/egm/reports/2026-12-18_REVIEW_wire-endorsement-ledger.md.

## 8. Open questions for owner

- None; approval gate only.