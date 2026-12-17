@echo off
setlocal
cd /d "%~dp0"
where.exe npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 with npm.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd test
if errorlevel 1 goto failed
call npm.cmd run release
if errorlevel 1 goto failed
echo Files are ready in the release folder.
pause
if errorlevel 1 goto failed
exit /b 0
:failed
echo Please check the error above.
pause
exit /b 1
