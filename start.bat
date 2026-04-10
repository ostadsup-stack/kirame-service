@echo off
REM Script de démarrage pour Kirame Service (Windows)
REM Usage: double-cliquez sur start.bat

title Kirame Service - Serveur

echo ========================================
echo   Kirame Service - Demarrage
echo ========================================
echo.

REM Aller au répertoire du script
cd /d "%~dp0"

REM Vérifier si Node.js est installé
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] Node.js n'est pas installe !
    echo Installez Node.js depuis https://nodejs.org
    pause
    exit /b 1
)

REM Vérifier si npm est installé
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERREUR] npm n'est pas installe !
    pause
    exit /b 1
)

REM Vérifier si .env existe
if not exist ".env" (
    echo [ATTENTION] Fichier .env non trouve
)

REM Vérifier si node_modules existe
if not exist "node_modules" (
    echo Installation des dependances...
    call npm install
)

REM Arrêter le processus existant sur le port 3000 si nécessaire
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    echo Arret du processus existant sur le port 3000...
    taskkill /F /PID %%a >nul 2>&1
)

REM Démarrer le serveur
echo Demarrage du serveur...
echo.
call npm start

pause
