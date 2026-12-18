# Polytab - Continuous verified-charity ingestion & shelf promotion (LOCAL, $0)
# ALSO: GRA Evidence Pipeline (single-script combined entrypoint)
# - Default (no -Mode / Polytab params): runs original Polytab continuous ingest loop.
# - -Mode Status|Ingest|RefreshQA|Push|All: runs GRA Evidence Pipeline.
#
# Guardrails (GRA): NO fabricated citations/IDs/amounts. NO VERIFIED without local hashed artifact + human/legal sign-off.
# Captures indexed as PENDING_LEGAL_REVIEW / PUBLIC_CAPTURE_UNAUTHENTICATED.
#
# NOTE: The Polytab tail (sleep/loop close) was reconstructed after an accidental overwrite; verify against your last known-good copy if behavior differs.
#
# --- Versioned-in-repo copy (2026-12-17, integrity remediation) ---
# Changes vs the Desktop copy:
#   1. $RepoPath default fixed: X:\PolyTabRepo-rewritten (does not exist) -> X:\PolyTab.
#   2. NEW integrity gate (step 3.5): verify-integrity.js + tests/integrity.test.js must pass
#      before any commit/push. On failure the cycle stages nothing and publishes nothing.
#      This prevents cross-layer data drift (shards/manifest/index/feeds) from ever reaching origin.
#   3. GRA -Mode behavior is byte-identical to the Desktop copy (other sessions rely on it).
# The Desktop copy remains functional but this repo copy is canonical going forward.
# Scheduling is NOT registered automatically; run manually or schedule deliberately:
#   powershell -ExecutionPolicy Bypass -File "X:\PolyTab\scripts\Polytab-Continuous-Ingest.ps1" -Once

param(
  # ---- Polytab params (backward compatible) ----
  [int]$IntervalHours = 6,          # how often to run
  [switch]$Once,                    # run a single cycle then exit
  [switch]$NoPromote,               # ingest registry only (skip --promote to shelf)
  [switch]$NoEnrich,                # skip crawling/enriching official websites & socials
  [int]$MaxEnrichFetches = 500,     # max website/social enrichment fetches per cycle
  [switch]$NoPush,                  # commit locally but do not push
  [string]$RepoPath = "X:\PolyTab",

  # ---- GRA Evidence Pipeline params ----
  [ValidateSet('','Status','Ingest','RefreshQA','Push','All')]
  [string]$Mode = '',
  [string]$Repo = '',                 # single repo path or name under W:\Legal\AFRICA
  [string]$File = '',                 # local artifact to ingest
  [string]$CitationId = '',
  [string]$Title = '',
  [string]$Url = '',
  [string]$Country = '',
  [string]$Iso = '',
  [string]$Date = '',
  [string]$AuthoringBody = '',
  [string]$Notes = '',
  [string]$Message = 'Evidence pipeline ingest/update (pending review)',
  [switch]$PushAfter,
  [switch]$AllAfricaAOFThiaroye       # target the 10 Thiaroye AOF repos
)

$ErrorActionPreference = "Continue"
$env:GIT_TERMINAL_PROMPT = "0"

function Log([string]$msg) {
  $ts = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
  Write-Host "[$ts] $msg"
}

