[CmdletBinding()]
param([Parameter(Mandatory=$true)][switch]$DevelopmentCertificateConfirmed,
 [string]$JavaHome='C:\Users\huyke\.vscode\extensions\redhat.java-1.60.2026121008-win32-x64\jre\25.0.5.1-win32-x86_64')
$ErrorActionPreference='Stop'
if(-not $DevelopmentCertificateConfirmed){throw 'Select the development PKCS#12 option explicitly before initializing this fixture.'}
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings=Get-StagingDatabaseSettings
$privateRoot=Split-Path -Parent $settings.dataDirectory
$configuration=Join-Path $privateRoot 'signing.json'
if(Test-Path -LiteralPath $configuration){throw 'Preserve the existing provider configuration. No key or certificate was replaced.'}
$keytool=Join-Path $JavaHome 'bin\keytool.exe'
if(-not(Test-Path -LiteralPath $keytool)){throw 'JDK keytool missing.'}
$directory=Join-Path $privateRoot ('signing\'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $directory | Out-Null
$keyfile=Join-Path $directory 'development-server.p12'
$randomBytes=New-Object byte[] 32
$random=[Security.Cryptography.RandomNumberGenerator]::Create()
try{$random.GetBytes($randomBytes)}finally{$random.Dispose()}
$password=[Convert]::ToBase64String($randomBytes)
$previous=$env:LMS_FIXTURE_STORE_PASSWORD
try {
 $env:LMS_FIXTURE_STORE_PASSWORD=$password
 & $keytool '-J-Xmx64m' '-genkeypair' '-alias' 'authshield-staging' '-keyalg' 'RSA' '-keysize' '3072' '-sigalg' 'SHA256withRSA' '-dname' 'CN=AuthShield Development Server,OU=Isolated Staging,O=Development Only' '-validity' '365' '-ext' 'KU=digitalSignature' '-storetype' 'PKCS12' '-keystore' $keyfile '-storepass:env' 'LMS_FIXTURE_STORE_PASSWORD' '-keypass:env' 'LMS_FIXTURE_STORE_PASSWORD' *> (Join-Path $directory 'keytool-private.log')
 if($LASTEXITCODE-ne0){throw 'Certificate generation failed. Preserve the private fixture for inspection.'}
 $text=@{path=$keyfile;password=$password;assurance='DEVELOPMENT_SELF_SIGNED';legalValidityAsserted=$false;qualifiedTimestamp=$false}|ConvertTo-Json
 $stream=[IO.File]::Open($configuration,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
 try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($text);$stream.Write($bytes,0,$bytes.Length)}finally{$stream.Dispose()}
}finally{$env:LMS_FIXTURE_STORE_PASSWORD=$previous}
Write-Output 'Created a development SERVER certificate outside Git. No legal/individual identity or qualified timestamp is asserted.'
Write-Output 'No running process, trust store, Windows certificate store or provider configuration was replaced.'
