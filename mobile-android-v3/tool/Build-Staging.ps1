param(
 [string]$PrivateRoot = 'D:\AuthShield-Staging-Tools\native-signing-v4',
 [string]$JavaHome = 'C:\Program Files\Microsoft\jdk-21.0.12.8-hotspot',
 [string]$SdkRoot = 'D:\AuthShield-Staging-Tools\android-sdk',
 [switch]$InstrumentationOnly,
 [switch]$LintOnly
)
$ErrorActionPreference = 'Stop'
if ($InstrumentationOnly -and $LintOnly) { throw 'Select only one verification mode.' }
$projectPath = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$settings = Get-Content -LiteralPath (Join-Path $PrivateRoot 'signing-settings.json') -Raw | ConvertFrom-Json
if ($settings.keyAlias -ne 'authshield-native-sm-staging') { throw 'Unexpected staging signing key alias.' }
$keyPath = [IO.Path]::GetFullPath($settings.keyStore)
if (!$keyPath.StartsWith([IO.Path]::GetFullPath($PrivateRoot).TrimEnd('\') + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Signing key must remain in the explicitly selected private directory.' }
if (!(Test-Path -LiteralPath $keyPath -PathType Leaf)) { throw 'Private staging key is missing.' }
if (!(Test-Path -LiteralPath (Join-Path $SdkRoot 'platforms\android-35\android.jar') -PathType Leaf)) { throw 'Install the authorized SDK API35 package first.' }
$wrapper = Join-Path $projectPath 'gradle\wrapper\gradle-wrapper.jar'
if ((Get-FileHash -LiteralPath $wrapper -Algorithm SHA256).Hash -ne '2DB75C40782F5E8BA1FC278A5574BAB070ADCCB2D21CA5A6E5ED840888448046') { throw 'Gradle Wrapper checksum differs from the verified official Gradle8.11.1 wrapper.' }
$names = @('JAVA_HOME','ANDROID_HOME','ANDROID_USER_HOME','GRADLE_USER_HOME','AUTHSHIELD_ANDROID_KEYSTORE','AUTHSHIELD_ANDROID_STORE_PASSWORD')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
try {
 $env:JAVA_HOME = $JavaHome
 $env:ANDROID_HOME = $SdkRoot
 $env:ANDROID_USER_HOME = 'D:\AuthShield-Staging-Tools\android-user-v4'
 $env:GRADLE_USER_HOME = 'D:\AuthShield-Staging-Tools\gradle-cache-v4'
 $env:AUTHSHIELD_ANDROID_KEYSTORE = $keyPath
 $secret = ConvertTo-SecureString $settings.passwordDpapiCurrentUser
 $env:AUTHSHIELD_ANDROID_STORE_PASSWORD = [Net.NetworkCredential]::new('', $secret).Password
 [string[]]$tasks = if ($InstrumentationOnly) { @('assembleDebugAndroidTest') } elseif ($LintOnly) { @('lintDebug','lintRelease') } else { @('testDebugUnitTest','lintDebug','lintRelease','assembleDebug','assembleRelease','assembleDebugAndroidTest') }
 & (Join-Path $projectPath 'gradlew.bat') '-p' $projectPath '--no-daemon' '--max-workers' '1' '-Dorg.gradle.jvmargs=-Xmx384m -Dfile.encoding=UTF-8' '-PapiBaseUrl=http://10.0.2.2:18096' @tasks '--write-locks'
 if ($LASTEXITCODE -ne 0) { throw ('Native staging verification failed with exit code ' + $LASTEXITCODE + '. See the actual Gradle output.') }
} finally {
 foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
 $secret = $null
}
