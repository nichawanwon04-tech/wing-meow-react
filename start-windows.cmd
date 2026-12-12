@echo off
setlocal
cd /d "%~dp0"
call npm.cmd install
if errorlevel 1 (
  echo.
  echo Dependency installation failed. Check your network connection and Node.js installation.
  pause
  exit /b 1
)
call npm.cmd run dev
endlocal
