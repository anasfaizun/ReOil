@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel%==0 (
  set "NODE_BIN=node"
) else if exist "C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe" (
  set "NODE_BIN=C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe"
) else (
  echo Node.js tidak ditemukan. Silakan pasang Node.js v18+ terlebih dahulu.
  pause
  exit /b 1
)

echo Menjalankan ReOil di http://localhost:3000 ...
"%NODE_BIN%" server.js
pause
