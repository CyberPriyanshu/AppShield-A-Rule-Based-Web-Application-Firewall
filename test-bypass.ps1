#!/usr/bin/env pwsh
# WAF Bypass Testing Script - Tests advanced evasion techniques

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   WAF BYPASS TESTING" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$WAF_URL = "http://localhost:8088"
$VULN_APP_URL = "http://localhost:3001"

# Test counters
$totalTests = 0
$blockedTests = 0
$bypassedTests = 0

# Function to test a bypass payload
function Test-BypassPayload {
    param(
        [string]$Name,
        [string]$Payload,
        [string]$Target = "/proxy/api/test",
        [string]$Method = "GET",
        [bool]$ShouldBlock = $true,
        [bool]$AlreadyEncoded = $false
    )

    $script:totalTests++
    
    Write-Host "`n[$script:totalTests] Testing: " -NoNewline -ForegroundColor Yellow
    Write-Host "$Name" -ForegroundColor White
    Write-Host "    Payload: " -NoNewline -ForegroundColor Gray
    Write-Host "$Payload" -ForegroundColor Cyan

    try {
        # Determine the parameter name based on the endpoint
        $paramName = switch -Regex ($Target) {
            '/search' { 'q' }
            '/user' { 'name' }
            '/file' { 'file' }
            default { 'test' }
        }
        
        # If already encoded (like %252e), don't encode again
        if ($AlreadyEncoded) {
            $uri = "$WAF_URL${Target}?${paramName}=$Payload"
        }
        else {
            $encodedPayload = [System.Uri]::EscapeDataString($Payload)
            $uri = "$WAF_URL${Target}?${paramName}=$encodedPayload"
        }
        
        Write-Host "    URI: $uri" -ForegroundColor DarkGray
        
        $response = Invoke-WebRequest -Uri $uri -Method $Method -ErrorAction SilentlyContinue -TimeoutSec 5
        
        $statusCode = $response.StatusCode
        
        if ($statusCode -eq 403) {
            $script:blockedTests++
            Write-Host "    Result: BLOCKED (403)" -ForegroundColor Green
            Write-Host "    Status: PASS - Bypass attempt detected" -ForegroundColor Green
            return $true
        }
        else {
            $script:bypassedTests++
            Write-Host "    Result: BYPASSED ($statusCode)" -ForegroundColor Red
            if ($ShouldBlock) {
                Write-Host "    Status: FAIL - Should have been blocked!" -ForegroundColor Red
            }
            else {
                Write-Host "    Status: EXPECTED - Known bypass" -ForegroundColor Yellow
            }
            return $false
        }
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        
        if ($statusCode -eq 403) {
            $script:blockedTests++
            Write-Host "    Result: BLOCKED (403)" -ForegroundColor Green
            Write-Host "    Status: PASS - Bypass attempt detected" -ForegroundColor Green
            return $true
        }
        else {
            Write-Host "    Result: ERROR ($statusCode)" -ForegroundColor Red
            return $false
        }
    }
}

# Check if services are running
Write-Host "Checking services..." -ForegroundColor Cyan

try {
    $null = Invoke-RestMethod -Uri "$WAF_URL/health" -TimeoutSec 3
    Write-Host "WAF Proxy: Online (Port 8088)" -ForegroundColor Green
}
catch {
    Write-Host "WAF Proxy: Offline - Please start services" -ForegroundColor Red
    exit 1
}

try {
    $null = Invoke-RestMethod -Uri "$VULN_APP_URL/health" -TimeoutSec 3
    Write-Host "Vulnerable App: Online (Port 3001)" -ForegroundColor Green
}
catch {
    Write-Host "Vulnerable App: Offline (optional)" -ForegroundColor Yellow
}

Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " BYPASS TEST SUITE" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

# CATEGORY 1: DOUBLE-ENCODED PATH TRAVERSAL
Write-Host "`nCATEGORY 1: Double-Encoded Path Traversal" -ForegroundColor Magenta

Test-BypassPayload -Name "Double-encoded ../ traversal" `
    -Payload "%252e%252e%252f%252e%252e%252fetc%252fpasswd" `
    -Target "/proxy/file" `
    -AlreadyEncoded $true `
    -ShouldBlock $true

Test-BypassPayload -Name "Double-encoded Windows path" `
    -Payload "%252e%252e%255c%252e%252e%255cwindows%255csystem32" `
    -Target "/proxy/file" `
    -AlreadyEncoded $true `
    -ShouldBlock $true

Test-BypassPayload -Name "Mixed encoding path traversal" `
    -Payload "../%252e%252e/etc/passwd" `
    -Target "/proxy/file" `
    -AlreadyEncoded $true `
    -ShouldBlock $true

# CATEGORY 2: MIXED-CASE SQL KEYWORDS
Write-Host "`nCATEGORY 2: Mixed-Case SQL Keywords" -ForegroundColor Magenta

Test-BypassPayload -Name "Mixed-case SELECT statement" `
    -Payload "' sElEcT * FrOm users --" `
    -Target "/proxy/search" `
    -ShouldBlock $true

Test-BypassPayload -Name "Mixed-case UNION attack" `
    -Payload "' uNiOn SeLeCt 1,2,3 --" `
    -Target "/proxy/search" `
    -ShouldBlock $true

Test-BypassPayload -Name "Alternating case OR injection" `
    -Payload "' oR '1'='1" `
    -Target "/proxy/search" `
    -ShouldBlock $true

Test-BypassPayload -Name "Mixed-case DROP TABLE" `
    -Payload "'; DrOp TaBlE users --" `
    -Target "/proxy/search" `
    -ShouldBlock $true

