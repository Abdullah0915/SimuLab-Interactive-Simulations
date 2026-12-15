@echo off
cd /d "%~dp0"
echo Starting SimuLab on http://localhost:5173  (close this window to stop)
start "" http://localhost:5173
where node >nul 2>nul && (node scripts\serve.mjs 5173) || (python -m http.server 5173)
pause
