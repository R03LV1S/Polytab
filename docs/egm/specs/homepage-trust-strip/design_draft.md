# Design Draft — Homepage trust strip + live verification vitals  (STATUS: CLOSED — MIS-SCOPED, NOT BUILT)

- **Date:** 2026-12-18 · **Brief:** ./concepts_brief.md · **Status:** CLOSED-MIS-SCOPED (owner called the framing out 2026-12-18: "clearly you're not at SME level")
- **Approval:** owner initially approved, then the cycle was pulled by the orchestrator on owner direction. **Closure reason:** the motivating diagnosis was wrong — honest zeros ($0.00 / 0 votes) are this platform's integrity stance (INV-DATA-01), not a perception defect to decorate over. A glossy orientation strip over zeros is reassurance theater, the opposite of this product's promise. Cosmetic work was also the wrong priority versus product substance. **Disposition:** index.html changes reverted before any commit (nothing shipped); this spec + brief + review remain on file as the record of a mis-scoped cycle. If a first-time-visitor orientation is ever wanted, it must be rebuilt from a substance-first rationale, not from an "abandoned" framing.

## 1. Context & current state

- index.html: hero section ends ~L215; `<section id="tab-shelf">` with category pills begins immediately after. No orientation between them.
- Published data index exists at `docs/data/verified-orgs.json` (served same-origin at `/data/verified-orgs.json`) with `total_verified_orgs`, `generated_at_utc`, `merkle_root_sha256` — real, cron-refreshed numbers.
- Design tokens already exist (`--pt-*`, `.hc-card`, violet system) from the 2026-12-17 Obsidian refresh.

## 2. Goals / non-goals

**Goals:** visible 3-step money-flow explainer + real vitals chips under the hero; graceful degradation; mobile-stacked layout.
**Non-goals:** card/ data/ worker changes; new origins; any money/vote figure.

## 3. Design

- New `<section class="pt-trust-strip">` inserted between the hero `</section>` and `<section id="tab-shelf">`.
- Three numbered steps in a responsive grid (3 cols desktop / 1 col mobile), violet numeral badges, arrow separators hidden on mobile; copy per brief (mechanism statements, not activity claims).
- Vitals row: four chips — [Verified organizations: <live>] [Last verification pass: <live date>] [Platform fees: $0.00] [Held by Polytab: $0.00].
- Live values: one `fetch("./data/verified-orgs.json", {cache:"no-store"})` on load, wrapped in try/catch; on failure the two live chips render the static-true fallback text ("registry-verified" / "see feeds") — never a guessed number. Numbers formatted with thousands separators client-side from the fetched integer only.
- Styling reuses tokens: `.hc-card`-family surface, `--pt-accent` numerals, no new fonts/origins.

## 4. Invariant impact

| Invariant | Impact | Mitigation |
|---|---|---|
| INV-DATA-01 | none | vitals = activity counts from real index; fee/held chips static $0.00 truths |
| INV-DATA-04 | none | copy = direct-settlement mechanism only |
| INV-QUOTA | none | static HTML + one same-origin fetch |
| CSP | none | same-origin fetch already allowed (`'self'`) |
| INV-VERIFY | gates at push | six suites + verifier unchanged |

## 5. Verification plan

- Local: render check in browser (desktop + 390px viewport), strip visible, fetch populates chips; kill-switch test: temporarily rename data path → chips fall back, no console errors, page otherwise unaffected.
- Live: after Pages deploy, fetch page HTML and confirm strip markup present; screenshot evidence.
- Exit criterion: strip renders on live site with real vitals; zero console errors; all gates green.

## 6. Rollout & rollback

- Rollout: single additive commit; Pages auto-deploys.
- Rollback: `git revert` of the single commit (purely additive section).

## 7. Review

Inline goldfish pass per checklist → `docs/egm/reports/2026-12-18_REVIEW_homepage-trust-strip.md`.

## 8. Open questions for owner

- None; approval gate only.