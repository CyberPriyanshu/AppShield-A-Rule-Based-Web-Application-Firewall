@echo off
REM Monitor AppShield Services in Real-Time

:LOOP
cls
echo =========================================================================
echo   APPSHIELD WAF - REAL-TIME SERVICE MONITOR
echo =========================================================================
echo.
echo Last Update: %TIME%
echo.

REM Check WAF Proxy
netstat -ano | findstr ":8088" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [RUNNING] WAF Proxy ^(8088^)     - Backend API
) else (
    echo [STOPPED] WAF Proxy ^(8088^)     - Backend API
)

REM Check Vulnerable App
netstat -ano | findstr ":3001" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [RUNNING] Vulnerable App ^(3001^) - Test Application
) else (
    echo [STOPPED] Vulnerable App ^(3001^) - Test Application
)

REM Check Dashboard
netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [RUNNING] Dashboard ^(3000^)     - Web Interface
) else (
    echo [STOPPED] Dashboard ^(3000^)     - Web Interface
)

echo.
echo -------------------------------------------------------------------------

REM Test Rules API
powershell -Command "$ErrorActionPreference='SilentlyContinue'; try { $r = Invoke-RestMethod 'http://localhost:8088/api/rules' -TimeoutSec 2; Write-Host '[OK] Rules API:' $r.Count 'rules loaded' -ForegroundColor Green } catch { Write-Host '[ERROR] Rules API: Not responding' -ForegroundColor Red }" 2>nul

REM Test Health
powershell -Command "$ErrorActionPreference='SilentlyContinue'; try { $h = Invoke-RestMethod 'http://localhost:8088/health' -TimeoutSec 2; Write-Host '[OK] Health Check: Status=' $h.status '| DB=' $h.db -ForegroundColor Green } catch { Write-Host '[ERROR] Health Check: Not responding' -ForegroundColor Red }" 2>nul

echo -------------------------------------------------------------------------
echo.
echo Press Ctrl+C to stop monitoring
echo Refreshing in 5 seconds...
echo.

timeout /t 5 /nobreak >nul
goto LOOP
