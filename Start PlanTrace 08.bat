@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 start08.py
) else (
  python start08.py
)
if errorlevel 1 (
  echo PlanTrace could not start. Check that Python 3.10 or newer is installed and port 8014 is available.
  pause
)
