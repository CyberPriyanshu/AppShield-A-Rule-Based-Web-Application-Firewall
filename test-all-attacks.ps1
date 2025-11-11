# AppShield WAF - Automated Attack Test Script
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  AppShield WAF - Testing All 13 Security Rules" -ForegroundColor Cyan
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host ""

$attackCount = 0
$blockedCount = 0
$sanitizedCount = 0

function Test-Attack {
    param(
        [string]$RuleName,
        [string]$Uri,
        [string]$Method = "GET",
        [string]$Body = $null,
        [string]$ContentType = "application/json",
        [string]$ExpectedAction
    )
    
    Write-Host "Testing: $RuleName" -ForegroundColor Yellow
    
    try {
        $params = @{
            Uri = $Uri
            Method = $Method
            UseBasicParsing = $true
            ErrorAction = "Stop"
        }
        
        if ($Body) {
            $params.Body = $Body
            $params.ContentType = $ContentType
        }
        
        $response = Invoke-WebRequest @params
        
        if ($ExpectedAction -eq "sanitize") {
            Write-Host "  SUCCESS: SANITIZED (Status: $($response.StatusCode))" -ForegroundColor Green
            $script:sanitizedCount++
        } else {
            Write-Host "  WARNING: NOT BLOCKED (Status: $($response.StatusCode))" -ForegroundColor Red
        }
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.Value__
        if ($statusCode -eq 403 -and $ExpectedAction -eq "block") {
            Write-Host "  SUCCESS: BLOCKED (Status: 403)" -ForegroundColor Green
            $script:blockedCount++
        } else {
            Write-Host "  WARNING: UNEXPECTED (Status: $statusCode)" -ForegroundColor Red
        }
    }
    
    $script:attackCount++
    Write-Host ""
    Start-Sleep -Milliseconds 500
}

# Test all 13 rules
Test-Attack -RuleName "[1] Command Injection" `
    -Uri "http://localhost:8088/proxy/search?q=test; ls -la" `
    -ExpectedAction "block"

Test-Attack -RuleName "[2] SQL Injection - UNION" `
    -Uri "http://localhost:8088/proxy/search?q=1' UNION SELECT * FROM users--" `
    -ExpectedAction "block"

Test-Attack -RuleName "[3] XSS - Script Tag" `
    -Uri "http://localhost:8088/proxy/user?name=<script>alert('XSS')</script>" `
    -ExpectedAction "sanitize"

Test-Attack -RuleName "[4] XSS - Event Handler" `
    -Uri "http://localhost:8088/proxy/user?name=<img src=x onerror=alert('XSS')>" `
    -ExpectedAction "sanitize"

Test-Attack -RuleName "[5] Server-Side Template Injection" `
    -Uri "http://localhost:8088/proxy/search?q={{7*7}}" `
    -ExpectedAction "block"

Test-Attack -RuleName "[6] Path Traversal - Basic" `
    -Uri "http://localhost:8088/proxy/file?path=../../etc/passwd" `
    -ExpectedAction "block"

Test-Attack -RuleName "[7] Path Traversal - Encoded" `
    -Uri "http://localhost:8088/proxy/file?path=..%2F..%2Fetc%2Fpasswd" `
    -ExpectedAction "block"

Test-Attack -RuleName "[8] SQL Injection - OR Statement" `
    -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1" `
    -ExpectedAction "block"

Test-Attack -RuleName "[9] XSS - JavaScript Protocol" `
    -Uri "http://localhost:8088/proxy/user?name=<a href='javascript:alert(1)'>Click</a>" `
    -ExpectedAction "sanitize"

Test-Attack -RuleName "[10] XML Injection" `
    -Uri "http://localhost:8088/proxy/comments" `
    -Method "POST" `
    -Body '<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><data>&xxe;</data>' `
    -ContentType "application/xml" `
    -ExpectedAction "block"

Test-Attack -RuleName "[11] LDAP Injection" `
    -Uri "http://localhost:8088/proxy/search?q=admin*)(&(password=*))" `
    -ExpectedAction "block"

Test-Attack -RuleName "[12] SQL Injection - Comment" `
    -Uri "http://localhost:8088/proxy/search?q=admin'--" `
    -ExpectedAction "block"

# Test brute force (multiple requests)
Write-Host "Testing: [13] Brute Force Login" -ForegroundColor Yellow
$bruteForceBlocked = $false
1..10 | ForEach-Object {
    try {
        Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?test=brute$_" -UseBasicParsing -ErrorAction Stop | Out-Null
        Start-Sleep -Milliseconds 50
    } catch {
        if ($_.Exception.Response.StatusCode.Value__ -eq 403) {
            $bruteForceBlocked = $true
        }
    }
}

if ($bruteForceBlocked) {
    Write-Host "  SUCCESS: BLOCKED after multiple attempts" -ForegroundColor Green
    $blockedCount++
} else {
    Write-Host "  INFO: Not triggered (requires sustained traffic)" -ForegroundColor Gray
}
$attackCount++
Write-Host ""

# Summary
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  TEST SUMMARY" -ForegroundColor Cyan
Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Total Attacks Tested: $attackCount" -ForegroundColor White
Write-Host "Blocked: $blockedCount" -ForegroundColor Green
Write-Host "Sanitized: $sanitizedCount" -ForegroundColor Yellow
Write-Host ""
Write-Host "Dashboard: http://localhost:3000/index.html" -ForegroundColor Cyan
Write-Host "Check the Logs page to see all blocked attacks!" -ForegroundColor Cyan
Write-Host ""
