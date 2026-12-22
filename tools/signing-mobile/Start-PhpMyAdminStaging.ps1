[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
Assert-StagingServer $settings
if (Get-NetTCPConnection -State Listen -LocalPort 18098 -ErrorAction SilentlyContinue) { throw 'Port 18098 is occupied. Preserve the running process.' }
$privateRoot = Split-Path -Parent $settings.dataDirectory
$sessionDirectory = Join-Path $privateRoot 'php-sessions'
$tempDirectory = Join-Path $privateRoot 'phpmyadmin-temp'
foreach ($directory in @($sessionDirectory,$tempDirectory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
$phpIni = Join-Path (Split-Path -Parent $settings.phpExecutable) 'php.ini'
if (-not (Test-Path -LiteralPath $phpIni)) { throw 'XAMPP PHP configuration missing; wait for installation completion.' }
& $settings.phpExecutable '-c' $phpIni '-d' ("session.save_path=" + $sessionDirectory) '-d' 'session.name=AuthShieldSigningPma' '-d' 'session.cookie_httponly=1' '-d' 'session.cookie_samesite=Strict' '-d' 'display_errors=0' '-d' 'log_errors=1' '-d' ("error_log=" + (Join-Path $privateRoot 'php-errors.log')) '-S' '127.0.0.1:18098' '-t' $settings.phpMyAdminDirectory
if ($LASTEXITCODE -ne 0) { throw 'The isolated phpMyAdmin server exited with an error. Apache was not changed.' }
