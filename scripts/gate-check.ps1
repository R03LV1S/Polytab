# Polytab integrity gate - Windows manual entry point (parity wrapper for
# scripts/gate-check.js, which remains the single source of truth; the versioned
# orchestrator calls gate-check.js directly via node). Same checks, same order,
# fail-fast; emits "GATE: PASS" / "GATE: FAIL step=<name>".
# Keep in sync with scripts/gate-check.js (SUITES list) - INV-VERIFY-01 standing rule.
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
if (-not $repo) { $repo = (Get-Location).Path }

$steps = @()
if ($env:GITHUB_ACTIONS -ne "true") {
    # identity guard is owner-machine-only (G1/G3 can't pass on fresh CI runners)
    $steps += ,@("identity-guard", @("scripts/check-git-identity.js"))
}
$steps += ,@("verifier", @("scripts/verify-integrity.js"))
foreach ($s in @("event-radar", "feeds", "markets", "bounty-id", "integrity", "campaign-schema")) {
    $steps += ,@("test:$s", @("tests/$s.test.js"))
}

foreach ($step in $steps) {
    $name = $step[0]
    $script = $step[1][0]
    & node (Join-Path $repo $script)
    if ($LASTEXITCODE -ne 0) {
        Write-Host "GATE: FAIL step=$name"
        exit 1
    }
}
Write-Host "GATE: PASS"
exit 0