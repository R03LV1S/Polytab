# EGM Integration — Elephant-Goldfish Model for Polytab

**Upstream:** [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model) · homepage [egm.dev](https://egm.dev) · license **Apache-2.0** (attribution required; see `NOTICE` line below) · integrated 2026-12-18 by owner direction ("incorporate this into the polytab project").

SPDX-License-Identifier: Apache-2.0
Copyright (c) Google LLC — adapted work for Polytab retains this notice.

## What EGM is

A spec-driven development workflow plugin for AI coding agents:

- **Elephant** — a context-rich session that drafts the specification (`concepts_brief.md` → `design_draft.md`).
- **Goldfish** — *fresh, read-only* reviewer passes that examine the draft and referenced source **without the earlier conversation**, exposing unstated assumptions and blind spots before implementation.
- **Owner** — makes the architectural trade-offs and approves the spec before any code is written (the approval gate never moves).

Upstream skills: `egm`, `egm-brainstorm`, `egm-draft`, `egm-review`, `egm-review-loop`, `egm-drift-report`, `egm-bootstrap`, `egm-lite`, `egm-resolve`.

## How Polytab uses it (governance-compliant adaptation)

Upstream EGM review stages require sessions that can spawn **fresh subagents**. Polytab's `AGENTS.md` **INV-QUOTA-01 bans subagent spawning** (all work inline by the primary agent; $0 quota invariant). Therefore Polytab adopts the EGM *method and artifacts* with two compliant reviewer mechanisms:

1. **Inline fresh-context pass (default):** after a draft is written, the primary agent performs a structured reviewer pass restricted to *only* the draft + the referenced source files (no conversation history, no implementation memory), using `goldfish_review_checklist.md`. Findings go to a report file; the owner dispositions them.
2. **Owner-spawned fresh session (optional, stronger):** the owner opens a brand-new session (zero carried context) with the review prompt — this is literally EGM's "fresh goldfish" and remains available at any time without violating INV-QUOTA-01 (the owner spawns it, not the agent).

The **approval gate is unchanged**: a `design_draft.md` is a proposal. Nothing in this repo implements a draft until the owner says go.

## Repo layout

```
docs/egm/
  README.md                      <- this file
  goldfish_review_checklist.md   <- reviewer checklist (EGM principles + Polytab invariants)
  templates/
    concepts_brief.md            <- brainstorm output template
    design_draft.md              <- spec draft template (sectioned, approval-gated)
    review_report.md             <- staged goldfish review findings template
    drift_report.md              <- docs-vs-code drift template
  reports/                       <- dated EGM run outputs (YYYY-MM-DD_*.md)
  specs/                         <- approval-gated design drafts, one folder per feature
```

## Installing the upstream plugin (per harness, owner's machine, $0)

The real plugin installs per-harness and gives you the `/egm*` commands in your agent of choice:

```sh
# Claude Code
claude plugin marketplace add google/elephant-goldfish-model
claude plugin install egm@egm
# Codex CLI
codex plugin marketplace add google/elephant-goldfish-model
codex plugin add egm@egm
# Antigravity CLI
agy plugin install https://github.com/google/elephant-goldfish-model
```

OpenCode is supported upstream too — see `docs/opencode.md` / `docs/opencode_v2.md` in the upstream repo. When a harness plugin is installed, run its review/drift commands against the files under `docs/egm/` and commit the reports here; the inline pass above remains the fallback for sessions without subagent capability.

## Naming conventions (EGM upstream)

- Reviews: `zoom_out_report.md` first, then stage reports → Polytab stores consolidated copies as `reports/YYYY-MM-DD_REVIEW_<subject>.md`.
- Drift: `YYYY-MM-DD_DRIFT_REPORT.md` → `reports/`.
- Specs: `concepts_brief.md` → `design_draft.md` → approved → implement → `reports/` for post-implementation drift re-check.