# =========================
# GRA EVIDENCE PIPELINE
# =========================
function Run-GRA {
  $ErrorActionPreference = 'Stop'
  $LegalRoot = 'W:\Legal'
  $AfricaRoot = Join-Path $LegalRoot 'AFRICA'
  $PipelineCsv = Join-Path $LegalRoot '.opencode\PIPELINE_PACK\thiaroye_1944_us_nexus_pipeline.csv'
  $AOF = @('US_SN_SENEGAL','US_ML_MALI','US_CI_COTE_DIVOIRE','US_BF_BURKINA_FASO','US_GN_GUINEA','US_BJ_BENIN','US_TG_TOGO','US_NE_NIGER','US_MR_MAURITANIA','US_TD_CHAD')

  function Resolve-Repo([string]$r){
    if (-not $r) { return $null }
    if (Test-Path $r) { return (Resolve-Path $r).Path }
    $p = Join-Path $AfricaRoot $r
    if (Test-Path $p) { return $p }
    throw "Repo not found: $r"
  }
  function Get-TargetRepos {
    if ($AllAfricaAOFThiaroye) { return $AOF | ForEach-Object { Join-Path $AfricaRoot $_ } }
    if ($Repo) { return ,(Resolve-Repo $Repo) }
    throw 'Specify -Repo <path|name> or -AllAfricaAOFThiaroye'
  }
  function Invoke-RefreshQA([string[]]$repos){
    $py = @'
import importlib.util, sys
from pathlib import Path
base=Path(r"W:\Legal")
spec=importlib.util.spec_from_file_location("recon", str(base/".opencode/pilot_batch_asia8_reconcile.py"))
recon=importlib.util.module_from_spec(spec); spec.loader.exec_module(recon)
spec2=importlib.util.spec_from_file_location("b5", str(base/".opencode/batch5_qa.py"))
b5=importlib.util.module_from_spec(spec2); spec2.loader.exec_module(b5)
bad=[]
for rp in sys.argv[1:]:
    r=Path(rp)
    recon.refresh_manifest(r)
    iss=b5.check(r)
    print(("OK" if not iss else "ISSUES") + "\t" + r.name + "\t" + str(iss))
    if iss: bad.append(r.name)
print("BAD="+str(bad))
sys.exit(1 if bad else 0)
'@
    $tmp = Join-Path $env:TEMP ("gra_refreshqa_{0}.py" -f ([guid]::NewGuid().ToString('N')))
    Set-Content -Path $tmp -Value $py -Encoding UTF8
    try { & python $tmp @repos; $code=$LASTEXITCODE } finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue }
    if ($code -ne 0) { throw "Refresh/QA failed" }
  }
  function Invoke-Ingest([string[]]$repos){
    if (-not $File -or -not (Test-Path $File)) { throw "Ingest requires -File (existing local path)" }
    if (-not $CitationId -or -not $Title) { throw "Ingest requires -CitationId and -Title (no fabricated metadata)" }
    $ingest = Join-Path $LegalRoot '.opencode\PIPELINE_PACK\ingest_local_artifact.py'
    foreach($r in $repos){
      $name = Split-Path $r -Leaf
      $parts = $name.Split('_',3)
      $isoAuto = if ($parts.Length -ge 2) { $parts[1] } else { '' }
      $countryAuto = if ($parts.Length -ge 3) { $parts[2].Replace('_',' ') } else { '' }
      $cid = $CitationId.Replace('{ISO}', $isoAuto)
      Log "Ingesting into $name ($cid)"
      & python $ingest --repo $r --file $File --citation-id $cid --title $Title --url $Url --country ($(if($Country){$Country}else{$countryAuto})) --iso ($(if($Iso){$Iso}else{$isoAuto})) --date $Date --authoring-body $AuthoringBody --notes $Notes
      if ($LASTEXITCODE -ne 0) { throw "Ingest failed: $name" }
    }
  }
  function Invoke-Push([string[]]$repos){
    Log "Switching gh auth to GlobalRestitutionAlliance (GRA repos only)"
    $env:GH_TOKEN=$null; $env:GITHUB_TOKEN=$null
    gh auth switch -u GlobalRestitutionAlliance | Out-Null
    gh auth setup-git | Out-Null
    foreach($r in $repos){
      $name = Split-Path $r -Leaf
      git -C $r add -A
      git -C $r diff --cached --quiet
      if ($LASTEXITCODE -eq 0) { Log "No changes: $name"; continue }
      git -C $r commit -m $Message | Out-Null
      if ($LASTEXITCODE -ne 0) { throw "Commit failed: $name" }
      git -C $r push origin HEAD
      if ($LASTEXITCODE -ne 0) { throw "Push failed: $name" }
      Log "Pushed: $name"
    }
  }

  Log "GRA Evidence Pipeline | Mode=$Mode"
  switch ($Mode) {
    'Status' {
      if (Test-Path $PipelineCsv) {
        Log "Pipeline: $PipelineCsv"
        Import-Csv $PipelineCsv | Group-Object status | Sort-Object Count -Descending | Format-Table Name,Count -AutoSize
        Log "Next NOT_STARTED / MISSING / BLOCKED rows:"
        Import-Csv $PipelineCsv | Where-Object { $_.status -in @('NOT_STARTED','MISSING_NEEDS_SOURCE_URL','BLOCKED') } | Select-Object -First 15 priority,event_id,source_name,status,next_action | Format-Table -AutoSize
      } else { Log "No pipeline CSV found at $PipelineCsv" }
    }
    'Ingest' { $repos = Get-TargetRepos; Invoke-Ingest $repos; Invoke-RefreshQA $repos; if ($PushAfter) { Invoke-Push $repos } }
    'RefreshQA' { $repos = Get-TargetRepos; Invoke-RefreshQA $repos }
    'Push' { $repos = Get-TargetRepos; Invoke-Push $repos }
    'All' { $repos = Get-TargetRepos; if ($File) { Invoke-Ingest $repos }; Invoke-RefreshQA $repos; if ($PushAfter) { Invoke-Push $repos } }
  }
  Log "Done. (No VERIFIED status was set.)"
}

