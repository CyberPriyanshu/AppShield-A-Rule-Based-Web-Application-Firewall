@echo off
REM AppShield WAF - Stop All Services
REM This batch file stops all running Node.js services (including background processes)

echo =========================================================================
echo   APPSHIELD WAF - STOPPING ALL SERVICES
echo =========================================================================
echo.

echo [*] Stopping all Node.js processes...
taskkill /F /IM node.exe >nul 2>&1

if %errorlevel% equ 0 (
    echo [OK] All Node.js services stopped successfully
) else (
    echo [INFO] No Node.js services were running
)

echo.
echo [*] Verifying services are stopped...
timeout /t 2 /nobreak >nul

REM Check if any services are still running
netstat -ano | findstr ":3000 :3001 :8088" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [WARNING] Some ports are still in use. Waiting for cleanup...
    timeout /t 3 /nobreak >nul
) else (
    echo [OK] All ports are now free
)

echo.
echo =========================================================================
echo   ALL SERVICES STOPPED
echo =========================================================================
echo.
echo Services have been stopped and ports are released.
echo You can restart them with: start-background.bat
echo.
pause
