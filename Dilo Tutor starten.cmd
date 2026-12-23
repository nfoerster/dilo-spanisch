@echo off
setlocal
set "DILO_PYW=%USERPROFILE%\.unsloth\studio\unsloth_studio\Scripts\pythonw.exe"
if not exist "%DILO_PYW%" (
  echo Dilo findet Unsloth Studio auf diesem PC nicht.
  echo Pruefe die Installation oder oeffne den Offlinekurs mit Dilo.html.
  pause
  exit /b 1
)
if not exist "%~dp0tutor\fenster.py" (
  echo Bitte lasse den Ordner tutor direkt neben dieser Startdatei.
  pause
  exit /b 1
)
start "" "%DILO_PYW%" -B -X utf8 "%~dp0tutor\fenster.py"
endlocal
