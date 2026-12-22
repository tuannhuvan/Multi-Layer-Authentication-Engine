[CmdletBinding()]
param([string]$JavaHome = 'C:\Users\huyke\.vscode\extensions\redhat.java-1.60.2026121008-win32-x64\jre\25.0.5.1-win32-x86_64')
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
Assert-StagingServer $settings
if (Get-NetTCPConnection -State Listen -LocalPort 18096 -ErrorAction SilentlyContinue) { throw 'A staging application is running. Preserve it; do not migrate its schema while active.' }
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$jar = Join-Path $repositoryRoot 'secure-app\target\authshield-secure-1.0.0.jar'
$java = Join-Path $JavaHome 'bin\java.exe'
foreach ($file in @($jar,$java)) { if (-not (Test-Path -LiteralPath $file)) { throw 'Build the new secure application with JDK 25 first.' } }
$previous = @{}
foreach ($name in @('AUTHSHIELD_DB_URL','AUTHSHIELD_MIGRATION_USER','AUTHSHIELD_MIGRATION_PASSWORD','AUTHSHIELD_DB_USER','AUTHSHIELD_DB_PASSWORD','AUTHSHIELD_TOTP_KEY')) { $previous[$name]=[Environment]::GetEnvironmentVariable($name,'Process') }
try {
 foreach ($name in @('AUTHSHIELD_DB_USER','AUTHSHIELD_DB_PASSWORD','AUTHSHIELD_TOTP_KEY')) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
 $env:AUTHSHIELD_DB_URL=$settings.url
 $env:AUTHSHIELD_MIGRATION_USER=$settings.migrationUser
 $env:AUTHSHIELD_MIGRATION_PASSWORD=$settings.migrationPassword
 & $java '-Xms32m' '-Xmx128m' '-Dloader.main=vn.edu.authshield.secure.DatabaseMigrator' '-cp' $jar 'org.springframework.boot.loader.launch.PropertiesLauncher'
 if ($LASTEXITCODE -ne 0) { throw 'Migration-only command failed. No application was started.' }
} finally { foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') } }
