@echo off
title Perla Dangerous
chcp 65001 >nul
cd /d "%~dp0"

echo Uruchamianie gry Perla Dangerous...
echo.

:: 1. Prefer built-in Windows PowerShell server (ZERO installations required!)
where powershell >nul 2>&1
if %errorlevel%==0 (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\win_server.ps1"
    if %errorlevel%==0 exit /b 0
)

:: 2. Fallback: Python (if PowerShell was disabled by system policy)
where py >nul 2>&1
if %errorlevel%==0 (
    start "" "http://127.0.0.1:8765/"
    py -m http.server 8765 --bind 127.0.0.1
    exit /b 0
)

where python >nul 2>&1
if %errorlevel%==0 (
    start "" "http://127.0.0.1:8765/"
    python -m http.server 8765 --bind 127.0.0.1
    exit /b 0
)

echo.
echo Nie udalo sie uruchomic lokalnego serwera.
echo Sprobuj uruchomic gre przez przegladarke na GitHub Pages lub sprawdz PowerShell.
pause
