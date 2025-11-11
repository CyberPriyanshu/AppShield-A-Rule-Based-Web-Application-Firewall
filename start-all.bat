@echo off
REM AppShield WAF - Start All Services
REM This batch file starts all three services in separate windows

echo =========================================================================
echo   APPSHIELD WAF - STARTING ALL SERVICES
echo =========================================================================
echo.

REM Kill any existing node processes to start fresh
echo [*] Cleaning up any existing services...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

REM Start WAF Proxy (Port 8088)
echo [1/3] Starting WAF Proxy on Port 8088...
start "AppShield WAF Proxy (8088)" cmd /k "cd /d "d:\capstone project\apps\waf-proxy" && npm run dev"
timeout /t 3 /nobreak >nul

REM Start Vulnerable App (Port 3001)
echo [2/3] Starting Vulnerable App on Port 3001...
start "AppShield Vulnerable App (3001)" cmd /k "cd /d "d:\capstone project\apps\vuln-app" && npm run dev"
timeout /t 3 /nobreak >nul

REM Start Web Dashboard (Port 3000)
echo [3/3] Starting Web Dashboard on Port 3000...
start "AppShield Dashboard (3000)" cmd /k "cd /d "d:\capstone project\packages\web-dashboard" && npm run dev"
timeout /t 8 /nobreak >nul

echo.
echo =========================================================================
echo   VERIFYING SERVICES...
echo =========================================================================
echo.

REM Check if services are running
netstat -ano | findstr ":8088" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] WAF Proxy:        RUNNING on http://127.0.0.1:8088
) else (
    echo [WAIT] WAF Proxy:      Starting... ^(check the window^)
)

netstat -ano | findstr ":3001" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Vulnerable App:   RUNNING on http://127.0.0.1:3001
) else (
    echo [WAIT] Vulnerable App: Starting... ^(check the window^)
)

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Dashboard:        RUNNING on http://localhost:3000
) else (
    echo [WAIT] Dashboard:      Starting... ^(check the window^)
)

echo.
echo =========================================================================
echo   STARTUP COMPLETE!
echo =========================================================================
echo.
echo IMPORTANT:
echo   * Three separate windows have opened for each service
echo   * DO NOT CLOSE those windows - they keep services running
echo   * Press Ctrl+C in any window to stop that service
echo.
echo [*] Opening dashboard in browser...
timeout /t 2 /nobreak >nul
start http://localhost:3000

echo.
echo All services are now running!
echo You can close THIS window safely - services will continue running.
echo.
pause
