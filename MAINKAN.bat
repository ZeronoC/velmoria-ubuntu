@echo off
rem Menyalakan server di latar belakang lalu membuka game di browser. Pengaturan lain ada di velmoria.bat
call "%~dp0velmoria.bat" buka
if errorlevel 1 (pause & exit /b 1)
timeout /t 6 >nul
