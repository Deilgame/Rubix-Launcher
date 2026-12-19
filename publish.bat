@echo off
setlocal
cd /d "%~dp0"
set REPO=https://github.com/Deilgame/Rubix-Launcher.git

echo ================================================
echo   RUBIX Launcher - publish to GitHub
echo ================================================

where git >nul 2>&1
if errorlevel 1 (
  echo Git is not installed. Installing...
  winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements
  echo.
  echo Git installed. CLOSE this window and run publish.bat AGAIN.
  pause
  exit /b 0
)

if not exist package.json (
  echo ERROR: run this file from the project folder, next to package.json
  pause
  exit /b 1
)

for /f "usebackq delims=" %%v in (`powershell -NoProfile -Command "(Get-Content package.json -Raw | ConvertFrom-Json).version"`) do set VER=%%v
echo Version: %VER%
echo.

if not exist .git git init
git config user.name >nul 2>&1 || git config user.name "Deilgame"
git config user.email >nul 2>&1 || git config user.email "Deilgame@users.noreply.github.com"
git branch -M main
git remote remove origin >nul 2>&1
git remote add origin %REPO%

git add -A
git commit -m "v%VER%"

echo.
echo Uploading code (a browser window may ask you to sign in to GitHub)...
git push -u origin main --force
if errorlevel 1 (
  echo.
  echo ERROR: upload failed. Sign in to GitHub in the browser window or check the message above.
  pause
  exit /b 1
)

echo.
echo Creating release tag v%VER% (this starts the automatic build)...
git tag -f v%VER%
git push origin v%VER% --force
if errorlevel 1 (
  echo ERROR: could not push the tag. See the message above.
  pause
  exit /b 1
)

echo.
echo ================================================
echo   DONE. GitHub is building the installer now (3-5 min).
echo   Progress:  https://github.com/Deilgame/Rubix-Launcher/actions
echo   Download:  https://github.com/Deilgame/Rubix-Launcher/releases
echo ================================================
start "" "https://github.com/Deilgame/Rubix-Launcher/actions"
pause
