[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
if (Get-NetTCPConnection -State Listen -LocalPort $settings.port -ErrorAction SilentlyContinue) { throw 'Staging database port is occupied. Preserve the running process.' }
if (-not (Test-Path -LiteralPath $settings.serverConfig)) { throw 'Private server configuration missing.' }
# --defaults-file is first and prevents loading or changing XAMPP's active configuration.
& $settings.serverExecutable ("--defaults-file=" + $settings.serverConfig) '--console'
if ($LASTEXITCODE -ne 0) { throw 'The isolated staging database exited with an error. No process was stopped or restarted.' }
