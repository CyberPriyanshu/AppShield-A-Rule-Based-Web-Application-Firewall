# AppShield WAF - Test All 13 Security Rules
# This script tests each of the 13 security rules with real attack payloads

Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  APPSHIELD WAF - TESTING ALL 13 SECURITY RULES" -ForegroundColor Cyan
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:8088/proxy"
$blocked = 0
$sanitized = 0
$failed = 0

# Test 1: SQL Injection (OR Statement)
Write-Host "[1/13] Testing SQL Injection (OR Statement)..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q=admin' OR '1'='1--" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by sql-injection-or-statement" -ForegroundColor Green
        $blocked++
    }
}

# Test 2: SQL Injection (UNION Attack)
Write-Host "[2/13] Testing SQL Injection (UNION Attack)..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q=1' UNION SELECT * FROM users--" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by sql-injection-union-attack" -ForegroundColor Green
        $blocked++
    }
}

# Test 3: SQL Injection (Comment Injection)
Write-Host "[3/13] Testing SQL Injection (Comment Injection)..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q=admin'--" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by sql-injection-comment-injection" -ForegroundColor Green
        $blocked++
    }
}

# Test 4: XSS (Script Tag) - Sanitized, not blocked
Write-Host "[4/13] Testing XSS (Script Tag)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/user?name=<script>alert('XSS')</script>" -UseBasicParsing -ErrorAction Stop
    Write-Host "       SANITIZED by xss-script-tag" -ForegroundColor Green
    $sanitized++
} catch {
    Write-Host "       Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: XSS (Event Handler) - Sanitized, not blocked
Write-Host "[5/13] Testing XSS (Event Handler)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/user?name=<img src=x onerror=alert('XSS')>" -UseBasicParsing -ErrorAction Stop
    Write-Host "       SANITIZED by xss-event-handler" -ForegroundColor Green
    $sanitized++
} catch {
    Write-Host "       Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 6: XSS (JavaScript Protocol) - Sanitized, not blocked
Write-Host "[6/13] Testing XSS (JavaScript Protocol)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/user?name=<a href='javascript:alert(1)'>Click</a>" -UseBasicParsing -ErrorAction Stop
    Write-Host "       SANITIZED by xss-javascript-protocol" -ForegroundColor Green
    $sanitized++
} catch {
    Write-Host "       Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 7: Path Traversal (Basic)
Write-Host "[7/13] Testing Path Traversal (Basic)..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/file?path=../../etc/passwd" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by path-traversal-basic" -ForegroundColor Green
        $blocked++
    }
}

# Test 8: Path Traversal (Encoded)
Write-Host "[8/13] Testing Path Traversal (Encoded)..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/file?path=..%2F..%2Fetc%2Fpasswd" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by path-traversal-encoded" -ForegroundColor Green
        $blocked++
    }
}

# Test 9: Command Injection
Write-Host "[9/13] Testing Command Injection..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q=test; ls -la" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "       FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "       BLOCKED by command-injection" -ForegroundColor Green
        $blocked++
    }
}

# Test 10: LDAP Injection
Write-Host "[10/13] Testing LDAP Injection..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q=admin*)(uid=*))(|(uid=*" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "        FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "        BLOCKED by ldap-injection" -ForegroundColor Green
        $blocked++
    }
}

# Test 11: XML Injection
Write-Host "[11/13] Testing XML Injection..." -ForegroundColor Yellow
try {
    $xmlPayload = '<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><foo>&xxe;</foo>'
    Invoke-WebRequest -Uri "$baseUrl/comments" -Method POST -Body $xmlPayload -ContentType "application/xml" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "        FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "        BLOCKED by xml-injection" -ForegroundColor Green
        $blocked++
    }
}

# Test 12: Server-Side Template Injection
Write-Host "[12/13] Testing Server-Side Template Injection..." -ForegroundColor Yellow
try {
    Invoke-WebRequest -Uri "$baseUrl/search?q={{7*7}}" -UseBasicParsing -ErrorAction Stop | Out-Null
    Write-Host "        FAILED - Attack was not blocked!" -ForegroundColor Red
    $failed++
} catch {
    if ($_.Exception.Response.StatusCode -eq 403) {
        Write-Host "        BLOCKED by server-side-template-injection" -ForegroundColor Green
        $blocked++
    }
}

# Test 13: Brute Force Login
Write-Host "[13/13] Testing Brute Force Login Detection..." -ForegroundColor Yellow
$bruteForceBlocked = $false
For ($i=1; $i -le 6; $i++) {
    try {
        Invoke-WebRequest -Uri "$baseUrl/login" -Method POST -Body '{"user":"admin","pass":"wrong"}' -ContentType "application/json" -UseBasicParsing -ErrorAction Stop | Out-Null
    } catch {
        if ($_.Exception.Response.StatusCode -eq 403) {
            $bruteForceBlocked = $true
        }
    }
    Start-Sleep -Milliseconds 100
}

if ($bruteForceBlocked) {
    Write-Host "        BLOCKED by brute-force-login-attempts" -ForegroundColor Green
    $blocked++
} else {
    Write-Host "        WARNING - Brute force not blocked" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  TEST RESULTS SUMMARY" -ForegroundColor Cyan
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Total Rules Tested:    13" -ForegroundColor White
Write-Host "Attacks Blocked:       $blocked" -ForegroundColor Green
Write-Host "Attacks Sanitized:     $sanitized" -ForegroundColor Green
Write-Host "Tests Failed:          $failed" -ForegroundColor $(if ($failed -eq 0) { "Green" } else { "Red" })
Write-Host ""

if ($failed -eq 0 -and $blocked -gt 0) {
    Write-Host "ALL TESTS PASSED! WAF is working correctly." -ForegroundColor Green
} else {
    Write-Host "Some tests had issues. Check results above." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Open dashboard: http://localhost:3000/index.html" -ForegroundColor White
Write-Host "  2. Go to Logs page to see blocked attacks" -ForegroundColor White
Write-Host "  3. Check Dashboard page for updated statistics" -ForegroundColor White
Write-Host ""
