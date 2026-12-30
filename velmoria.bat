@echo off
setlocal
title Akademi Sihir Velmoria
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Pasang versi 24 atau lebih baru dari https://nodejs.org lalu coba lagi.
  if "%~1"=="" pause
  exit /b 1
)
if "%~1"=="" goto menu
node "%~dp0game\tools\layanan.mjs" %1 %2
exit /b %errorlevel%

:menu
cls
echo.
echo   AKADEMI SIHIR VELMORIA
echo   ----------------------
node "%~dp0game\tools\layanan.mjs" status
echo.
echo   1. Nyalakan di latar belakang
echo   2. Hentikan
echo   3. Buka game di browser
echo   4. Pasang nyala otomatis saat komputer hidup
echo   5. Copot nyala otomatis
echo   6. Lihat catatan server
echo   7. Build ulang
echo   8. Lihat laporan pemain
echo   0. Keluar
echo.
set "p="
set /p "p=Pilih angka lalu Enter: "
if "%p%"=="0" exit /b 0
if "%p%"=="" exit /b 0
set "k="
if "%p%"=="1" set "k=start"
if "%p%"=="2" set "k=stop"
if "%p%"=="3" set "k=buka"
if "%p%"=="4" set "k=pasang"
if "%p%"=="5" set "k=copot"
if "%p%"=="6" set "k=log"
if "%p%"=="7" set "k=build"
if "%p%"=="8" set "k=laporan"
echo.
if not defined k (echo Pilihan tidak dikenal.) else node "%~dp0game\tools\layanan.mjs" %k%
echo.
pause
goto menu
