@echo off
REM Quick verification script for AppShield WAF services

echo =========================================================================
echo   APPSHIELD WAF - SERVICE VERIFICATION
echo =========================================================================
echo.

echo [1/5] Checking if services are running...
echo.

REM Check WAF Proxy (8088)
netstat -ano | findstr ":8088" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] WAF Proxy ^(8088^):     RUNNING
) else (
    echo [FAIL] WAF Proxy ^(8088^):  NOT RUNNING
    set SERVICES_DOWN=1
)

REM Check Vulnerable App (3001)
netstat -ano | findstr ":3001" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Vulnerable App ^(3001^): RUNNING
) else (
    echo [FAIL] Vulnerable App ^(3001^): NOT RUNNING
    set SERVICES_DOWN=1
)

REM Check Dashboard (3000)
netstat -ano | findstr ":3000" | findstr "LISTENING" >nul
if %errorlevel% equ 0 (
    echo [OK] Dashboard ^(3000^):     RUNNING
) else (
    echo [FAIL] Dashboard ^(3000^):  NOT RUNNING
    set SERVICES_DOWN=1
)

echo.
echo [2/5] Testing WAF Health endpoint...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8088/health' -TimeoutSec 3; if($r.StatusCode -eq 200) { Write-Host '[OK] Health endpoint responding' -ForegroundColor Green } } catch { Write-Host '[FAIL] Health endpoint not responding' -ForegroundColor Red }"

echo.
echo [3/5] Testing Rules API endpoint...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8088/api/rules' -TimeoutSec 3; if($r.StatusCode -eq 200) { Write-Host '[OK] Rules API responding' -ForegroundColor Green } } catch { Write-Host '[FAIL] Rules API not responding' -ForegroundColor Red }"

echo.
echo [4/5] Testing Events API endpoint...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8088/api/events' -TimeoutSec 3; if($r.StatusCode -eq 200) { Write-Host '[OK] Events API responding' -ForegroundColor Green } } catch { Write-Host '[FAIL] Events API not responding' -ForegroundColor Red }"

echo.
echo [5/5] Testing Stats API endpoint...
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8088/api/stats' -TimeoutSec 3; if($r.StatusCode -eq 200) { Write-Host '[OK] Stats API responding' -ForegroundColor Green } } catch { Write-Host '[FAIL] Stats API not responding' -ForegroundColor Red }"

echo.
echo =========================================================================
echo   VERIFICATION COMPLETE
echo =========================================================================
echo.

if defined SERVICES_DOWN (
    echo [WARNING] Some services are not running!
    echo.
    echo To start all services, run:
    echo   start-all.bat
    echo.
) else (
    echo [SUCCESS] All services are running correctly!
    echo.
    echo You can access:
    echo   - Dashboard: http://localhost:3000
    echo   - Rules Page: http://localhost:3000/rules
    echo   - WAF API: http://localhost:8088
    echo.
)

pause
