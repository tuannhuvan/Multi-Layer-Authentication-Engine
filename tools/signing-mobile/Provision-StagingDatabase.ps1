[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings = Get-StagingDatabaseSettings
try { Assert-StagingServer $settings }
catch {
 # Fresh install root has no password. Verify the server's datadir before setting a fixed staging root password.
 $bootstrap = $settings.PSObject.Copy()
 $bootstrap.rootClientConfig = $settings.bootstrapClientConfig
 Assert-StagingServer $bootstrap
 $principal = [string](@(Invoke-StagingSql $bootstrap 'SELECT CURRENT_USER();')[0])
 if ($principal -notin @('root@localhost','root@127.0.0.1')) { throw 'Unexpected bootstrap root identity; preserve the instance for inspection.' }
 $rootPassword = ConvertTo-StagingSqlLiteral $settings.rootPassword
 $rootHosts = @(Invoke-StagingSql $bootstrap "SELECT Host FROM mysql.user WHERE User='root';")
 $localHosts = @('localhost','127.0.0.1','::1',$env:COMPUTERNAME)
 $rootSql = ''
 foreach ($rootHost in $rootHosts) {
  if ([string]$rootHost -notin $localHosts) { throw 'Unexpected root host in the new private instance; preserve it for inspection.' }
  $hostLiteral = ConvertTo-StagingSqlLiteral ([string]$rootHost)
  $rootSql += "ALTER USER 'root'@" + $hostLiteral + ' IDENTIFIED BY ' + $rootPassword + ";`n"
 }
 Invoke-StagingSql $bootstrap $rootSql | Out-Null
 Assert-StagingServer $settings
}
$migrationPassword = ConvertTo-StagingSqlLiteral $settings.migrationPassword
$appPassword = ConvertTo-StagingSqlLiteral $settings.appPassword
$sql = @"
CREATE DATABASE IF NOT EXISTS authshield_staging CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'authshield_sm_migrate'@'127.0.0.1' IDENTIFIED BY $migrationPassword;
CREATE USER IF NOT EXISTS 'authshield_sm_app'@'127.0.0.1' IDENTIFIED BY $appPassword;
GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX,REFERENCES ON authshield_staging.* TO 'authshield_sm_migrate'@'127.0.0.1';
"@
Invoke-StagingSql $settings $sql | Out-Null
$emptyInstallerSchema = @(Invoke-StagingSql $settings "SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='test';")
if ([int]$emptyInstallerSchema[0] -eq 1) {
 $installerTables = @(Invoke-StagingSql $settings "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='test';")
 if ([int]$installerTables[0] -ne 0) { throw 'Installer test schema contains tables; preserve it and investigate manually.' }
 # Only the empty schema created by the NEW private MariaDB installer is removed.
 # Assert-StagingServer above excludes both original servers and every other datadir.
 Invoke-StagingSql $settings 'DROP DATABASE test;' | Out-Null
}
Write-Output 'Dedicated staging schema and two local accounts provisioned. Existing passwords were not reset.'
Write-Output 'Provisioning preserves existing runtime grants. For a fresh instance, migrate and apply table grants before the first launch; never migrate a running application.'
