# test-attacks.ps1
# This script tests the WAF against various attack payloads (Windows version)
# 
# PREREQUISITES:
# - WAF proxy must be running on http://localhost:8088
# - Vulnerable app must be running on http://localhost:3001
#
# HOW TO RUN:
# .\scripts\test-attacks.ps1
#
# EXPECTED OUTPUT:
# Each attack should return HTTP 403 with blocked message
# Benign requests should return HTTP 200

Write-Host "=== AppShield WAF Attack Testing Script ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Testing against: http://localhost:8088"
Write-Host ""

# Test counters
$script:PASS = 0
$script:FAIL = 0

# Function to test attack
function Test-Attack {
    param(
        [string]$Name,
        [string]$Url,
        [int]$ExpectedStatus
    )
    
    Write-Host "Testing: $Name... " -NoNewline
    
    try {
        $response = Invoke-WebRequest -Uri $Url -Method GET -UseBasicParsing -ErrorAction SilentlyContinue
        $status = $response.StatusCode
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
    }
    
    if ($status -eq $ExpectedStatus) {
        Write-Host "PASS (HTTP $status)" -ForegroundColor Green
        $script:PASS++
    } else {
        Write-Host "FAIL (Expected $ExpectedStatus, got $status)" -ForegroundColor Red
        $script:FAIL++
    }
}

Write-Host "=== 1. BENIGN REQUESTS (should return 200) ===" -ForegroundColor Yellow
Test-Attack "Benign GET request" "http://localhost:8088/api/test" 200
Test-Attack "Benign health check" "http://localhost:8088/health" 200
Write-Host ""

Write-Host "=== 2. SQL INJECTION ATTACKS (should return 403) ===" -ForegroundColor Yellow
Test-Attack "SQLi - OR 1=1" "http://localhost:8088/api/test?id=1' OR '1'='1" 403
Test-Attack "SQLi - UNION SELECT" "http://localhost:8088/api/test?id=1 UNION SELECT * FROM users--" 403
Test-Attack "SQLi - DROP TABLE" "http://localhost:8088/api/test?q='; DROP TABLE users--" 403
Write-Host ""

Write-Host "=== 3. XSS ATTACKS (should return 403) ===" -ForegroundColor Yellow
Test-Attack "XSS - Script tag" "http://localhost:8088/api/test?comment=<script>alert('XSS')</script>" 403
Test-Attack "XSS - IMG onerror" "http://localhost:8088/api/test?comment=<img src=x onerror=alert(1)>" 403
Test-Attack "XSS - javascript:" "http://localhost:8088/api/test?url=javascript:alert(1)" 403
Write-Host ""

Write-Host "=== 4. PATH TRAVERSAL ATTACKS (should return 403) ===" -ForegroundColor Yellow
Test-Attack "Path Traversal - ../" "http://localhost:8088/api/test?file=../../etc/passwd" 403
Test-Attack "Path Traversal - encoded" "http://localhost:8088/api/test?file=%2e%2e%2f%2e%2e%2fetc%2fpasswd" 403
Test-Attack "Path Traversal - backslash" "http://localhost:8088/api/test?file=..\\..\\windows\\system32" 403
Write-Host ""

Write-Host "=== 5. COMMAND INJECTION ATTACKS (should return 403) ===" -ForegroundColor Yellow
Test-Attack "Command Injection - semicolon" "http://localhost:8088/api/test?cmd=ls;cat /etc/passwd" 403
Test-Attack "Command Injection - pipe" "http://localhost:8088/api/test?cmd=ls | cat /etc/passwd" 403
Write-Host ""

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Results: $script:PASS PASSED, $script:FAIL FAILED"
Write-Host ""

if ($script:FAIL -eq 0) {
    Write-Host "✓ ALL TESTS PASSED" -ForegroundColor Green
    Write-Host "Phase A Functional Requirements: VERIFIED"
    exit 0
} else {
    Write-Host "✗ SOME TESTS FAILED" -ForegroundColor Red
    Write-Host "Please check WAF configuration and rule engine"
    exit 1
}
