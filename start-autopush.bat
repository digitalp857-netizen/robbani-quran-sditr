@echo off
title Clasp Auto-Push (Tanpa Deployment) - Web Monitoring Al Quran R-1
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%APPDATA%\npm;%PATH%"
cd /d "%~dp0"
echo Memulai Clasp Auto-Push (tanpa deployment)... Tekan Ctrl+C untuk berhenti.
clasp push --watch
pause

