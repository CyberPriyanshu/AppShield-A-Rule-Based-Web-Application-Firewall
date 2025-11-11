# Test Dashboard Auto-Update
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "DASHBOARD AUTO-UPDATE TEST" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$base = "http://localhost:8088"

Write-Host "`n1. Current Stats from Backend:" -ForegroundColor Yellow
$initial = Invoke-RestMethod -Uri "$base/api/stats"
Write-Host "   Total Attacks (ALL): $($initial.totalBlocked)" -ForegroundColor Green
Write-Host "   Blocked Only: $($initial.totalBlockedOnly)" -ForegroundColor Green
Write-Host "   Attacks Today: $($initial.last24Hours)" -ForegroundColor Green

Write-Host "`n2. Triggering 3 different attack types..." -ForegroundColor Yellow

# SQL Injection
Write-Host "   > SQL Injection..." -ForegroundColor Cyan
try {
    Invoke-WebRequest -Uri "$base/proxy/search?q=test' OR '1'='1" -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null
    Write-Host "     Response: 200 (Sanitized)" -ForegroundColor White
} catch {
    Write-Host "     Response: $($_.Exception.Response.StatusCode.Value__) (Blocked)" -ForegroundColor White
}

# XSS Attack
Write-Host "   > XSS Attack..." -ForegroundColor Cyan
try {
    Invoke-WebRequest -Uri "$base/proxy/user?name=<script>alert(1)</script>" -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null
    Write-Host "     Response: 200 (Sanitized)" -ForegroundColor White
} catch {
    Write-Host "     Response: $($_.Exception.Response.StatusCode.Value__) (Blocked)" -ForegroundColor White
}

# Command Injection
Write-Host "   > Command Injection..." -ForegroundColor Cyan
try {
    Invoke-WebRequest -Uri "$base/proxy/cmd?input=test;whoami" -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null
    Write-Host "     Response: 200 (Logged)" -ForegroundColor White
} catch {
    Write-Host "     Response: $($_.Exception.Response.StatusCode.Value__) (Blocked)" -ForegroundColor White
}

Write-Host "`n3. Waiting for backend to process..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

Write-Host "`n4. Updated Stats from Backend:" -ForegroundColor Yellow
$updated = Invoke-RestMethod -Uri "$base/api/stats"
Write-Host "   Total Attacks (ALL): $($updated.totalBlocked) (+$(($updated.totalBlocked - $initial.totalBlocked)))" -ForegroundColor Green
Write-Host "   Blocked Only: $($updated.totalBlockedOnly) (+$(($updated.totalBlockedOnly - $initial.totalBlockedOnly)))" -ForegroundColor Green
Write-Host "   Attacks Today: $($updated.last24Hours) (+$(($updated.last24Hours - $initial.last24Hours)))" -ForegroundColor Green

Write-Host "`n5. Dashboard will auto-update in 5 seconds:" -ForegroundColor Yellow
Write-Host "   Current polling cycle..." -ForegroundColor Gray
Write-Host "   Countdown: " -NoNewline -ForegroundColor Gray
5..1 | ForEach-Object {
    Write-Host "$_ " -NoNewline -ForegroundColor Cyan
    Start-Sleep -Seconds 1
}

Write-Host "`n`n========================================" -ForegroundColor Cyan
Write-Host "VERIFICATION CHECKLIST:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

Write-Host "`n[ ] Dashboard shows: $($updated.totalBlocked) Total Attacks" -ForegroundColor Yellow
Write-Host "[ ] Alerts page shows: ~$($updated.totalBlocked) total events" -ForegroundColor Yellow
Write-Host "[ ] Both pages now match!" -ForegroundColor Yellow

Write-Host "`nOpen these URLs to verify:" -ForegroundColor White
Write-Host "  Dashboard: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Alerts:    http://localhost:3000/alerts" -ForegroundColor Cyan

Write-Host "`nPress F12 in browser to see logs:" -ForegroundColor White
Write-Host "  Look for: 'Dashboard Total: X = Alerts Page Total'" -ForegroundColor Gray

Write-Host "`n========================================" -ForegroundColor Cyan
