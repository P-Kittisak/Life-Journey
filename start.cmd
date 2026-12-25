@echo off
rem Starts LIFE JOURNEY on this computer and opens it in the browser. "start.cmd lan" also lets phones on the same Wi-Fi play.
cd /d "%~dp0"
node tools\start.mjs %*
if errorlevel 1 pause
