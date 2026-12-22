param([Parameter(Mandatory=$true)][string]$TargetRoot)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $TargetRoot).Path
$source = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'baseline-sha256.json') -Raw | ConvertFrom-Json
$changes = @($manifest.PSObject.Properties)
foreach ($change in $changes) {
  $rel = $change.Name
  $target = Join-Path $root $rel
  $patch = Join-Path $source $rel
  if (-not (Test-Path -LiteralPath $target -PathType Leaf) -or -not (Test-Path -LiteralPath $patch -PathType Leaf)) { throw "Missing $rel; no files copied." }
  $targetHash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
  $patchHash = (Get-FileHash -LiteralPath $patch -Algorithm SHA256).Hash
  if ($targetHash -ne $change.Value.supplied_sha256) { throw "Baseline differs: $rel. Merge manually; no files copied." }
  if ($patchHash -ne $change.Value.patched_sha256) { throw "Patch integrity check failed: $rel. No files copied." }
}
foreach ($change in $changes) {
  Copy-Item -LiteralPath (Join-Path $source $change.Name) -Destination (Join-Path $root $change.Name) -Force
}
Write-Host "Copied $($changes.Count) website source files. No scripts, SQL, test, or documentation files overwritten."
