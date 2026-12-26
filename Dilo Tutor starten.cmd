@echo off
setlocal
if not exist "%LOCALAPPDATA%\Dilo\zugang.dat" (
  echo Fuer den Livechat muss zuerst die eigene Web-App eingerichtet sein.
  echo Siehe tools\ENTWICKLUNG.md. Zum Offline-Lernen "Dilo starten.cmd" verwenden.
  pause
  exit /b 1
)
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
