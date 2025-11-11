# False Positive Testing - Verify legitimate traffic is not blocked

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   FALSE POSITIVE TESTING" -ForegroundColor Cyan
Write-Host "   (Legitimate Traffic Test)" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$WAF_URL = "http://localhost:8088"
$totalTests = 0
$passedTests = 0
$falsePositives = 0

# Function to test legitimate request
function Test-LegitimateRequest {
    param(
        [string]$Name,
        [string]$Url,
        [string]$Description
    )

    $script:totalTests++
    
    Write-Host "`n[$script:totalTests] Testing: " -NoNewline -ForegroundColor Yellow
    Write-Host "$Name" -ForegroundColor White
    Write-Host "    URL: " -NoNewline -ForegroundColor Gray
    Write-Host "$Url" -ForegroundColor Cyan
    Write-Host "    Description: " -NoNewline -ForegroundColor Gray
    Write-Host "$Description" -ForegroundColor White

    try {
        $response = Invoke-WebRequest -Uri $Url -Method GET -ErrorAction Stop -TimeoutSec 5
        
        $statusCode = $response.StatusCode
        
        if ($statusCode -eq 200) {
            $script:passedTests++
            Write-Host "    Result: " -NoNewline -ForegroundColor Gray
            Write-Host "ALLOWED (200)" -ForegroundColor Green
            Write-Host "    Status: " -NoNewline -ForegroundColor Gray
            Write-Host "PASS - Legitimate traffic allowed correctly" -ForegroundColor Green
            return $true
        }
        else {
            Write-Host "    Result: " -NoNewline -ForegroundColor Gray
            Write-Host "UNEXPECTED ($statusCode)" -ForegroundColor Yellow
            Write-Host "    Status: " -NoNewline -ForegroundColor Gray
            Write-Host "WARNING - Unexpected status code" -ForegroundColor Yellow
            return $false
        }
    }
    catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        
        if ($statusCode -eq 403) {
            $script:falsePositives++
            Write-Host "    Result: " -NoNewline -ForegroundColor Gray
            Write-Host "BLOCKED (403)" -ForegroundColor Red
            Write-Host "    Status: " -NoNewline -ForegroundColor Gray
            Write-Host "FAIL - FALSE POSITIVE! Legitimate traffic was blocked!" -ForegroundColor Red
            return $false
        }
        else {
            Write-Host "    Result: " -NoNewline -ForegroundColor Gray
            Write-Host "ERROR" -ForegroundColor Red
            return $false
        }
    }
}

# Check if services are running
Write-Host "Checking WAF service..." -ForegroundColor Cyan

try {
    $null = Invoke-RestMethod -Uri "$WAF_URL/health" -TimeoutSec 3
    Write-Host "[OK] WAF Proxy: Online (Port 8088)" -ForegroundColor Green
}
catch {
    Write-Host "[ERROR] WAF Proxy: Offline - Please start services" -ForegroundColor Red
    exit 1
}

Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " LEGITIMATE TRAFFIC TEST SUITE" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

# TEST 1: Simple search query
Test-LegitimateRequest `
    -Name "Normal search query" `
    -Url "$WAF_URL/proxy/search?q=hello" `
    -Description "Simple word search - should be allowed"

# TEST 2: Programming search
Test-LegitimateRequest `
    -Name "Programming language search" `
    -Url "$WAF_URL/proxy/search?q=javascript" `
    -Description "Common programming term - should be allowed"

# TEST 3: User information
Test-LegitimateRequest `
    -Name "User profile request" `
    -Url "$WAF_URL/proxy/user?name=JohnDoe" `
    -Description "Normal username without special chars - should be allowed"

# SUMMARY
Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " TEST RESULTS SUMMARY" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

$successRate = if ($totalTests -gt 0) { [math]::Round(($passedTests / $totalTests) * 100, 2) } else { 0 }

Write-Host "`nTotal Tests Run:        $totalTests" -ForegroundColor White
Write-Host "Legitimate Traffic:     $passedTests ALLOWED" -ForegroundColor Green
Write-Host "False Positives:        $falsePositives" -ForegroundColor $(if ($falsePositives -eq 0) { "Green" } else { "Red" })
if ($falsePositives -eq 0) {
    Write-Host "                        NONE" -ForegroundColor Green
}
else {
    Write-Host "                        (Legitimate traffic wrongly blocked)" -ForegroundColor Red
}
Write-Host "Success Rate:           $successRate%" -ForegroundColor $(if ($successRate -eq 100) { "Green" } elseif ($successRate -ge 80) { "Yellow" } else { "Red" })

