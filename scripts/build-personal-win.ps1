# SCPT RC.2 - construction locale pour usage personnel.
# Aucune modification de l'installation SCPT existante.
# Windows x64, Git, Node 24.15+ (24.x), pnpm 9.15.9 ou Corepack.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$revision = 'd537bbf2546a88f44d177d8671058a239d1e241d'
$lockHash = '6d249e49a2431d62482c5e7980964ce07104316fd9e26a518ab460771b3e2811'
function Invoke-Checked {
    param([string]$Executable, [string[]]$Arguments)
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Echec de $Executable (code $LASTEXITCODE)" }
}
if ($env:OS -ne 'Windows_NT') { throw 'Windows x64 requis.' }
$git = (Get-Command git.exe -ErrorAction Stop).Source
$node = (Get-Command node.exe -ErrorAction Stop).Source
$nodeInfo = & $node -p "JSON.stringify({version:process.versions.node,arch:process.arch})" | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $nodeInfo.arch -ne 'x64' -or $nodeInfo.version -notmatch '^24\.' -or [version]$nodeInfo.version -lt [version]'24.15.0') {
    throw 'Installez Node.js Windows x64, branche 24.x, version 24.15.0 minimum.'
}
$pnpm = Get-Command pnpm.cmd -ErrorAction SilentlyContinue
$prefix = @()
if ($pnpm -and ((& $pnpm.Source --version) -eq '9.15.9')) {
    $packageManager = $pnpm.Source
} else {
    $corepack = Get-Command corepack.cmd -ErrorAction SilentlyContinue
    if (-not $corepack) { throw 'pnpm 9.15.9 ou Corepack requis. Installez pnpm 9.15.9 avec npm install -g pnpm@9.15.9.' }
    $packageManager = $corepack.Source
    $prefix = @('pnpm@9.15.9')
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$work = Join-Path $env:LOCALAPPDATA "SCPT-Personal-Build\$stamp"
$destination = Join-Path ([Environment]::GetFolderPath('MyDocuments')) "SCPT-Installateur-$stamp"
New-Item -ItemType Directory -Path $work,$destination | Out-Null
Start-Transcript -Path (Join-Path $destination 'construction.txt') | Out-Null
try {
    Invoke-Checked $git @('clone','--no-checkout','--branch','release/phase14-rc','--single-branch','https://github.com/DANIELKIKUNDA/SCPT.git',(Join-Path $work 'SCPT'))
    Push-Location (Join-Path $work 'SCPT')
    try {
        Invoke-Checked $git @('checkout','--detach',$revision)
        $actual = (& $git rev-parse HEAD).Trim()
        if ($LASTEXITCODE -ne 0 -or $actual -ne $revision) { throw 'Revision incorrecte.' }
        if ((Get-FileHash 'pnpm-lock.yaml' -Algorithm SHA256).Hash -ne $lockHash) { throw 'Lockfile incorrect.' }
        Invoke-Checked $packageManager ($prefix + @('env:check'))
        Invoke-Checked $packageManager ($prefix + @('install','--frozen-lockfile'))
        Invoke-Checked $packageManager ($prefix + @('package:win'))
        Invoke-Checked $packageManager ($prefix + @('verify:win-package'))
        $file = 'SCPT Setup 1.0.0-rc.2.exe'
        $target = Join-Path $destination $file
        Copy-Item -LiteralPath (Join-Path 'dist' $file) -Destination $target
        $hash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
        "$hash  $file" | Set-Content -LiteralPath (Join-Path $destination 'SHA256.txt') -Encoding ASCII
        "Commit: $revision" | Set-Content -LiteralPath (Join-Path $destination 'SOURCE.txt') -Encoding ASCII
        Write-Host "PASS - $target" -ForegroundColor Green
        Write-Host "SHA256: $hash"
        Write-Host 'Ouvrez le Setup pour votre compte. Aucun lancement automatique.'
    } finally { Pop-Location }
} finally { Stop-Transcript | Out-Null }
Start-Process explorer.exe -ArgumentList ('"' + $destination + '"')
