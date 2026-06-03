@echo off
chcp 65001 >nul
title SchoolMind
echo.
echo   Запуск SchoolMind...
echo   (окно можно свернуть; чтобы остановить — закройте его)
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0.claude\serve.ps1" -Port 8123
pause
