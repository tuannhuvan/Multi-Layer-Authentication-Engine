@echo off
setlocal EnableExtensions DisableDelayedExpansion
title AuthShield - Tat dich vu staging
pushd "%~dp0" || (echo Khong mo duoc thu muc staging. & pause & exit /b 1)
echo Chi tat cac dich vu da mo bang Chay-Tat-Ca.bat.
python.exe -I -u ".\tools\signing-mobile\owned_console.py" stop
set "rc=%errorlevel%"
popd
if not "%rc%"=="0" (
  echo Khong ep tat. Kiem tra cac cua so con lai.
  pause
) else (
  timeout /t 3 /nobreak >nul 2>nul
)
exit /b %rc%