if ($Mode -ne '') { Run-GRA; exit 0 }

# =========================
# POLYTAB CONTINUOUS INGEST (original, restored)
# =========================
function Test-GitCleanState {
  $rebaseMerge = Join-Path $RepoPath ".git\rebase-merge"
  $rebaseApply = Join-Path $RepoPath ".git\rebase-apply"
  $mergeHead   = Join-Path $RepoPath ".git\MERGE_HEAD"
  if ((Test-Path $rebaseMerge) -or (Test-Path $rebaseApply) -or (Test-Path $mergeHead)) { return $false }
  $unmerged = git ls-files -u 2>&1
  if ($LASTEXITCODE -ne 0) { return $false }
  if ($unmerged -and ("$unmerged").Trim().Length -gt 0) { return $false }
  return $true
}

function Sync-RepoSafe {
  Log "Syncing with origin/main..."
  git fetch origin main 2>&1 | ForEach-Object { Write-Host $_ }
  if ($LASTEXITCODE -ne 0) { Log "git fetch failed; skipping cycle."; return $false }

  git pull --rebase --autostash origin main 2>&1 | ForEach-Object { Write-Host $_ }
  $pullExit = $LASTEXITCODE
  if ($pullExit -ne 0 -or -not (Test-GitCleanState)) {
    Log "Sync failed or left conflicts/rebase state (exit=$pullExit). Aborting rebase and skipping cycle."
    git rebase --abort 2>&1 | Out-Null
    git merge --abort 2>&1 | Out-Null
    return $false
  }
  return $true
}

if (-not (Test-Path $RepoPath)) { Write-Error "Repo not found: $RepoPath"; exit 1 }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Error "node is required but not found in PATH."; exit 1 }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Error "git is required but not found in PATH."; exit 1 }

Log "Polytab continuous ingest starting (repo=$RepoPath, interval=${IntervalHours}h, promote=$(-not $NoPromote), enrich=$(-not $NoEnrich), push=$(-not $NoPush), once=$Once)"
Log "Cost safety: local run (no Actions minutes). Uses free public sources only. No Cloudflare Workers deployed."
Log "Integrity gate: gate-check (identity guard + verifier + 6 suites) must pass before commit/push (extended 2026-12-18, Cycle #1)."

