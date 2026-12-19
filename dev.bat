@echo off
REM B2N Development Server Launcher
REM Detta skript startar utvecklingsservern från rätt katalog

echo.
echo Starting B2N ShopNow development server...
echo.

cd /d "%~dp0shopnow"

if not exist "package.json" (
    echo Error: package.json not found in shopnow directory!
    echo Please ensure the project structure is correct.
    pause
    exit /b 1
)

echo Directory: %CD%
echo Server will start on: http://localhost:3000
echo.

npm run dev
