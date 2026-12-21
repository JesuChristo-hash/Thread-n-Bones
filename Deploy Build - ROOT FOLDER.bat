@echo off
setlocal
:: Double-click launcher for deploy.sh. All the deploy steps and safety checks live there;
:: do not add git push commands here.
cd /d "%~dp0"

if not exist deploy.sh (
    echo [!] deploy.sh is not in this folder. Nothing was deployed.
    pause
    exit /b 1
)

:: Find Git Bash next to git itself, so Windows' own WSL bash is never picked up.
set "GITBASH="
for /f "delims=" %%G in ('where git 2^>nul') do (
    if not defined GITBASH if exist "%%~dpG..\bin\bash.exe" set "GITBASH=%%~dpG..\bin\bash.exe"
    if not defined GITBASH if exist "%%~dpG..\..\bin\bash.exe" set "GITBASH=%%~dpG..\..\bin\bash.exe"
)
if not defined GITBASH (
    echo [!] Git Bash was not found. Nothing was deployed.
    pause
    exit /b 1
)

set "BRANCH="
for /f "delims=" %%B in ('git branch --show-current 2^>nul') do set "BRANCH=%%B"
if not "%BRANCH%"=="main" (
    echo [!] You are on branch "%BRANCH%", not main. Nothing was deployed.
    pause
    exit /b 1
)

echo This builds the game, puts it live on www.myfriendsaretulpas.com,
echo and commits and pushes everything in this folder to main:
echo.
git status --short
echo.
set "ANSWER="
set /p "ANSWER=Deploy now? Type Y and press Enter: "
if /i not "%ANSWER%"=="Y" (
    echo Cancelled. Nothing was deployed.
    pause
    exit /b 0
)

"%GITBASH%" ./deploy.sh
set "RESULT=%ERRORLEVEL%"
echo.
if not "%RESULT%"=="0" echo [!] Deploy stopped with an error. Read the message above.
pause
exit /b %RESULT%
