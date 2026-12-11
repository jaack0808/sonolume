@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel%==0 (
  set "PY=python"
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    set "PY=py -3"
  ) else (
    echo Python was not found.
    echo Install Python from https://www.python.org/downloads/ and check "Add Python to PATH".
    echo.
    pause
    exit /b 1
  )
)

echo Starting Sonolume local server at http://localhost:8080
echo (Close this window to stop the server)
start "" http://localhost:8080/
%PY% -m http.server 8080
