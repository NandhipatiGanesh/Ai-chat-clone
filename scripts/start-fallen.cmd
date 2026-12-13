@echo off
rem Double-click to start Fallen (Ollama + the app) and open it in the browser.
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0start-fallen.ps1" %*
