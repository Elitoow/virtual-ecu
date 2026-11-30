@echo off
setlocal
set "PAVI_PORT=8765"
set /p "PAVI_PORT=Porta HTTP desejada [8765]: "
if not defined PAVI_PORT set "PAVI_PORT=8765"

py -3 --version >nul 2>&1
if not errorlevel 1 goto use_py
python --version >nul 2>&1
if not errorlevel 1 goto use_python
echo Python 3 was not found. Install Python or add py.exe/python.exe to PATH.
pause
exit /b 9009

:use_py
py -3 "%~dp0server.py" start --port "%PAVI_PORT%"
goto finish

:use_python
python "%~dp0server.py" start --port "%PAVI_PORT%"

:finish
if errorlevel 1 pause
exit /b %errorlevel%
