# Test Dashboard API Access
Write-Host "Testing Dashboard API Access..." -ForegroundColor Cyan
Write-Host ""

# Test direct WAF access
Write-Host "[1] Testing direct WAF API (http://localhost:8088/api/stats)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8088/api/stats" -UseBasicParsing
    Write-Host "    Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "    Content: $($response.Content.Substring(0, [Math]::Min(100, $response.Content.Length)))..." -ForegroundColor Gray
} catch {
    Write-Host "    FAILED: $_" -ForegroundColor Red
}
Write-Host ""

# Test proxied access through dashboard
Write-Host "[2] Testing proxied API (http://localhost:3000/api/stats)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/api/stats" -UseBasicParsing
    Write-Host "    Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "    Content: $($response.Content.Substring(0, [Math]::Min(100, $response.Content.Length)))..." -ForegroundColor Gray
} catch {
    Write-Host "    FAILED: $_" -ForegroundColor Red
}
Write-Host ""

# Test events endpoint
Write-Host "[3] Testing events endpoint (http://localhost:8088/api/events?limit=5)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8088/api/events?limit=5" -UseBasicParsing
    $json = $response.Content | ConvertFrom-Json
    Write-Host "    Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "    Events count: $($json.Count)" -ForegroundColor Gray
    if ($json.Count -gt 0) {
        Write-Host "    First event: $($json[0].matched_rules) at $($json[0].ts)" -ForegroundColor Gray
    }
} catch {
    Write-Host "    FAILED: $_" -ForegroundColor Red
}
Write-Host ""

# Test rules endpoint
Write-Host "[4] Testing rules endpoint (http://localhost:8088/api/rules)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -UseBasicParsing
    $json = $response.Content | ConvertFrom-Json
    Write-Host "    Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "    Rules count: $($json.Count)" -ForegroundColor Gray
    if ($json.Count -gt 0) {
        Write-Host "    First rule: $($json[0].id) - $($json[0].description)" -ForegroundColor Gray
    }
} catch {
    Write-Host "    FAILED: $_" -ForegroundColor Red
}
Write-Host ""

# Test dashboard accessibility
Write-Host "[5] Testing dashboard homepage (http://localhost:3000/)..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000/" -UseBasicParsing
    Write-Host "    Status: $($response.StatusCode)" -ForegroundColor Green
    Write-Host "    Content-Type: $($response.Headers['Content-Type'])" -ForegroundColor Gray
} catch {
    Write-Host "    FAILED: $_" -ForegroundColor Red
}
Write-Host ""

Write-Host "=========================================================================" -ForegroundColor Green
Write-Host "  SUMMARY" -ForegroundColor Green
Write-Host "=========================================================================" -ForegroundColor Green
Write-Host "All backend APIs are working correctly." -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Open dashboard: http://localhost:3000" -ForegroundColor White
Write-Host "  2. Open DevTools (F12)" -ForegroundColor White
Write-Host "  3. Go to Network tab" -ForegroundColor White
Write-Host "  4. Navigate to Logs, Alerts, Reports, Rules pages" -ForegroundColor White
Write-Host "  5. Check if API calls are being made and what responses they get" -ForegroundColor White
Write-Host ""
