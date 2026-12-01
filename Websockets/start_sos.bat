@echo off
setlocal
set "scriptDir=%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%scriptDir%start_sos.ps1"
if errorlevel 1 (
    echo Failed to start the overlay WebSocket relay.
    pause
    exit /b 1
)
