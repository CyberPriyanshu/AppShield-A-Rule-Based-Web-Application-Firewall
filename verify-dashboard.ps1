# Dashboard Real-time Verification
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "DASHBOARD REAL-TIME DATA VERIFICATION" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$base = "http://localhost:8088"

# Check Stats
Write-Host "`nChecking /api/stats..." -ForegroundColor Yellow
$stats = Invoke-RestMethod -Uri "$base/api/stats"
Write-Host "Total Blocked: $($stats.totalBlocked)" -ForegroundColor Green
Write-Host "Last 24 Hours: $($stats.last24Hours)" -ForegroundColor Green
Write-Host "Average Latency: $($stats.averageLatency)ms" -ForegroundColor Green

# Check Events
Write-Host "`nChecking /api/events..." -ForegroundColor Yellow
$events = Invoke-RestMethod -Uri "$base/api/events?limit=500"
Write-Host "Total Events: $($events.Count)" -ForegroundColor Green

# Check Rules
Write-Host "`nChecking /api/rules..." -ForegroundColor Yellow
$rules = Invoke-RestMethod -Uri "$base/api/rules"
Write-Host "Active Rules: $($rules.Count)" -ForegroundColor Green

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "EXPECTED DASHBOARD VALUES:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Blocked Requests Today: $($stats.last24Hours)" -ForegroundColor Cyan
Write-Host "Total Attacks Prevented: $($stats.totalBlocked)" -ForegroundColor Cyan
Write-Host "Active Rules: $($rules.Count)" -ForegroundColor Cyan
Write-Host "Average Latency: $($stats.averageLatency)ms" -ForegroundColor Cyan

Write-Host "`nTriggering test attack..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$base/proxy/search?q=test OR 1=1" -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null
} catch {
    Write-Host "Attack response: $($_.Exception.Response.StatusCode.Value__)" -ForegroundColor White
}

Write-Host "`nWaiting 2 seconds..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

$newStats = Invoke-RestMethod -Uri "$base/api/stats"
Write-Host "`nUpdated Total: $($newStats.totalBlocked)" -ForegroundColor Green
Write-Host "Difference: +$(($newStats.totalBlocked - $stats.totalBlocked))" -ForegroundColor Cyan

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Open http://localhost:3000 to verify!" -ForegroundColor Green
Write-Host "Dashboard polls every 5 seconds" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