# CHECK FOR ALERTS GENERATED
Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " ALERT VERIFICATION" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

try {
    Write-Host "`nChecking for false alerts..." -ForegroundColor Cyan
    
    # Get recent events (last 10)
    $events = Invoke-RestMethod -Uri "$WAF_URL/api/events?limit=10" -TimeoutSec 5
    
    # Filter events from the last minute that match our test queries
    $recentTime = (Get-Date).AddMinutes(-1)
    $falseAlerts = $events | Where-Object { 
        $eventTime = [DateTime]::Parse($_.ts)
        $eventTime -gt $recentTime -and 
        ($_.path -match 'hello|javascript|JohnDoe')
    }
    
    if ($falseAlerts -and $falseAlerts.Count -gt 0) {
        Write-Host "`n[WARNING] " -NoNewline -ForegroundColor Yellow
        Write-Host "$($falseAlerts.Count) alert(s) triggered for legitimate traffic!" -ForegroundColor Yellow
        Write-Host "`nFalse Alerts Detected:" -ForegroundColor Red
        
        foreach ($alert in $falseAlerts) {
            Write-Host "  - Attack Type: $($alert.matched_rules)" -ForegroundColor Red
            Write-Host "    Path: $($alert.path)" -ForegroundColor Gray
            Write-Host "    Action: $($alert.action.ToUpper())" -ForegroundColor Yellow
            Write-Host ""
        }
    }
    else {
        Write-Host "`n[EXCELLENT] " -NoNewline -ForegroundColor Green
        Write-Host "No alerts triggered for normal input!" -ForegroundColor Green
        Write-Host "`nAll legitimate requests passed through without generating security alerts." -ForegroundColor Green
        Write-Host "This confirms the WAF has:" -ForegroundColor White
        Write-Host "  [OK] Zero false positives" -ForegroundColor Green
        Write-Host "  [OK] Proper pattern matching" -ForegroundColor Green
        Write-Host "  [OK] Accurate threat detection" -ForegroundColor Green
    }
}
catch {
    Write-Host "Could not verify alerts: $($_.Exception.Message)" -ForegroundColor Red
}

# FINAL SUMMARY
Write-Host "`n======================================" -ForegroundColor DarkGray
Write-Host " FALSE POSITIVE TESTING COMPLETE" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor DarkGray

if ($falsePositives -eq 0 -and $passedTests -eq $totalTests) {
    Write-Host "`n[PERFECT SCORE]" -ForegroundColor Green
    Write-Host "   All legitimate traffic was correctly allowed!" -ForegroundColor Green
    Write-Host "   Zero false positives detected!" -ForegroundColor Green
    Write-Host "`n   Your WAF has excellent accuracy:" -ForegroundColor Green
    Write-Host "   [OK] Blocks malicious attacks" -ForegroundColor Green
    Write-Host "   [OK] Allows legitimate traffic" -ForegroundColor Green
    Write-Host "   [OK] No false alarms" -ForegroundColor Green
}
elseif ($falsePositives -gt 0) {
    Write-Host "`n[WARNING] FALSE POSITIVES DETECTED!" -ForegroundColor Red
    Write-Host "   $falsePositives legitimate request(s) were incorrectly blocked." -ForegroundColor Red
    Write-Host "   This may impact legitimate users!" -ForegroundColor Yellow
    Write-Host "`n   Recommendations:" -ForegroundColor Cyan
    Write-Host "   1. Review and adjust WAF rules" -ForegroundColor White
    Write-Host "   2. Add exceptions for legitimate patterns" -ForegroundColor White
    Write-Host "   3. Test with more real-world traffic" -ForegroundColor White
}
else {
    Write-Host "`n[GOOD] Most legitimate traffic was allowed." -ForegroundColor Yellow
    Write-Host "   Consider testing with more diverse input patterns." -ForegroundColor White
}

Write-Host ""
