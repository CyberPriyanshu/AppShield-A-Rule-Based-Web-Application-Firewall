#!/usr/bin/env pwsh
# Quick Bypass Test - Tests 3 specific bypass payloads as requested

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   BYPASS TESTING - QUICK TEST" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$WAF_URL = "http://localhost:8088"
$testCount = 0
$blockedCount = 0

function Test-Attack {
    param([string]$Name, [string]$Uri, [string]$ExpectedBlock)
    
    $script:testCount++
    Write-Host "`n[$script:testCount] $Name" -ForegroundColor Yellow
    Write-Host "    URI: $Uri" -ForegroundColor Gray
    
    try {
        $response = Invoke-WebRequest -Uri $Uri -Method GET -ErrorAction Stop
        Write-Host "    Result: BYPASSED ($($response.StatusCode))" -ForegroundColor Red
        Write-Host "    Status: FAIL" -ForegroundColor Red
    }
    catch {
        $status = $_.Exception.Response.StatusCode.value__
        if ($status -eq 403) {
            $script:blockedCount++
            Write-Host "    Result: BLOCKED (403)" -ForegroundColor Green
            Write-Host "    Status: PASS - Attack detected!" -ForegroundColor Green
        }
        else {
            Write-Host "    Result: ERROR ($status)" -ForegroundColor Red
        }
    }
}

# Test 1: Double-encoded path traversal %252E%252E%252F
Test-Attack -Name "Double-encoded path traversal (%252E%252E%252F)" `
    -Uri "$WAF_URL/proxy/file?file=%252e%252e%252f%252e%252e%252fetc%252fpasswd" `
    -ExpectedBlock "YES"

# Test 2: Mixed-case SQL keywords (sElEcT)
Test-Attack -Name "Mixed-case SQL keywords (sElEcT)" `
    -Uri "$WAF_URL/proxy/search?q=%27%20sElEcT%20*%20FrOm%20users%20--" `
    -ExpectedBlock "YES"

# Test 3: Mixed-case UNION SELECT
Test-Attack -Name "Mixed-case UNION SELECT (uNiOn SeLeCt)" `
    -Uri "$WAF_URL/proxy/search?q=%27%20uNiOn%20SeLeCt%201%2C2%2C3%20--" `
    -ExpectedBlock "YES"

# Summary
Write-Host "`n========================================" -ForegroundColor DarkGray
Write-Host " SUMMARY" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor DarkGray
Write-Host "`nTotal Tests: $testCount" -ForegroundColor White
Write-Host "Blocked: $blockedCount / $testCount" -ForegroundColor Green

if ($blockedCount -eq $testCount) {
    Write-Host "`nRESULT: ALL BYPASS ATTEMPTS BLOCKED!" -ForegroundColor Green
}
else {
    Write-Host "`nRESULT: Some bypasses succeeded" -ForegroundColor Yellow
}

# Fetch latest log entry as proof
Write-Host "`n========================================" -ForegroundColor DarkGray
Write-Host " PROOF: LATEST WAF LOG ENTRY" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor DarkGray

try {
    $events = Invoke-RestMethod -Uri "$WAF_URL/api/events?limit=1"
    if ($events -and $events.Count -gt 0) {
        $latest = $events[0]
        Write-Host "`nLatest Blocked Attack:" -ForegroundColor Yellow
        Write-Host "  Timestamp:   $($latest.ts)" -ForegroundColor White
        Write-Host "  Attack Type: $($latest.matched_rules)" -ForegroundColor Magenta
        Write-Host "  Action:      $($latest.action.ToUpper())" -ForegroundColor Red
        Write-Host "  Path:        $($latest.path)" -ForegroundColor Cyan
        Write-Host "  Method:      $($latest.method)" -ForegroundColor White
        
        Write-Host "`nLOG PROOF: Bypass attempt captured in WAF logs" -ForegroundColor Green
    }
}
catch {
    Write-Host "Could not fetch logs" -ForegroundColor Red
}

Write-Host ""
