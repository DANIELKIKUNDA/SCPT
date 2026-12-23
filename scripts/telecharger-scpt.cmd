@echo off
setlocal
title Installation de SCPT
set "U=https://github.com/DANIELKIKUNDA/SCPT/releases/download/v2.0.0-alpha.24/SCPT-V2-Preview-Setup-2.0.0-alpha.24.exe"
set "H=976d1f1cd0a28171d5b2d44c473dcd125f163c826c713132c67cb6635b571475"
set "T=591430619"
set "F=%USERPROFILE%\Downloads\SCPT-Setup-alpha24.exe"
echo.
echo   Telechargement de SCPT, 591 Mo.
echo   Si la connexion coupe, il continue tout seul.
echo   Laissez cette fenetre ouverte.
echo.
:suite
set "S=0"
if exist "%F%" for %%A in ("%F%") do set "S=%%~zA"
if %S% GEQ %T% goto controle
curl.exe -fL -C - --connect-timeout 30 --speed-time 30 --speed-limit 1000 -o "%F%" "%U%"
if exist "%F%" for %%A in ("%F%") do set "S=%%~zA"
if %S% GEQ %T% goto controle
echo.
echo   Connexion coupee. Je reprends dans quelques secondes...
ping -n 6 127.0.0.1 >nul
goto suite
:controle
echo.
echo   Verification du fichier...
certutil -hashfile "%F%" SHA256 | findstr /i /c:"%H%" >nul
if errorlevel 1 goto abime
echo   Fichier complet. L'installation s'ouvre.
if defined SCPT_ESSAI exit /b 0
start "" "%F%"
exit /b 0
:abime
del "%F%"
echo   Le fichier est abime. Il a ete supprime.
echo   Relancez ce programme pour recommencer.
if defined SCPT_ESSAI exit /b 1
pause
exit /b 1
