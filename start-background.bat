@echo off
REM AppShield WAF - Start Services as Background Processes
REM These services will continue running even after closing this window

echo =========================================================================
echo   APPSHIELD WAF - STARTING SERVICES AS BACKGROUND PROCESSES
echo =========================================================================
echo.

echo [*] Cleaning up any existing services...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo.
echo [*] Starting services in detached mode...
echo     (Services will continue running after closing this window)
echo.

REM Start WAF Proxy as background process (detached from terminal)
echo [1/3] Starting WAF Proxy on Port 8088...
cd /d "d:\capstone project\apps\waf-proxy"
start /B cmd /c "npm run dev > waf-proxy.log 2>&1"
timeout /t 3 /nobreak >nul

REM Start Vulnerable App as background process
echo [2/3] Starting Vulnerable App on Port 3001...
cd /d "d:\capstone project\apps\vuln-app"
start /B cmd /c "npm run dev > vuln-app.log 2>&1"
timeout /t 3 /nobreak >nul

REM Start Dashboard as background process
echo [3/3] Starting Web Dashboard on Port 3000...
cd /d "d:\capstone project\packages\web-dashboard"
start /B cmd /c "npm run dev > dashboard.log 2>&1"
timeout /t 8 /nobreak >nul

echo.
echo =========================================================================
echo   VERIFYING SERVICES...
echo =========================================================================
echo.

REM Wait a bit more for services to fully initialize
timeout /t 5 /nobreak >nul

REM Check if services are running
netstat -ano | findstr ":8088" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] WAF Proxy ^(8088^):     RUNNING
) else (
    echo [WAIT] WAF Proxy ^(8088^):  Starting... ^(check waf-proxy.log^)
)

netstat -ano | findstr ":3001" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Vulnerable App ^(3001^): RUNNING
) else (
    echo [WAIT] Vulnerable App ^(3001^): Starting... ^(check vuln-app.log^)
)

netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Dashboard ^(3000^):     RUNNING
) else (
    echo [WAIT] Dashboard ^(3000^):  Starting... ^(check dashboard.log^)
)

echo.
echo =========================================================================
echo   STARTUP COMPLETE!
echo =========================================================================
echo.
echo IMPORTANT:
echo   * Services are running as BACKGROUND PROCESSES
echo   * You CAN CLOSE this window - services will keep running
echo   * Services will continue until you manually stop them
echo   * To stop services, run: stop-all.bat
echo.
echo   * Logs are saved in each service folder:
echo     - apps\waf-proxy\waf-proxy.log
echo     - apps\vuln-app\vuln-app.log
echo     - packages\web-dashboard\dashboard.log
echo.
echo [*] Opening dashboard in browser...
timeout /t 2 /nobreak >nul
start http://localhost:3000

echo.
echo You can safely close this window now!
echo Services will continue running in the background.
echo.
pause
