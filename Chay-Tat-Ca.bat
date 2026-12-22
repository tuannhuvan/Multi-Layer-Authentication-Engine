@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || (echo Khong mo duoc thu muc staging. & pause & exit /b 1)
if "%~1"=="db" goto service
if "%~1"=="ai" goto service
if "%~1"=="be" goto service
if "%~1"=="admin" goto service
if "%~1"=="fe" goto service

title AuthShield - Khoi dong staging
if not exist "Chay.cmd" goto missing
if not exist "Chay.ps1" goto missing
rem Keep one coordinator per login. Each service has a separate console and checks its port again.
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy RemoteSigned -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$lock=[Threading.Mutex]::new($false,'Local\AuthShieldSigningMobileStartAll');" ^
  "try { $own=$lock.WaitOne(0) } catch [Threading.AbandonedMutexException] { $own=$true };" ^
  "if(-not $own){ Write-Host 'Da co cua so dang khoi dong. Bo qua.'; $lock.Dispose(); exit 0 };" ^
  "$ports=@{db=13326;ai=11434;be=18096;admin=18099;fe=18097}; $started=@{}; $failed=$false;" ^
  "function Test-Listening([int]$port) { return $port -in [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port };" ^
  "function Start-Component([string]$name) {" ^
  "  $port=$ports[$name];" ^
  "  if(Test-Listening $port){ Write-Host ('[BO QUA] '+$name+' - cong '+$port+' dang duoc su dung.'); return };" ^
  "  if(Test-Path -LiteralPath '.\tools\signing-mobile\owned_console.py'){" ^
  "    $python=(Get-Command python.exe -CommandType Application | Select-Object -First 1).Source;" ^
  "    $started[$name]=Start-Process -FilePath $python -WorkingDirectory $PWD.Path -ArgumentList '-I','-u','.\tools\signing-mobile\owned_console.py','run',$name -WindowStyle Normal -PassThru;" ^
  "  } else {" ^
  "  $started[$name]=Start-Process -FilePath $env:ComSpec -WorkingDirectory $PWD.Path -ArgumentList '/d','/c','.\Chay-Tat-Ca.bat',$name -WindowStyle Normal -PassThru;" ^
  "  };" ^
  "  Write-Host ('[MO] '+$name+' - cong '+$port);" ^
  "};" ^
  "function Wait-Component([string]$name,[int]$seconds) {" ^
  "  $port=$ports[$name]; $until=[DateTime]::UtcNow.AddSeconds($seconds);" ^
  "  do {" ^
  "    if(Test-Listening $port) {" ^
  "      try {" ^
  "        if($name -eq 'db'){ Assert-StagingServer (Get-StagingDatabaseSettings) }" ^
  "        elseif($name -eq 'be'){" ^
  "          $h=Invoke-RestMethod -Uri ('http://127.0.0.1:'+$port+'/api/v2/health') -TimeoutSec 3 -MaximumRedirection 0;" ^
  "          if($h.status -ne 'UP' -or $h.mode -ne 'secure-staging'){ throw 'BE chua san sang' }" ^
  "        };" ^
  "        return $true" ^
  "      } catch { if(-not $started.ContainsKey($name)){break} }" ^
  "    };" ^
  "    if($started.ContainsKey($name) -and $started[$name].HasExited){break};" ^
  "    Start-Sleep -Milliseconds 500" ^
  "  } while([DateTime]::UtcNow -lt $until);" ^
  "  Write-Host ('[LOI] Kiem tra '+$name+' tren cong '+$port+'. Giu nguyen tien trinh hien co.') -ForegroundColor Red;" ^
  "  return $false" ^
  "};" ^
  "try {" ^
  "  . '.\tools\signing-mobile\StagingDatabase.Common.ps1';" ^
  "  Start-Component db; Start-Component ai;" ^
  "  if(Wait-Component db 60){ Start-Component be } else { $failed=$true };" ^
  "  if(($started.ContainsKey('be') -or (Test-Listening $ports.be)) -and (Wait-Component be 120)) {" ^
  "    Start-Component admin; Start-Component fe" ^
  "  } else { Write-Host '[LOI] BE chua san sang. Khong mo them giao dien.'; $failed=$true };" ^
  "  foreach($name in 'ai','admin','fe'){ if($started.ContainsKey($name) -and -not (Wait-Component $name 45)){ $failed=$true } };" ^
  "  if(-not $failed){ Write-Host 'Admin http://127.0.0.1:18099/admin/login'; Write-Host 'FE    http://127.0.0.1:18097/login' }" ^
  "} catch { Write-Host $_.Exception.Message -ForegroundColor Red; $failed=$true }" ^
  "finally { $lock.ReleaseMutex(); $lock.Dispose() };" ^
  "if($failed){exit 1}; Start-Sleep -Seconds 3; exit 0"
set "rc=%errorlevel%"
popd
if not "%rc%"=="0" pause
exit /b %rc%

:service
title AuthShield - %~1
call ".\Chay.cmd" "%~1"
set "rc=%errorlevel%"
popd
if not "%rc%"=="0" pause
exit /b %rc%

:missing
echo Khong tim thay Chay.cmd hoac Chay.ps1. Giu file BAT trong thu muc staging.
popd
pause
exit /b 1
