[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][int]$ExpectedPid,
 [Parameter(Mandatory=$true)][int]$ExpectedLauncherPid,
 [Parameter(Mandatory=$true)][ValidatePattern('^[a-f0-9]{64}$')][string]$ExpectedArtifactHash
)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'StagingDatabase.Common.ps1')
$settings=Get-StagingDatabaseSettings
Assert-StagingServer $settings
$sessions=@(Invoke-StagingSql $settings 'SELECT COUNT(*) FROM authshield_staging.SPRING_SESSION WHERE PRINCIPAL_NAME IS NOT NULL;')
if([int]$sessions[0]-ne0){throw 'Authenticated staging sessions exist. Preserve the process; no signal was sent.'}
$process=Get-CimInstance Win32_Process -Filter ('ProcessId='+$ExpectedPid)
$launcher=Get-CimInstance Win32_Process -Filter ('ProcessId='+$ExpectedLauncherPid)
$jar=Join-Path (Join-Path (Split-Path -Parent $settings.dataDirectory) ('releases\'+$ExpectedArtifactHash)) 'authshield-secure-1.0.0.jar'
if(-not $process-or$process.Name-ne'java.exe'-or$process.ParentProcessId-ne$ExpectedLauncherPid-or-not $process.CommandLine.Contains($jar)-or-not $launcher.CommandLine.Contains('Run-LmsStaging.ps1')){throw 'Not the explicitly owned signing/mobile test fixture; no signal was sent.'}
$listener=@(Get-NetTCPConnection -State Listen -LocalPort 18096 -ErrorAction SilentlyContinue)
if($listener.Count-ne1-or$listener[0].OwningProcess-ne$ExpectedPid){throw 'Listener ownership mismatch; no signal was sent.'}
if((Get-FileHash -LiteralPath $jar -Algorithm SHA256).Hash.ToLowerInvariant()-cne$ExpectedArtifactHash){throw 'Immutable artifact identity changed; no signal was sent.'}
$previousJava=$env:OWNED_SM_JAVA_PID;$previousLauncher=$env:OWNED_SM_LAUNCHER_PID
try {
 $env:OWNED_SM_JAVA_PID=[string]$ExpectedPid;$env:OWNED_SM_LAUNCHER_PID=[string]$ExpectedLauncherPid
 @'
import ctypes,os,time
kernel=ctypes.WinDLL('kernel32',use_last_error=True)
java=int(os.environ['OWNED_SM_JAVA_PID']);launcher=int(os.environ['OWNED_SM_LAUNCHER_PID'])
kernel.FreeConsole()
if not kernel.AttachConsole(java):raise SystemExit('No owned console available; fixture preserved')
try:
 values=(ctypes.c_uint32*64)();count=kernel.GetConsoleProcessList(values,64)
 if count>64 or set(values[:count])!={os.getpid(),java,launcher}:raise SystemExit('Console contains another process; no signal sent')
 kernel.SetConsoleCtrlHandler(None,True)
 if not kernel.GenerateConsoleCtrlEvent(0,0):raise SystemExit('Graceful console signal failed; no forced fallback')
 time.sleep(0.5)
finally:kernel.FreeConsole()
print('Sent graceful Ctrl+C only to the verified private signing/mobile fixture and its owned launcher.')
'@ | python -
 if($LASTEXITCODE-ne0){throw 'Graceful fixture signal refused or failed. Never force-kill as fallback.'}
 for($attempt=0;$attempt-lt30;$attempt++){
  if(-not(Get-Process -Id $ExpectedPid -ErrorAction SilentlyContinue)){Write-Output 'Owned fixture exited; original services were not signalled.';return}
  Start-Sleep -Seconds 1
 }
 throw 'Fixture has not exited; preserve it for investigation. No forced termination was attempted.'
} finally {$env:OWNED_SM_JAVA_PID=$previousJava;$env:OWNED_SM_LAUNCHER_PID=$previousLauncher}
