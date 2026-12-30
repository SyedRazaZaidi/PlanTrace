@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 plantrace.py
) else (
  python plantrace.py
)
if errorlevel 1 (
  echo PlanTrace could not start. Check that Python 3.10 or newer is installed and port 8019 is available.
  pause
)
