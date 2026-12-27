[CmdletBinding()]
param([string]$OutputPath)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
Assert-StagingServer $settings
$privateRoot = [IO.Path]::GetFullPath((Split-Path -Parent $settings.dataDirectory))
$backupDirectory = Join-Path $privateRoot 'backups'
New-Item -ItemType Directory -Force -Path $backupDirectory | Out-Null
$identity = '{0}\{1}' -f $env:USERDOMAIN, $env:USERNAME
& icacls.exe $backupDirectory '/inheritance:r' '/grant:r' ($identity + ':(OI)(CI)F') | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict backup directory permissions.' }
if (-not $OutputPath) {
    $OutputPath = Join-Path $backupDirectory ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N') + '-authshield_staging.sql')
}
$target = [IO.Path]::GetFullPath($OutputPath)
if (-not $target.StartsWith($backupDirectory + '\', [StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetExtension($target) -ne '.sql') {
    throw 'Backup output must be a new SQL file inside the private staging backup directory.'
}
if ((Test-Path -LiteralPath $target) -or (Test-Path -LiteralPath ($target + '.json'))) { throw 'Existing backup must be preserved; choose a new filename.' }
$dumpExecutable = Join-Path (Split-Path -Parent $settings.clientExecutable) 'mariadb-dump.exe'
if (-not (Test-Path -LiteralPath $dumpExecutable)) { $dumpExecutable = Join-Path (Split-Path -Parent $settings.clientExecutable) 'mysqldump.exe' }
if (-not (Test-Path -LiteralPath $dumpExecutable)) { throw 'The XAMPP dump utility is missing. No database was changed.' }
$errorsPath = $target + '.errors.log'
# The config is first and contains credentials outside Git. The explicit schema cannot come from client input.
# --result-file writes raw dump bytes without PowerShell 5 text encoding conversion.
& $dumpExecutable ("--defaults-extra-file=" + $settings.rootClientConfig) '--single-transaction' '--quick' '--skip-lock-tables' '--skip-add-locks' '--skip-add-drop-table' '--routines' '--events' '--triggers' '--hex-blob' '--default-character-set=utf8mb4' ("--result-file=" + $target) 'authshield_staging' 2> $errorsPath
$code = $LASTEXITCODE
if ($code -ne 0 -or -not (Test-Path -LiteralPath $target) -or (Get-Item -LiteralPath $target).Length -eq 0) {
    throw 'Staging dump failed. Partial output was preserved privately for inspection; no success is recorded.'
}
$hash = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
$version = (& $dumpExecutable '--version' | Out-String).Trim()
[ordered]@{
    capturedAtUtc = [DateTime]::UtcNow.ToString('o')
    schema = 'authshield_staging'
    verifiedServerPort = 13326
    verifiedDataDirectory = $settings.dataDirectory
    dumpFile = $target
    sha256 = $hash
    bytes = (Get-Item -LiteralPath $target).Length
    dumpUtility = $version
    singleTransaction = $true
    restoreTested = $false
    note = 'Logical backup of the verified isolated staging schema only. TOTP encryption key must be backed up separately. Original XAMPP database on 3306 was not read. A valid dump and checksum do not prove restore success.'
} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath ($target + '.json') -Encoding utf8
Write-Output ('Staging backup created privately: ' + $target)
Write-Output ('SHA256: ' + $hash)
Write-Output 'Restore was not executed. Preserve the TOTP encryption key separately.'
