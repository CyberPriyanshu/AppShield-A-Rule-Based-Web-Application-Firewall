# AppShield WAF - Start Services as Detached Background Processes
# Services will continue running even after closing PowerShell

Write-Host "=========================================================================" -ForegroundColor Green
Write-Host "  APPSHIELD WAF - STARTING BACKGROUND SERVICES" -ForegroundColor Green
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host ""

# Kill any existing node processes
Write-Host "[*] Cleaning up any existing services..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

Write-Host ""
Write-Host "[*] Starting services as detached background processes..." -ForegroundColor Yellow
Write-Host "    (Services will persist after closing this window)" -ForegroundColor Gray
Write-Host ""

# Function to start a detached process
function Start-DetachedService {
    param(
        [string]$Name,
        [string]$WorkingDirectory,
        [string]$LogFile
    )
    
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = "cmd.exe"
    $startInfo.Arguments = "/c npm run dev > `"$LogFile`" 2>&1"
    $startInfo.WorkingDirectory = $WorkingDirectory
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardOutput = $false
    $startInfo.RedirectStandardError = $false
    
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo
    [void]$process.Start()
    
    return $process.Id
}

# Start WAF Proxy
Write-Host "[1/3] Starting WAF Proxy (Port 8088)..." -ForegroundColor Cyan
$wafDir = "d:\capstone project\apps\waf-proxy"
$wafLog = Join-Path $wafDir "waf-proxy.log"
$wafPid = Start-DetachedService -Name "WAF Proxy" -WorkingDirectory $wafDir -LogFile $wafLog
Write-Host "      Process ID: $wafPid" -ForegroundColor Gray
Start-Sleep -Seconds 4

# Start Vulnerable App
Write-Host "[2/3] Starting Vulnerable App (Port 3001)..." -ForegroundColor Cyan
$vulnDir = "d:\capstone project\apps\vuln-app"
$vulnLog = Join-Path $vulnDir "vuln-app.log"
$vulnPid = Start-DetachedService -Name "Vulnerable App" -WorkingDirectory $vulnDir -LogFile $vulnLog
Write-Host "      Process ID: $vulnPid" -ForegroundColor Gray
Start-Sleep -Seconds 4

# Start Dashboard
Write-Host "[3/3] Starting Web Dashboard (Port 3000)..." -ForegroundColor Cyan
$dashDir = "d:\capstone project\packages\web-dashboard"
$dashLog = Join-Path $dashDir "dashboard.log"
$dashPid = Start-DetachedService -Name "Dashboard" -WorkingDirectory $dashDir -LogFile $dashLog
Write-Host "      Process ID: $dashPid" -ForegroundColor Gray
Start-Sleep -Seconds 8

# Verify services
Write-Host ""
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host "  VERIFYING SERVICES..." -ForegroundColor Green
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host ""

Start-Sleep -Seconds 5

$wafRunning = netstat -ano | findstr ":8088" | findstr "LISTENING"
$vulnRunning = netstat -ano | findstr ":3001" | findstr "LISTENING"
$dashRunning = netstat -ano | findstr ":3000" | findstr "LISTENING"

if ($wafRunning) {
    Write-Host "[OK] WAF Proxy (8088):     RUNNING" -ForegroundColor Green
} else {
    Write-Host "[WAIT] WAF Proxy (8088):  Starting... (check log: $wafLog)" -ForegroundColor Yellow
}

if ($vulnRunning) {
    Write-Host "[OK] Vulnerable App (3001): RUNNING" -ForegroundColor Green
} else {
    Write-Host "[WAIT] Vulnerable App (3001): Starting... (check log: $vulnLog)" -ForegroundColor Yellow
}

if ($dashRunning) {
    Write-Host "[OK] Dashboard (3000):     RUNNING" -ForegroundColor Green
} else {
    Write-Host "[WAIT] Dashboard (3000):  Starting... (check log: $dashLog)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host "  STARTUP COMPLETE!" -ForegroundColor Green
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host ""

Write-Host "IMPORTANT:" -ForegroundColor Yellow
Write-Host "  * Services are running as BACKGROUND PROCESSES" -ForegroundColor White
Write-Host "  * You CAN CLOSE this PowerShell window" -ForegroundColor White
Write-Host "  * Services will CONTINUE RUNNING after you close this window" -ForegroundColor White
Write-Host "  * To stop services, run: .\stop-all.bat or taskkill /F /IM node.exe" -ForegroundColor White
Write-Host ""
Write-Host "  * Service logs are saved in:" -ForegroundColor Cyan
Write-Host "    - $wafLog" -ForegroundColor Gray
Write-Host "    - $vulnLog" -ForegroundColor Gray
Write-Host "    - $dashLog" -ForegroundColor Gray
Write-Host ""

Write-Host "[*] Opening dashboard in browser..." -ForegroundColor Cyan
Start-Sleep -Seconds 2
Start-Process "http://localhost:3000"

Write-Host ""
Write-Host "You can safely close this PowerShell window now!" -ForegroundColor Green
Write-Host "The services will continue running in the background." -ForegroundColor Green
Write-Host ""
Write-Host "Press any key to continue..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
