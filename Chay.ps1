[CmdletBinding()]
param([Parameter(Mandatory=$true, Position=0)][ValidateSet('admin','fe','be','db','ai','pma','status')][string]$Service)
$ErrorActionPreference = 'Stop'
$ports = [ordered]@{ db=13326; ai=11434; be=18096; admin=18099; fe=18097; pma=18098 }
$Service = $Service.ToLowerInvariant()
$toolsPath = Join-Path $PSScriptRoot 'tools\signing-mobile'
$listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Select-Object -ExpandProperty LocalPort)
if ($Service -eq 'status') {
    foreach ($name in $ports.Keys) {
        [pscustomobject]@{Service=$name; Port=$ports[$name]; Listening=($ports[$name] -in $listeners)}
    }
    return
}
if ($ports[$Service] -in $listeners) {
    Write-Output ("Port {0} is already in use. Kept the existing process." -f $ports[$Service])
    return
}
switch ($Service) {
    'db'  { & (Join-Path $toolsPath 'Start-DatabaseStaging.ps1') }
    'ai'  { & (Join-Path $PSScriptRoot 'tools\staging\Start-QwenStaging.ps1') }
    'pma' { & (Join-Path $toolsPath 'Start-PhpMyAdminStaging.ps1') }
    'be'  { & (Join-Path $toolsPath 'Run-LmsStaging.ps1') }
    default {
        & node (Join-Path $toolsPath 'portal.mjs') $Service
        if ($LASTEXITCODE -ne 0) { throw "Cannot start $Service on port $($ports[$Service])." }
    }
}
