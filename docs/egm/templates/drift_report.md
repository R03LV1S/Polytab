# Drift Report — YYYY-MM-DD

> EGM drift pass: compare each document against the CURRENT source/data state. For every difference the owner (or the primary agent, for factual doc fixes) decides: update the doc or update the code. Historical log entries are NOT drift — they are history; flag only claims presented as CURRENT state.

- **Scope:** <folders/files compared>
- **Method:** read docs → verify each factual claim against repo state (counts via scripts/verifier, code via grep, external state via API probes where applicable)

## Findings

| # | Doc:line | Claim | Actual state | Kind | Disposition |
|---|---|---|---|---|---|
| 1 | | | | stale-current / historical-OK / code-changed / doc-wrong | |

## Positive confirmations (claims verified TRUE)

- <claim> — verified via <method>

## Actions taken in this commit

- <doc fixes applied, with commit reference>