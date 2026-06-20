@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel%==0 (
    set PYCMD=python
) else (
    where py >nul 2>nul
    if %errorlevel%==0 (
        set PYCMD=py
    ) else (
        echo Python was not found on PATH. Install Python or activate a conda environment first.
        pause
        exit /b 1
    )
)

echo Regenerating index.html ...
%PYCMD% generate_index.py

echo Starting local server on http://localhost:8000 ...
start "Quiz server (close this window to stop)" cmd /k %PYCMD% -m http.server 8000

timeout /t 2 /nobreak >nul

start http://localhost:8000/index.html

endlocal