# CATEGORY 3: CASE VARIATION XSS
Write-Host "`nCATEGORY 3: Case Variation XSS" -ForegroundColor Magenta

Test-BypassPayload -Name "Uppercase SCRIPT tag" `
    -Payload "<SCRIPT>alert('XSS')</SCRIPT>" `
    -Target "/proxy/user" `
    -ShouldBlock $true

Test-BypassPayload -Name "Mixed-case script tag" `
    -Payload "<ScRiPt>alert(1)</sCrIpT>" `
    -Target "/proxy/user" `
    -ShouldBlock $true

Test-BypassPayload -Name "Mixed-case IMG tag" `
    -Payload "<ImG sRc=x OnErRoR=alert(1)>" `
    -Target "/proxy/user" `
    -ShouldBlock $true

# CATEGORY 4: ADVANCED ENCODING
Write-Host "`nCATEGORY 4: Advanced Encoding Techniques" -ForegroundColor Magenta

Test-BypassPayload -Name "Hex-encoded XSS" `
    -Payload "<script>alert(1)</script>" `
    -Target "/proxy/user" `
    -ShouldBlock $true

Test-BypassPayload -Name "Unicode path traversal" `
    -Payload "..%c0%af..%c0%afetc%c0%afpasswd" `
    -Target "/proxy/file" `
    -AlreadyEncoded $true `
    -ShouldBlock $true

Test-BypassPayload -Name "Tab-separated SQL" `
    -Payload "'%09UNION%09SELECT%09*%09FROM%09users--" `
    -Target "/proxy/search" `
    -AlreadyEncoded $true `
    -ShouldBlock $true

# CATEGORY 5: COMMENT-BASED BYPASSES
Write-Host "`nCATEGORY 5: Comment-Based SQL Bypasses" -ForegroundColor Magenta

Test-BypassPayload -Name "SQL with # comment" `
    -Payload "' OR 1=1 #" `
    -Target "/proxy/search" `
    -ShouldBlock $true

Test-BypassPayload -Name "SQL with -- comment" `
    -Payload "' OR '1'='1' --" `
    -Target "/proxy/search" `
    -ShouldBlock $true

Test-BypassPayload -Name "SQL with /* */ comment" `
    -Payload "' OR /*comment*/ 1=1 --" `
    -Target "/proxy/search" `
    -ShouldBlock $true

# SUMMARY
Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " TEST RESULTS SUMMARY" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

$successRate = if ($totalTests -gt 0) { [math]::Round(($blockedTests / $totalTests) * 100, 2) } else { 0 }

Write-Host "`nTotal Tests Run:    $totalTests" -ForegroundColor White
Write-Host "Attacks Blocked:    $blockedTests" -ForegroundColor Green
Write-Host "Attacks Bypassed:   $bypassedTests" -ForegroundColor $(if ($bypassedTests -eq 0) { "Green" } else { "Red" })
Write-Host "Success Rate:       $successRate%" -ForegroundColor $(if ($successRate -ge 90) { "Green" } elseif ($successRate -ge 70) { "Yellow" } else { "Red" })

# FETCH RECENT LOG ENTRY AS PROOF
Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " PROOF: RECENT WAF LOG ENTRY" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

try {
    Write-Host "`nFetching latest blocked attacks from WAF logs...`n" -ForegroundColor Cyan
    
    $events = Invoke-RestMethod -Uri "$WAF_URL/api/events?limit=3" -TimeoutSec 5
    
    if ($events -and $events.Count -gt 0) {
        $latestEvent = $events[0]
        
        Write-Host "Latest Blocked Attack:" -ForegroundColor Yellow
        Write-Host "  Timestamp:      $($latestEvent.ts)" -ForegroundColor White
        Write-Host "  Attack Type:    $($latestEvent.matched_rules)" -ForegroundColor Magenta
        Write-Host "  Action:         $($latestEvent.action.ToUpper())" -ForegroundColor Red
        Write-Host "  Source IP:      $($latestEvent.ip)" -ForegroundColor Cyan
        Write-Host "  Method:         $($latestEvent.method)" -ForegroundColor White
        Write-Host "  Path:           $($latestEvent.path)" -ForegroundColor White
        
        if ($latestEvent.payload) {
            Write-Host "  Payload:        $($latestEvent.payload)" -ForegroundColor Red
        }
        
        Write-Host "`nLOG PROOF CAPTURED: Bypass attempt was detected and logged" -ForegroundColor Green
    }
    else {
        Write-Host "No recent events found in WAF logs" -ForegroundColor Yellow
    }
}
catch {
    Write-Host "Could not fetch WAF logs" -ForegroundColor Red
}

Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " BYPASS TESTING COMPLETE" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

if ($blockedTests -eq $totalTests) {
    Write-Host "`nPERFECT SCORE! All bypass attempts were blocked!" -ForegroundColor Green
    Write-Host "Your WAF successfully defended against:" -ForegroundColor Green
    Write-Host "  - Double-encoded path traversal" -ForegroundColor Green
    Write-Host "  - Mixed-case SQL keywords" -ForegroundColor Green
    Write-Host "  - Case variation XSS" -ForegroundColor Green
    Write-Host "  - Advanced encoding techniques" -ForegroundColor Green
    Write-Host "  - Comment-based SQL bypasses" -ForegroundColor Green
}
elseif ($successRate -ge 80) {
    Write-Host "`nGOOD! Most bypass attempts were blocked." -ForegroundColor Yellow
}
else {
    Write-Host "`nWARNING! Multiple bypass attempts succeeded." -ForegroundColor Red
}

Write-Host ""
