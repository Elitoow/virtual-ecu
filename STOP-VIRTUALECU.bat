@echo off
setlocal
py -3 --version >nul 2>&1
if not errorlevel 1 goto use_py
python --version >nul 2>&1
if not errorlevel 1 goto use_python
echo Python 3 was not found. Install Python or add py.exe/python.exe to PATH.
pause
exit /b 9009

:use_py
py -3 "%~dp0server.py" stop
goto finish

:use_python
python "%~dp0server.py" stop

:finish
if errorlevel 1 pause
exit /b %errorlevel%
