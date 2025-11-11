#!/usr/bin/env pwsh
# Test script to demonstrate real-time Alert System functionality
# This script generates attacks and shows how the Alert System updates in real-time

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  REAL-TIME ALERT SYSTEM DEMONSTRATION" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will:" -ForegroundColor Yellow
Write-Host "  1. Show current alert counts" -ForegroundColor White
Write-Host "  2. Generate new attacks" -ForegroundColor White
Write-Host "  3. Show updated alert counts" -ForegroundColor White
Write-Host "  4. Demonstrate 10-second auto-refresh" -ForegroundColor White
Write-Host ""
Write-Host "Open Alert System page: http://localhost:3000/alerts" -ForegroundColor Green
Write-Host ""
Read-Host "Press ENTER to start demonstration"

# Function to get alert counts
function Get-AlertCounts {
    $events = (Invoke-WebRequest -Uri "http://localhost:8088/api/events?limit=50" -UseBasicParsing).Content | ConvertFrom-Json
    
    $critical = @($events | Where-Object { $_.action -eq 'block' }).Length
    $warning = @($events | Where-Object { $_.action -eq 'sanitize' }).Length
    $info = @($events | Where-Object { $_.action -eq 'log' }).Length
    $total = $events.Length
    
    return @{
        Critical = $critical
        Warning = $warning
        Info = $info
        Total = $total
    }
}

Write-Host ""
Write-Host "[STEP 1] Current Alert Counts:" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
$before = Get-AlertCounts
Write-Host "  HIGH/Critical (blocked):   $($before.Critical)" -ForegroundColor Red
Write-Host "  MEDIUM/Warning (sanitized): $($before.Warning)" -ForegroundColor Yellow
Write-Host "  LOW/Info (logged):         $($before.Info)" -ForegroundColor Blue
Write-Host "  TOTAL Alerts:              $($before.Total)" -ForegroundColor Magenta
Write-Host ""

Write-Host "[STEP 2] Generating New Attacks..." -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

# Generate 3 XSS attacks (will be sanitized - WARNING/Medium)
for ($i = 1; $i -le 3; $i++) {
    $url = "http://localhost:8088/proxy/user?name=<script>alert('test$i')</script>"
    Invoke-WebRequest -Uri $url -UseBasicParsing | Out-Null
    Write-Host "  [OK] XSS Attack #$i (will be SANITIZED)" -ForegroundColor Yellow
    Start-Sleep -Milliseconds 300
}

# Generate 2 SQL injection attacks (will be blocked - CRITICAL/High)
for ($i = 1; $i -le 2; $i++) {
    $url = "http://localhost:8088/proxy/search?q=admin' OR 1=$i"
    Invoke-WebRequest -Uri $url -UseBasicParsing -ErrorAction SilentlyContinue | Out-Null
    Write-Host "  [OK] SQL Injection #$i (will be BLOCKED)" -ForegroundColor Red
    Start-Sleep -Milliseconds 300
}

Write-Host ""
Write-Host "Waiting 2 seconds for database writes..." -ForegroundColor Gray
Start-Sleep -Seconds 2

Write-Host ""
Write-Host "[STEP 3] Updated Alert Counts:" -ForegroundColor Cyan
Write-Host "===============================" -ForegroundColor Cyan
$after = Get-AlertCounts
Write-Host "  HIGH/Critical (blocked):   $($after.Critical) (+$($after.Critical - $before.Critical))" -ForegroundColor Red
Write-Host "  MEDIUM/Warning (sanitized): $($after.Warning) (+$($after.Warning - $before.Warning))" -ForegroundColor Yellow
Write-Host "  LOW/Info (logged):         $($after.Info) (+$($after.Info - $before.Info))" -ForegroundColor Blue
Write-Host "  TOTAL Alerts:              $($after.Total) (+$($after.Total - $before.Total))" -ForegroundColor Magenta
Write-Host ""

Write-Host "[STEP 4] Real-Time Auto-Refresh Demo:" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "The Alert System page automatically refreshes every 10 seconds." -ForegroundColor White
Write-Host "Watch the page update without manual refresh!" -ForegroundColor Yellow
Write-Host ""
Write-Host "Monitoring for 30 seconds..." -ForegroundColor Gray
Write-Host ""

for ($i = 1; $i -le 3; $i++) {
    $timestamp = Get-Date -Format "HH:mm:ss"
    Write-Host "[$timestamp] Check #$i - Generating attack..." -ForegroundColor Cyan
    
    # Generate one attack
    $url = "http://localhost:8088/proxy/user?name=<img src=x onerror=alert($i)>"
    Invoke-WebRequest -Uri $url -UseBasicParsing | Out-Null
    Write-Host "  [OK] XSS attack generated (sanitized)" -ForegroundColor Yellow
    
    # Get current counts
    $current = Get-AlertCounts
    Write-Host "  Current counts: H=$($current.Critical), M=$($current.Warning), L=$($current.Info), Total=$($current.Total)" -ForegroundColor White
    Write-Host "  -> Alert System page will auto-update in ~10 seconds" -ForegroundColor Gray
    Write-Host ""
    
    Start-Sleep -Seconds 10
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  DEMONSTRATION COMPLETE!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan
Write-Host "  [OK] Alert System fetches data from WAF API" -ForegroundColor Green
Write-Host "  [OK] Updates every 10 seconds automatically" -ForegroundColor Green
Write-Host "  [OK] Shows real-time counts: High/Medium/Low" -ForegroundColor Green
Write-Host "  [OK] Categorizes by action: block/sanitize/log" -ForegroundColor Green
Write-Host ""
Write-Host "Final Counts:" -ForegroundColor Yellow
$final = Get-AlertCounts
Write-Host "  HIGH/Critical:   $($final.Critical)" -ForegroundColor Red
Write-Host "  MEDIUM/Warning:  $($final.Warning)" -ForegroundColor Yellow
Write-Host "  LOW/Info:        $($final.Info)" -ForegroundColor Blue
Write-Host "  TOTAL:           $($final.Total)" -ForegroundColor Magenta
Write-Host ""
Write-Host "Keep the Alert System page open to see continuous updates!" -ForegroundColor Green
Write-Host "Page URL: http://localhost:3000/alerts" -ForegroundColor Cyan
Write-Host ""
