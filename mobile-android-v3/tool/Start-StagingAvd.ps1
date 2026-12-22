param([double]$MinimumFreeCommitGB = 3)
$ErrorActionPreference = 'Stop'
$fixtureName = 'AuthShield_SM_API30_1024'
$toolsRoot = 'D:\AuthShield-Staging-Tools'
$sdkRoot = Join-Path $toolsRoot 'android-sdk'
$avdRoot = Join-Path $toolsRoot 'android-avd-v4'
$adb = Join-Path $sdkRoot 'platform-tools\adb.exe'
$emulator = Join-Path $sdkRoot 'emulator\emulator.exe'
if (!(Test-Path -LiteralPath (Join-Path $avdRoot ($fixtureName + '.avd\config.ini')))) { throw 'Expected private AOSP30 fixture is missing; no user AVD will be selected.' }
$busy = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'java.exe' -and $_.CommandLine -match 'GradleDaemon|GradleWrapperMain|KotlinCompileDaemon|MavenWrapperMain|plexus.classworlds' })
if ($busy.Count) { throw ('Wait for all Maven/Gradle/Kotlin build processes to finish; no process will be stopped. PIDs: ' + (($busy | Select-Object -ExpandProperty ProcessId) -join ',')) }
foreach ($port in @(5580,5581,15037)) {
 if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw ('Private fixture port is occupied: ' + $port + '. No process will be stopped.') }
}
$memory = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
$freeCommit = ([double]$memory.CommitLimit - [double]$memory.CommittedBytes) / 1GB
$operatingSystem = Get-CimInstance Win32_OperatingSystem
if ($freeCommit -lt $MinimumFreeCommitGB) { throw ('Insufficient commit margin for the staging AVD: ' + [Math]::Round($freeCommit,2) + ' GiB. No emulator was started.') }
if ([double]$operatingSystem.FreePhysicalMemory -lt 524288) { throw 'Less than512MiB physical memory is available. No emulator was started.' }
$names = @('ANDROID_HOME','ANDROID_USER_HOME','ANDROID_AVD_HOME','ANDROID_EMULATOR_HOME','ANDROID_ADB_SERVER_PORT','ADB_SERVER_SOCKET','ADB_MDNS_AUTO_CONNECT','ADB_LOCAL_TRANSPORT_MAX_PORT','ADB_TRACE')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
try {
 $env:ANDROID_HOME = $sdkRoot
 $env:ANDROID_USER_HOME = Join-Path $toolsRoot 'android-user-v4'
 $env:ANDROID_AVD_HOME = $avdRoot
 $env:ANDROID_EMULATOR_HOME = Join-Path $toolsRoot 'android-emulator-v4'
 $env:ANDROID_ADB_SERVER_PORT = '15037'
 $env:ADB_SERVER_SOCKET = 'tcp:127.0.0.1:15037'
 $env:ADB_MDNS_AUTO_CONNECT = '0'
 # Disable automatic discovery of other local emulators. Only our newly started emulator self-registers.
 $env:ADB_LOCAL_TRANSPORT_MAX_PORT = '0'
 $env:ADB_TRACE = $null
 New-Item -ItemType Directory -Path $env:ANDROID_EMULATOR_HOME -Force | Out-Null
 $logs = Join-Path $toolsRoot 'logs-v4'
 New-Item -ItemType Directory -Path $logs -Force | Out-Null
 # A nonexistent USB serial prevents this private ADB server from attaching to phones or other USB devices.
 & $adb '-P' '15037' '--one-device' 'AUTHSHIELD_STAGING_NO_USB_DEVICE' 'start-server' *> (Join-Path $logs 'private-adb-start.log')
 if ($LASTEXITCODE -ne 0) { throw 'Private ADB server could not start; emulator was not started.' }
 $stamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss')
 $stdout = Join-Path $logs ('emulator-' + $stamp + '.out.log')
 $stderr = Join-Path $logs ('emulator-' + $stamp + '.err.log')
 $arguments = @('-avd',$fixtureName,'-port','5580','-memory','1024','-cores','2','-gpu','swiftshader','-skin','480x800','-no-window','-no-audio','-no-snapshot','-no-boot-anim','-no-metrics')
 $process = Start-Process -FilePath $emulator -ArgumentList $arguments -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
 $record = [ordered]@{ startedAtUtc=[DateTime]::UtcNow.ToString('o'); fixture=$fixtureName; launcherPid=$process.Id; serial='emulator-5580'; adbPort=15037; consolePort=5580; avdPath=(Join-Path $avdRoot ($fixtureName + '.avd')); stdout=$stdout; stderr=$stderr; freeCommitGiBBeforeStart=[Math]::Round($freeCommit,2); freePhysicalMiBBeforeStart=[Math]::Round([double]$operatingSystem.FreePhysicalMemory/1024,2); bootVerified=$false }
 $record | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $logs 'emulator-start.json') -Encoding utf8
 $record | ConvertTo-Json
} finally {
 foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
}