while ($true) {
  try {
    Set-Location $RepoPath

    # Pin GitHub auth to R03LV1S for this repo (deterministic; avoids env/active-account mixing)
    $env:GH_TOKEN=$null; $env:GITHUB_TOKEN=$null
    gh auth switch -u R03LV1S 2>&1 | Out-Null

    # Identity/credential pre-flight (INV-IDENTITY-01): fail closed BEFORE any ingest/commit/push.
    & node scripts/check-git-identity.js 2>&1 | ForEach-Object { Write-Host $_ }
    $guardOk = ($LASTEXITCODE -eq 0)

    if (-not $guardOk) {
      Log "Identity guard FAILED; skipping cycle (no ingest, no commit, no push). Diagnose: node scripts/check-git-identity.js"
    } elseif (-not (Sync-RepoSafe)) {
      # Do not ingest/commit/push from a conflicted or out-of-sync state
    } elseif (-not (Test-GitCleanState)) {
      Log "Repository not in clean state; skipping cycle."
    } else {
      # 1) Ingest evidence-backed registry records (and optionally promote to shelf)
      $promoteFlag = if ($NoPromote) { "" } else { "--promote" }
      # Race guard (Cycle #1 phase 3): capture the manifest merkle at cycle start and
      # pass it to the promote run; the ingest script refuses to commit if a concurrent
      # cycle changed the manifest mid-run (fail closed, no writes).
      $confirmPrefix = ""
      if ($promoteFlag -ne "") {
        $manPath = Join-Path $RepoPath "docs/data/verified-orgs.json"
        if (Test-Path $manPath) { $confirmPrefix = (Get-Content $manPath -Raw | ConvertFrom-Json).merkle_root_sha256 }
        if ($confirmPrefix) { $confirmPrefix = $confirmPrefix.Substring(0, [Math]::Min(16, $confirmPrefix.Length)) }
      }
      Log "Ingesting verified orgs $promoteFlag (race-guard confirm: $(if ($confirmPrefix) { $confirmPrefix.Substring(0,8) + '...' } else { 'off' })) ..."
      if ($promoteFlag -ne "") { node scripts/ingest-global-verified-orgs.js --promote --confirm $confirmPrefix 2>&1 | ForEach-Object { Write-Host $_ } }
      else { node scripts/ingest-global-verified-orgs.js 2>&1 | ForEach-Object { Write-Host $_ } }

      # 2) Enrich official websites & social media links ($0, free public sources)
      if (-not $NoEnrich) {
        Log "Enriching charity websites & social media links (cap=$MaxEnrichFetches)..."
        $env:MAX_ENRICH_FETCHES = "$MaxEnrichFetches"
        node scripts/enrich-charity-links.js 2>&1 | ForEach-Object { Write-Host $_ }
      }

      # 3) Regenerate feeds (honest-zero metrics mirrored from feed.json)
      Log "Generating feeds..."
      node scripts/generate-feeds.js 2>&1 | ForEach-Object { Write-Host $_ }

      # 3.5) INTEGRITY GATE (2026-12-17): cross-layer drift must never reach a commit.
      #      Covers: shard coverage, schema uniformity, count coherence, merkle,
      #      ISO validation, honest-zero (INV-DATA-01), zero-coordinates (INV-DATA-02),
      #      feed freshness, US-EIN location, duplicate registry_ids.
      $gateOk = $true
      Log "Integrity gate: gate-check (identity guard + verifier + 6 suites, fail-fast) ..."
      & node scripts/gate-check.js 2>&1 | ForEach-Object { Write-Host $_ }
      if ($LASTEXITCODE -ne 0) { $gateOk = $false }
      if (-not $gateOk) {
        Log "Integrity gate FAILED; skipping commit/push this cycle. Nothing staged, nothing published."
        Log "Diagnose: node scripts/verify-integrity.js --json"
        Log "Cycle complete (gate blocked)."
      } else {
        # 4) Commit & push only if changed
        git add -A 2>&1 | Out-Null
        $status = git status --porcelain 2>&1
        if ($status -and $status.Trim().Length -gt 0) {
          $msg = "Verified orgs: local ingest/promote + enrich + feeds (evidence-backed, honest-zero, integrity-gated) " + (Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ")
          Log "Changes detected; committing..."
          git -c user.email="R03LV1S@users.noreply.github.com" -c user.name="R03LV1S" commit -m $msg 2>&1 | ForEach-Object { Write-Host $_ }
          if ($LASTEXITCODE -eq 0 -and -not $NoPush) {
            Log "Pushing to origin/main..."
            git push origin main 2>&1 | ForEach-Object { Write-Host $_ }
            if ($LASTEXITCODE -ne 0) { Log "Push failed (non-fast-forward or remote error); will retry next cycle after sync." }
          } elseif ($NoPush) {
            Log "NoPush set; skipping push."
          }
        } else {
          Log "No changes to commit."
        }

        Log "Cycle complete."
      }
    }
  } catch {
    Log "Cycle error: $($_.Exception.Message)"
  }

  if ($Once) { Log "Once flag set; exiting."; break }
  $sec = [Math]::Max(1, $IntervalHours) * 3600
  Log "Sleeping ${IntervalHours}h..."
  Start-Sleep -Seconds $sec
}
