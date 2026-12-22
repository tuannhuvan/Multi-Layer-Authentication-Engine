@echo off
setlocal
if "%~1"=="" (
  echo Usage: Chay.cmd status ^| db ^| ai ^| be ^| admin ^| fe ^| pma
  exit /b 0
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0Chay.ps1" "%~1"
exit /b %errorlevel%
