param(
 [string]$PrivateRoot = 'D:\AuthShield-Staging-Tools\native-signing-v4',
 [string]$JavaHome = 'C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot'
)
$ErrorActionPreference = 'Stop'
$privatePath = [IO.Path]::GetFullPath($PrivateRoot)
$keyFile = Join-Path $privatePath 'native-sm-staging.p12'
$settingsFile = Join-Path $privatePath 'signing-settings.json'
$keytool = Join-Path $JavaHome 'bin\keytool.exe'
if (!(Test-Path -LiteralPath $keytool -PathType Leaf)) { throw 'JDK keytool is required.' }
if ((Test-Path -LiteralPath $keyFile) -or (Test-Path -LiteralPath $settingsFile)) {
 if (!(Test-Path -LiteralPath $keyFile) -or !(Test-Path -LiteralPath $settingsFile)) { throw 'Partial key setup exists; refusing to overwrite either file.' }
 Write-Output 'Existing private staging key retained; no key or password was replaced.'
 exit 0
}
New-Item -ItemType Directory -Path $privatePath -Force | Out-Null
$principal = [Security.Principal.WindowsIdentity]::GetCurrent().Name
& icacls.exe $privatePath '/inheritance:r' '/grant:r' ($principal + ':(OI)(CI)F') 'SYSTEM:(OI)(CI)F' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not restrict the private signing directory.' }
$random = [byte[]]::new(32)
$generator = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $generator.GetBytes($random) } finally { $generator.Dispose() }
$password = [Convert]::ToBase64String($random)
$previous = [Environment]::GetEnvironmentVariable('AUTHSHIELD_ANDROID_STORE_PASSWORD','Process')
try {
 $env:AUTHSHIELD_ANDROID_STORE_PASSWORD = $password
 & $keytool '-genkeypair' '-noprompt' '-alias' 'authshield-native-sm-staging' '-keyalg' 'RSA' '-keysize' '3072' '-sigalg' 'SHA256withRSA' '-validity' '365' '-dname' 'CN=AuthShield Native SM Staging, OU=Staging, O=Local Test, C=VN' '-storetype' 'PKCS12' '-keystore' $keyFile '-storepass:env' 'AUTHSHIELD_ANDROID_STORE_PASSWORD' '-keypass:env' 'AUTHSHIELD_ANDROID_STORE_PASSWORD'
 if ($LASTEXITCODE -ne 0) { throw 'Staging key creation failed; no existing key was replaced.' }
 $protected = ConvertFrom-SecureString (ConvertTo-SecureString -String $password -AsPlainText -Force)
 [ordered]@{ schema=1; purpose='Native Android isolated signing-mobile staging only'; keyStore=$keyFile; keyAlias='authshield-native-sm-staging'; passwordDpapiCurrentUser=$protected; createdAtUtc=[DateTime]::UtcNow.ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath $settingsFile -Encoding utf8
 Write-Output ('Created private staging key; DPAPI CurrentUser settings: ' + $settingsFile)
 Write-Output 'This self-signed APK certificate is for local staging, not a production release or a qualified personal signature.'
} finally {
 [Environment]::SetEnvironmentVariable('AUTHSHIELD_ANDROID_STORE_PASSWORD',$previous,'Process')
 $password = $null
 [Array]::Clear($random,0,$random.Length)
}
