[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings=Get-StagingDatabaseSettings
Assert-StagingServer $settings
$privateRoot=Split-Path -Parent $settings.dataDirectory
$names=@('AUTHSHIELD_DB_URL','AUTHSHIELD_DB_USER','AUTHSHIELD_DB_PASSWORD','AUTHSHIELD_SESSION_PREFIX','AUTHSHIELD_SIGNING_PKCS12_PATH','AUTHSHIELD_SIGNING_PKCS12_PASSWORD','AUTHSHIELD_SIGNING_ASSURANCE')
$previous=@{}
foreach($name in $names){$previous[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
try {
 $env:AUTHSHIELD_DB_URL=$settings.url
 $env:AUTHSHIELD_DB_USER=$settings.appUser
 $env:AUTHSHIELD_DB_PASSWORD=$settings.appPassword
 $env:AUTHSHIELD_SESSION_PREFIX='AUTHSHIELD_SM'
 $signingPath=Join-Path $privateRoot 'signing.json'
 if(Test-Path -LiteralPath $signingPath){
  $signing=Get-Content -LiteralPath $signingPath -Raw|ConvertFrom-Json
  $env:AUTHSHIELD_SIGNING_PKCS12_PATH=$signing.path
  $env:AUTHSHIELD_SIGNING_PKCS12_PASSWORD=$signing.password
  $env:AUTHSHIELD_SIGNING_ASSURANCE=$signing.assurance
 }
 & (Join-Path $PSScriptRoot 'Start-SecureStaging.ps1')
} finally {foreach($name in $names){[Environment]::SetEnvironmentVariable($name,$previous[$name],'Process')}}
