@echo off
setlocal
if /i "%~1"=="--offline" goto offline
if not exist "%LOCALAPPDATA%\Dilo\zugang.dat" goto offline
set "DILO_PYW=%USERPROFILE%\.unsloth\studio\unsloth_studio\Scripts\pythonw.exe"
if not exist "%DILO_PYW%" goto web
if not exist "%~dp0tutor\fenster.py" goto web
start "" "%DILO_PYW%" -B -X utf8 "%~dp0tutor\fenster.py" --lernen
exit /b
:web
if not exist "%~dp0Dilo online.url" goto offline
start "" "%~dp0Dilo online.url"
exit /b
:offline
if exist "%~dp0Dilo.html" goto open
echo Dilo erstellt den Offlinekurs. Das dauert einen Moment.
node "%~dp0tools\pack.cjs"
if errorlevel 1 goto failed
if not exist "%~dp0Dilo.html" goto failed
:open
start "" "%~dp0Dilo.html"
exit /b
:failed
echo Der Kurs konnte nicht erstellt werden.
echo Bitte Node.js ab 22.13 installieren und den vollstaendigen Ordner entpacken.
echo Weitere Hinweise stehen in der README.md.
pause
exit /b 1
