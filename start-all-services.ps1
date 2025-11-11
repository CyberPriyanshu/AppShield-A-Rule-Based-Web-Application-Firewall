# AppShield WAF - Persistent Service Startup Script
# This script starts all three services using batch files that keep them running indefinitely

Write-Host "=======================================================================" -ForegroundColor Green
Write-Host "  APPSHIELD WAF - STARTING ALL SERVICES" -ForegroundColor Green
Write-Host "=======================================================================" -ForegroundColor Green
Write-Host ""

# Kill any existing node processes to start fresh
Write-Host "[*] Cleaning up any existing services..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Start WAF Proxy using batch file
Write-Host "[1/3] Starting WAF Proxy (Port 8088)..." -ForegroundColor Cyan
Start-Process cmd.exe -ArgumentList "/c", "start-waf.bat" -WorkingDirectory "d:\capstone project"
Start-Sleep -Seconds 4

# Start Vulnerable App using batch file
Write-Host "[2/3] Starting Vulnerable App (Port 3001)..." -ForegroundColor Cyan
Start-Process cmd.exe -ArgumentList "/c", "start-vuln.bat" -WorkingDirectory "d:\capstone project"
Start-Sleep -Seconds 4

# Start Dashboard using batch file
Write-Host "[3/3] Starting Dashboard (Port 3000)..." -ForegroundColor Cyan
Start-Process cmd.exe -ArgumentList "/c", "start-dashboard.bat" -WorkingDirectory "d:\capstone project"

# Wait for all services to start
Write-Host ""
Write-Host "[*] Waiting for all services to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

# Verify all services are running
Write-Host ""
Write-Host "=======================================================================" -ForegroundColor Green
Write-Host "  VERIFYING SERVICES STATUS" -ForegroundColor Green
Write-Host "=======================================================================" -ForegroundColor Green
Write-Host ""

$wafRunning = netstat -ano | findstr ":8088" | findstr "LISTENING"
$vulnRunning = netstat -ano | findstr ":3001" | findstr "LISTENING"
$dashRunning = netstat -ano | findstr ":3000" | findstr "LISTENING"

if ($wafRunning) {
    Write-Host "[OK] WAF Proxy:        RUNNING on http://127.0.0.1:8088" -ForegroundColor Green
} else {
    Write-Host "[FAIL] WAF Proxy:      NOT RUNNING (check the PowerShell window)" -ForegroundColor Red
}

if ($vulnRunning) {
    Write-Host "[OK] Vulnerable App:   RUNNING on http://127.0.0.1:3001" -ForegroundColor Green
} else {
    Write-Host "[FAIL] Vulnerable App: NOT RUNNING (check the PowerShell window)" -ForegroundColor Red
}

if ($dashRunning) {
    Write-Host "[OK] Dashboard:        RUNNING on http://localhost:3000" -ForegroundColor Green
} else {
    Write-Host "[FAIL] Dashboard:      NOT RUNNING (check the PowerShell window)" -ForegroundColor Red
}

Write-Host ""
Write-Host "=======================================================================" -ForegroundColor Green
Write-Host "  STARTUP COMPLETE!" -ForegroundColor Green
Write-Host "=======================================================================" -ForegroundColor Green
Write-Host ""

Write-Host "IMPORTANT:" -ForegroundColor Yellow
Write-Host "  * Three PowerShell windows have opened (WAF, App, Dashboard)" -ForegroundColor White
Write-Host "  * DO NOT CLOSE these windows - they keep services running" -ForegroundColor White
Write-Host "  * Press Ctrl+C in any window to stop that service" -ForegroundColor White
Write-Host "  * Services will run INDEFINITELY until you stop them" -ForegroundColor White
Write-Host ""

Write-Host "[*] Opening dashboard in your browser..." -ForegroundColor Cyan
Start-Sleep -Seconds 2
Start-Process "http://localhost:3000"

Write-Host ""
Write-Host "All services are now running persistently!" -ForegroundColor Green
Write-Host "Dashboard URL: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""

# Keep this window open for reference
Write-Host "Press any key to close this status window (services will continue running)..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
