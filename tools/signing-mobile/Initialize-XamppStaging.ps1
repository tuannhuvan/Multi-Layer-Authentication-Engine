[CmdletBinding()]
param([string]$XamppRoot = 'D:\xampp')
$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$privateRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'AuthShield-Signing-Mobile-Staging'))
$xamppPath = [IO.Path]::GetFullPath($XamppRoot)
if ($privateRoot.StartsWith($repositoryRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or $privateRoot.StartsWith($xamppPath + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Private data must stay outside the repository and XAMPP installation.' }
$databasePath = Join-Path $privateRoot 'database.json'
if (Test-Path -LiteralPath $databasePath) {
 $existing = Get-Content -LiteralPath $databasePath -Raw | ConvertFrom-Json
 if ($existing.schema -ne 'authshield_staging' -or $existing.port -ne 13326 -or $existing.dataDirectory -ne (Join-Path $privateRoot 'mariadb-data')) { throw 'Existing staging configuration differs. Preserve it and investigate manually.' }
 Write-Output 'Existing staging instance configuration preserved. No database or password was reset.'
 return
}
$installer = Join-Path $xamppPath 'mysql\bin\mariadb-install-db.exe'
$server = Join-Path $xamppPath 'mysql\bin\mariadbd.exe'
if (-not (Test-Path -LiteralPath $server)) { $server = Join-Path $xamppPath 'mysql\bin\mysqld.exe' }
$client = Join-Path $xamppPath 'mysql\bin\mariadb.exe'
if (-not (Test-Path -LiteralPath $client)) { $client = Join-Path $xamppPath 'mysql\bin\mysql.exe' }
$php = Join-Path $xamppPath 'php\php.exe'
$phpMyAdminSource = Join-Path $xamppPath 'phpMyAdmin'
foreach ($required in @($installer,$server,$client,$php,$phpMyAdminSource)) { if (-not (Test-Path -LiteralPath $required)) { throw 'XAMPP installation is not complete. Wait for installer completion; missing required component.' } }
if (Get-NetTCPConnection -State Listen -LocalPort 13326 -ErrorAction SilentlyContinue) { throw 'Port 13326 is occupied. Preserve the running instance.' }
$dataDirectory = Join-Path $privateRoot 'mariadb-data'
$phpMyAdminDirectory = Join-Path $privateRoot 'phpmyadmin'
foreach ($newDirectory in @($dataDirectory,$phpMyAdminDirectory)) { if (Test-Path -LiteralPath $newDirectory) { throw "Existing directory must be preserved: $newDirectory. Do not initialize over it." } }
New-Item -ItemType Directory -Force -Path $privateRoot | Out-Null
$identity = '{0}\{1}' -f $env:USERDOMAIN,$env:USERNAME
& icacls.exe $privateRoot '/inheritance:r' '/grant:r' ($identity + ':(OI)(CI)F') | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict staging data to the current user.' }
$rootPassword = 'StagingRoot@2026!'
$migrationPassword = 'StagingMigrate@2026!'
$appPassword = 'StagingApp@2026!'
# No --service or --allow-remote-root-access: never alter Windows services.
# Bootstrap without a password argument. The bound localhost instance is secured via stdin SQL before provisioning.
& $installer ("--datadir=$dataDirectory") '--port=13326' 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Staging initialization failed. Preserve the new directory for inspection; nothing was deleted.' }
$serverConfig = Join-Path $privateRoot 'mariadb-staging.ini'
$baseDirectory = (Join-Path $xamppPath 'mysql').Replace('\','/')
$dataConfig = $dataDirectory.Replace('\','/')
$config = @"
[mysqld]
basedir=$baseDirectory
datadir=$dataConfig
bind-address=127.0.0.1
port=13326
# Windows installer creates root@localhost. Keep loopback name resolution enabled
# so the initial authenticated TCP provisioning flow can match that local account.
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
max_connections=30
innodb_buffer_pool_size=32M
sql_mode=STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION
log-error=$dataConfig/staging-error.log
pid-file=$dataConfig/staging.pid
local-infile=0
[client]
host=127.0.0.1
port=13326
protocol=tcp
default-character-set=utf8mb4
"@
$utf8 = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText($serverConfig,$config,$utf8)
$rootClientConfig = Join-Path $privateRoot 'root-client.ini'
[IO.File]::WriteAllText($rootClientConfig,"[client]`nhost=127.0.0.1`nport=13326`nprotocol=tcp`nuser=root`npassword=$rootPassword`ndefault-character-set=utf8mb4`n",$utf8)
$bootstrapClientConfig = Join-Path $privateRoot 'bootstrap-client.ini'
[IO.File]::WriteAllText($bootstrapClientConfig,"[client]`nhost=127.0.0.1`nport=13326`nprotocol=tcp`nuser=root`ndefault-character-set=utf8mb4`n",$utf8)
Copy-Item -LiteralPath $phpMyAdminSource -Destination $phpMyAdminDirectory -Recurse
$keyBytes = New-Object byte[] 24
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $random.GetBytes($keyBytes) } finally { $random.Dispose() }
$cookieSecret = [Convert]::ToBase64String($keyBytes)
$phpConfig = @'
<?php
$cfg['blowfish_secret'] = '__COOKIE_SECRET__';
$cfg['SessionName'] = 'AuthShieldSigningPma';
$cfg['AllowArbitraryServer'] = false;
$cfg['ServerDefault'] = 1;
$cfg['TempDir'] = __DIR__ . '/../phpmyadmin-temp';
$i = 1;
$cfg['Servers'][$i]['verbose'] = 'AuthShield isolated staging';
$cfg['Servers'][$i]['auth_type'] = 'cookie';
$cfg['Servers'][$i]['host'] = '127.0.0.1';
$cfg['Servers'][$i]['port'] = '13326';
$cfg['Servers'][$i]['connect_type'] = 'tcp';
$cfg['Servers'][$i]['AllowNoPassword'] = false;
$cfg['Servers'][$i]['only_db'] = ['authshield_staging'];
$cfg['Servers'][$i]['hide_db'] = '^(information_schema|performance_schema|mysql|sys|test)$';
$cfg['Servers'][$i]['AllowRoot'] = false;
$cfg['PmaNoRelation_DisableWarning'] = true;
'@
$phpConfig = $phpConfig.Replace('__COOKIE_SECRET__',$cookieSecret)
[IO.File]::WriteAllText((Join-Path $phpMyAdminDirectory 'config.inc.php'),$phpConfig,$utf8)
New-Item -ItemType Directory -Path (Join-Path $privateRoot 'phpmyadmin-temp') -Force | Out-Null
$settings = [ordered]@{
 schema='authshield_staging';port=13326;url='jdbc:mariadb://127.0.0.1:13326/authshield_staging';
 rootUser='root';rootPassword=$rootPassword;migrationUser='authshield_sm_migrate';migrationPassword=$migrationPassword;
 appUser='authshield_sm_app';appPassword=$appPassword;dataDirectory=$dataDirectory;serverConfig=$serverConfig;
 serverExecutable=$server;clientExecutable=$client;rootClientConfig=$rootClientConfig;bootstrapClientConfig=$bootstrapClientConfig;
 phpExecutable=$php;phpMyAdminDirectory=$phpMyAdminDirectory;phpMyAdminPort=18098
}
$stream = [IO.File]::Open($databasePath,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try { $bytes=$utf8.GetBytes(($settings | ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }
Write-Output "Created isolated staging configuration: $databasePath"
Write-Output 'No DB server, Apache, PHP server, service, or application started. XAMPP data/configuration stay unchanged.'
