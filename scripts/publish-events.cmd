@echo off
setlocal
cd /d "%~dp0.."

echo ========================================
echo  ff14navi - Publish CN Patch ^& Events
echo ========================================
echo.

call npm run publish:events %*
set EXIT_CODE=%ERRORLEVEL%

echo.
if %EXIT_CODE% equ 0 (
  echo Done.
) else (
  echo Publish failed with exit code %EXIT_CODE%.
)
pause
exit /b %EXIT_CODE%
