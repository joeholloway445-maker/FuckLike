@echo off
title FuckLike + SillyTavern — Unified Companion & Story Suite
set PYTHON=C:\sglang\.venv\Scripts\python.exe

echo ============================================================================
echo   FuckLike + SillyTavern — Unified Companion ^& Story Suite (18+ Age-Gated)
echo   FuckLike Studio     : http://127.0.0.1:8080/
echo   SillyTavern Stories : http://127.0.0.1:8000/
echo   Persona Matrix 64x64: http://127.0.0.1:7861/
echo   SD Image Engine     : http://127.0.0.1:7860/
echo   Abliterated Bridge  : http://127.0.0.1:30000/
echo ============================================================================
echo.

echo [1/5] Ensuring Persona Matrix Studio (7861)...
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 7861 -State Listen -ErrorAction SilentlyContinue)) { Start-Process '%PYTHON%' -ArgumentList 'C:\Projects\PersonaMatrix\scripts\catalog_server.py 7861' -WorkingDirectory 'C:\Projects\PersonaMatrix' -WindowStyle Hidden }"

echo [2/5] Ensuring SD Image Engine (7860)...
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 7860 -State Listen -ErrorAction SilentlyContinue)) { Start-Process '%PYTHON%' -ArgumentList 'C:\Projects\PersonaMatrix\scripts\sd_server.py' -WorkingDirectory 'C:\Projects\PersonaMatrix' -WindowStyle Normal }"

echo [3/5] Ensuring Abliterated Dialogue & SillyTavern Sync Bridge (30000)...
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 30000 -State Listen -ErrorAction SilentlyContinue)) { Start-Process '%PYTHON%' -ArgumentList 'C:\Projects\PersonaMatrix\scripts\abliterated_llm_server.py' -WorkingDirectory 'C:\Projects\PersonaMatrix' -WindowStyle Hidden }"

echo [4/5] Ensuring SillyTavern Story Engine (8000)...
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue)) { Start-Process 'cmd.exe' -ArgumentList '/c cd /d C:\Projects\SillyTavern && node server.js' -WindowStyle Minimized }"

echo [5/5] Ensuring FuckLike Studio UI (8080)...
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue)) { Start-Process '%PYTHON%' -ArgumentList '-m http.server -d C:\Users\JOEHO\OneDrive\Documents\GitHub\FuckLike\web 8080' -WindowStyle Hidden }"

timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8080/"
