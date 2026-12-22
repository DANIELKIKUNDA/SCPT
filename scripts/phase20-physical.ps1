# Runs the complete scenario with 8 or 4 GiB of usable physical memory and fewer processors.
param([Parameter(Mandatory)][int]$TargetGiB, [Parameter(Mandatory)][int]$Processors)
$ErrorActionPreference = 'Stop'
$ready = Join-Path $env:RUNNER_TEMP 'ballast.txt'
$log = Join-Path $env:RUNNER_TEMP 'ballast-error.txt'
$ballast = Start-Process pwsh -PassThru -WindowStyle Hidden -RedirectStandardError $log -ArgumentList @(
  '-NoProfile', '-File', (Join-Path $PSScriptRoot 'phase20-ballast.ps1'), '-TargetGiB', $TargetGiB, '-Ready', $ready)
$samples = $null
$code = 1
try {
  for ($i = 0; $i -lt 120 -and !(Test-Path $ready); $i++) {
    if ($ballast.HasExited) { throw "Ballast failed: $(Get-Content $log -Raw)" }
    Start-Sleep 1
  }
  if (!(Test-Path $ready)) { throw 'Ballast timed out' }
  Start-Sleep 2
  $os = Get-CimInstance Win32_OperatingSystem
  Write-Host "LOWMEM_START $(Get-Content $ready) FREE_MIB=$([math]::Floor($os.FreePhysicalMemory / 1024)) PROCESSORS=$Processors"
  $env:SCPT_ECO_8GB = '1'
  # Child processes inherit the processor affinity.
  [Diagnostics.Process]::GetCurrentProcess().ProcessorAffinity = [IntPtr]((1 -shl $Processors) - 1)
  $holder = $ballast.Id
  $samples = Start-ThreadJob {
    $min = [int]::MaxValue; $page = 0; $count = 0
    while (Get-Process -Id $using:holder -ErrorAction SilentlyContinue) {
      $os = Get-CimInstance Win32_OperatingSystem
      $min = [math]::Min($min, [math]::Floor($os.FreePhysicalMemory / 1024))
      $used = (Get-CimInstance Win32_PageFileUsage | Measure-Object CurrentUsage -Sum).Sum
      $page = [math]::Max($page, [int]$used); $count++
      Start-Sleep 5
    }
    "MIN_FREE_MIB=$min PEAK_PAGEFILE_MIB=$page SAMPLES=$count"
  }
  $clock = [Diagnostics.Stopwatch]::StartNew()
  node scripts/phase16-electron-e2e.cjs dist/phase16/cours dist/phase16/proof
  $code = $LASTEXITCODE
  Write-Host "LOWMEM_SCENARIO TARGET_GIB=$TargetGiB EXIT=$code MINUTES=$([math]::Round($clock.Elapsed.TotalMinutes, 1)) BALLAST_ALIVE=$(!$ballast.HasExited)"
  if ($ballast.HasExited) { $code = 1 }
} finally {
  if (!$ballast.HasExited) { $ballast.Kill() }
  if ($samples) { Write-Host "LOWMEM_RESULT TARGET_GIB=$TargetGiB $($samples | Wait-Job -Timeout 60 | Receive-Job)" }
}
if ($code) { throw "Scenario failed with $TargetGiB GiB" }
