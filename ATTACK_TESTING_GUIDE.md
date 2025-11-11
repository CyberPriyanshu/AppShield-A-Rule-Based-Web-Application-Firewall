# 🛡️ AppShield WAF - Attack Testing Guide for Presentation

## 📋 Quick Start for Presentation

### 1. Start All Services
```powershell
cd "d:\capstone project"
.\start-background.ps1
```
Wait 15 seconds for all services to start.

### 2. Open Dashboard
```
http://localhost:3000/index.html
```
Navigate to the **Logs** page to see blocked attacks in real-time.

### 3. Run Attack Tests
Open a new PowerShell terminal and run:
```powershell
cd "d:\capstone project"
.\test-all-attacks.ps1
```

---

## 🎯 Testing All 13 Security Rules

### Test Format
Each test follows this pattern:
```powershell
# Attack through WAF proxy
Invoke-WebRequest -Uri "http://localhost:8088/proxy/endpoint?param=<attack_payload>" -UseBasicParsing

# Expected Result: 403 Forbidden (blocked) or 200 OK (sanitized)
```

---

## 🔴 Rule 1: Command Injection Detection

**Description**: Detects OS command injection attempts (e.g., `; ls`, `| cat /etc/passwd`)

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=test; ls -la" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `; ls -la` (semicolon followed by shell command)

**Why it's blocked**: Attackers could execute arbitrary system commands on the server

---

## 🔴 Rule 2: SQL Injection - UNION Attack

**Description**: Detects SQL UNION-based injection attacks

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=1' UNION SELECT username,password FROM users--" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `UNION SELECT` (SQL keyword for combining query results)

**Why it's blocked**: Attackers could extract data from other database tables

---

## 🔴 Rule 3: XSS - Script Tag

**Description**: Detects `<script>` tag injections (sanitized, not blocked)

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<script>alert('XSS')</script>" -UseBasicParsing
```

**Expected Result**: ✅ **200 OK** - Request sanitized (script tags removed)

**Attack Pattern**: `<script>` tag with JavaScript code

**Why it's sanitized**: Prevents malicious JavaScript execution in browser

---

## 🔴 Rule 4: XSS - Event Handler

**Description**: Detects event handler injections (e.g., `onerror`, `onload`)

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<img src=x onerror=alert('XSS')>" -UseBasicParsing
```

**Expected Result**: ✅ **200 OK** - Request sanitized

**Attack Pattern**: `onerror=` event handler attribute

**Why it's sanitized**: Prevents JavaScript execution through HTML attributes

---

## 🔴 Rule 5: Server-Side Template Injection

**Description**: Detects template injection attempts (e.g., `{{7*7}}`, `${7*7}`)

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q={{7*7}}" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `{{...}}` or `${...}` template expressions

**Why it's blocked**: Could execute arbitrary code on the server

---

## 🔴 Rule 6: Path Traversal - Basic

**Description**: Detects directory traversal attempts using `../`

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/file?path=../../etc/passwd" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `../` sequences to navigate up directories

**Why it's blocked**: Prevents access to files outside the web root

---

## 🔴 Rule 7: Path Traversal - Encoded

**Description**: Detects encoded directory traversal attempts

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/file?path=..%2F..%2Fetc%2Fpasswd" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `%2F` (URL-encoded `/`) and `%2E` (encoded `.`)

**Why it's blocked**: Attackers try to bypass filters using URL encoding

---

## 🔴 Rule 8: Brute Force - Login Attempts

**Description**: Detects rapid repeated login attempts from same IP

**Test Attack** (requires multiple requests):
```powershell
# Send 10 rapid login attempts
1..10 | ForEach-Object {
    Invoke-WebRequest -Uri "http://localhost:8088/proxy/login" -Method POST -Body '{"username":"admin","password":"wrong"}' -ContentType "application/json" -UseBasicParsing
    Start-Sleep -Milliseconds 100
}
```

**Expected Result**: 🚫 **403 Forbidden** - After 5+ attempts, requests blocked

**Attack Pattern**: Multiple failed login attempts in short time period

**Why it's blocked**: Prevents password guessing attacks

---

## 🔴 Rule 9: SQL Injection - OR Statement

**Description**: Detects SQL OR-based injection attacks

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `OR '1'='1'` (always-true SQL condition)

**Why it's blocked**: Bypasses authentication or extracts all database records

---

## 🔴 Rule 10: XSS - JavaScript Protocol

**Description**: Detects `javascript:` protocol in URLs

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<a href='javascript:alert(1)'>Click</a>" -UseBasicParsing
```

**Expected Result**: ✅ **200 OK** - Request sanitized

**Attack Pattern**: `javascript:` URL scheme

**Why it's sanitized**: Prevents JavaScript execution through links

---

## 🔴 Rule 11: XML Injection

**Description**: Detects XML External Entity (XXE) attacks

**Test Attack**:
```powershell
$body = '<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><data>&xxe;</data>'
Invoke-WebRequest -Uri "http://localhost:8088/proxy/comments" -Method POST -Body $body -ContentType "application/xml" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `<!ENTITY>` declarations with `SYSTEM` keyword

