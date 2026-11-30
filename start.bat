@echo off
rem Double-click launcher for Windows: runs start.ps1 with the execution policy
rem bypassed for this run only. The window stays open if something goes wrong.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if errorlevel 1 pause