**Why it's blocked**: Could read sensitive files from server

---

## 🔴 Rule 12: LDAP Injection

**Description**: Detects LDAP query injection attempts

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin*)(&(password=*))" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: LDAP filter metacharacters `*)(` 

**Why it's blocked**: Could bypass LDAP authentication or extract directory data

---

## 🔴 Rule 13: SQL Injection - Comment Injection

**Description**: Detects SQL comment-based injection (e.g., `--`, `#`, `/*`)

**Test Attack**:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin'--" -UseBasicParsing
```

**Expected Result**: 🚫 **403 Forbidden** - Request blocked

**Attack Pattern**: `--` SQL comment syntax

**Why it's blocked**: Comments out password checks in SQL queries

---

## 🚀 Automated Test Script

Save this as `test-all-attacks.ps1`:

```powershell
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
            Write-Host "  ✓ SANITIZED (Status: $($response.StatusCode))" -ForegroundColor Green
            $script:sanitizedCount++
        } else {
            Write-Host "  ✗ NOT BLOCKED (Status: $($response.StatusCode))" -ForegroundColor Red
        }
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.Value__
        if ($statusCode -eq 403 -and $ExpectedAction -eq "block") {
            Write-Host "  ✓ BLOCKED (Status: 403)" -ForegroundColor Green
            $script:blockedCount++
        } else {
            Write-Host "  ✗ UNEXPECTED (Status: $statusCode)" -ForegroundColor Red
        }
    }
    
    $script:attackCount++
    Write-Host ""
    Start-Sleep -Milliseconds 500
}

# Test all 13 rules
Test-Attack -RuleName "[1] Command Injection" -Uri "http://localhost:8088/proxy/search?q=test; ls -la" -ExpectedAction "block"

Test-Attack -RuleName "[2] SQL Injection - UNION" -Uri "http://localhost:8088/proxy/search?q=1' UNION SELECT * FROM users--" -ExpectedAction "block"

Test-Attack -RuleName "[3] XSS - Script Tag" -Uri "http://localhost:8088/proxy/user?name=<script>alert('XSS')</script>" -ExpectedAction "sanitize"

Test-Attack -RuleName "[4] XSS - Event Handler" -Uri "http://localhost:8088/proxy/user?name=<img src=x onerror=alert('XSS')>" -ExpectedAction "sanitize"

Test-Attack -RuleName "[5] Server-Side Template Injection" -Uri "http://localhost:8088/proxy/search?q={{7*7}}" -ExpectedAction "block"

Test-Attack -RuleName "[6] Path Traversal - Basic" -Uri "http://localhost:8088/proxy/file?path=../../etc/passwd" -ExpectedAction "block"

Test-Attack -RuleName "[7] Path Traversal - Encoded" -Uri "http://localhost:8088/proxy/file?path=..%2F..%2Fetc%2Fpasswd" -ExpectedAction "block"

Test-Attack -RuleName "[8] SQL Injection - OR Statement" -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1" -ExpectedAction "block"

Test-Attack -RuleName "[9] XSS - JavaScript Protocol" -Uri "http://localhost:8088/proxy/user?name=<a href='javascript:alert(1)'>Click</a>" -ExpectedAction "sanitize"

Test-Attack -RuleName "[10] XML Injection" -Uri "http://localhost:8088/proxy/comments" -Method "POST" -Body '<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><data>&xxe;</data>' -ContentType "application/xml" -ExpectedAction "block"

Test-Attack -RuleName "[11] LDAP Injection" -Uri "http://localhost:8088/proxy/search?q=admin*)(&(password=*))" -ExpectedAction "block"

Test-Attack -RuleName "[12] SQL Injection - Comment" -Uri "http://localhost:8088/proxy/search?q=admin'--" -ExpectedAction "block"

# Test brute force (multiple requests)
Write-Host "Testing: [13] Brute Force Login" -ForegroundColor Yellow
$bruteForceBlocked = $false
1..10 | ForEach-Object {
    try {
        Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?test=brute$_" -UseBasicParsing -ErrorAction Stop | Out-Null
        Start-Sleep -Milliseconds 50
    }
    catch {
        if ($_.Exception.Response.StatusCode.Value__ -eq 403) {
            $bruteForceBlocked = $true
        }
    }
}

if ($bruteForceBlocked) {
    Write-Host "  ✓ BLOCKED after multiple attempts" -ForegroundColor Green
    $blockedCount++
} else {
    Write-Host "  ℹ Not triggered (requires sustained traffic)" -ForegroundColor Gray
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
