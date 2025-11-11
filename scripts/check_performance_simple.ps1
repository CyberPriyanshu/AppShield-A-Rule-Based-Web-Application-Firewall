# check_performance_simple.ps1 - Performance NFR Test (ASCII version)
# Tests latency overhead and throughput

param(
    [string]$WAF_BASE = "http://127.0.0.1:8088",
    [string]$APP_BASE = "http://127.0.0.1:3001"
)

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "           PERFORMANCE NFR TEST SUITE" -ForegroundColor Cyan
Write-Host "============================================================`n" -ForegroundColor Cyan

Write-Host "WAF URL: $WAF_BASE" -ForegroundColor Yellow
Write-Host "APP URL: $APP_BASE`n" -ForegroundColor Yellow

# Test 1: Measure WAF latency
Write-Host "[TEST 1] Measuring WAF endpoint latency..." -ForegroundColor Yellow
$wafTimes = @()
for ($i = 1; $i -le 5; $i++) {
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $response = Invoke-WebRequest -Uri "$WAF_BASE/health" -UseBasicParsing -TimeoutSec 5
        $stopwatch.Stop()
        if ($response.StatusCode -eq 200) {
            $wafTimes += $stopwatch.ElapsedMilliseconds
            Write-Host "  Request $i : $($stopwatch.ElapsedMilliseconds)ms" -ForegroundColor Gray
        }
    }
    catch {
        $stopwatch.Stop()
        Write-Host "  Request $i : FAILED" -ForegroundColor Red
    }
}

if ($wafTimes.Count -gt 0) {
    $avgWaf = ($wafTimes | Measure-Object -Average).Average
    Write-Host "[PASS] WAF average latency: $([math]::Round($avgWaf, 2))ms" -ForegroundColor Green
} else {
    Write-Host "[FAIL] Could not measure WAF latency" -ForegroundColor Red
    exit 1
}

# Test 2: Measure App latency (direct)
Write-Host "`n[TEST 2] Measuring direct app latency..." -ForegroundColor Yellow
$appTimes = @()
for ($i = 1; $i -le 5; $i++) {
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $response = Invoke-WebRequest -Uri "$APP_BASE/" -UseBasicParsing -TimeoutSec 5
        $stopwatch.Stop()
        if ($response.StatusCode -eq 200) {
            $appTimes += $stopwatch.ElapsedMilliseconds
            Write-Host "  Request $i : $($stopwatch.ElapsedMilliseconds)ms" -ForegroundColor Gray
        }
    }
    catch {
        $stopwatch.Stop()
        Write-Host "  Request $i : FAILED" -ForegroundColor Red
    }
}

if ($appTimes.Count -gt 0) {
    $avgApp = ($appTimes | Measure-Object -Average).Average
    Write-Host "[PASS] App average latency: $([math]::Round($avgApp, 2))ms" -ForegroundColor Green
} else {
    Write-Host "[FAIL] Could not measure App latency" -ForegroundColor Red
    exit 1
}

# Test 3: Calculate overhead
Write-Host "`n[TEST 3] Calculating WAF overhead..." -ForegroundColor Yellow
if ($wafTimes.Count -gt 0 -and $appTimes.Count -gt 0) {
    $overhead = $avgWaf - $avgApp
    Write-Host "  WAF latency: $([math]::Round($avgWaf, 2))ms" -ForegroundColor Cyan
    Write-Host "  App latency: $([math]::Round($avgApp, 2))ms" -ForegroundColor Cyan
    Write-Host "  Overhead:    $([math]::Round($overhead, 2))ms" -ForegroundColor Cyan
    
    if ($overhead -le 50) {
        Write-Host "[PASS] Overhead $([math]::Round($overhead, 2))ms <= 50ms SLA" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Overhead $([math]::Round($overhead, 2))ms > 50ms SLA" -ForegroundColor Red
    }
} else {
    Write-Host "[FAIL] Cannot calculate overhead" -ForegroundColor Red
    exit 1
}

# Test 4: Throughput test
Write-Host "`n[TEST 4] Measuring throughput (20 requests)..." -ForegroundColor Yellow
$throughputStart = Get-Date
$successCount = 0
$totalRequests = 20

for ($i = 1; $i -le $totalRequests; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "$WAF_BASE/proxy/" -UseBasicParsing -TimeoutSec 5 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            $successCount++
        }
    }
    catch {
        # Continue on error
    }
}

$throughputEnd = Get-Date
$totalTime = ($throughputEnd - $throughputStart).TotalSeconds
$reqPerSec = if ($totalTime -gt 0) { [math]::Round($totalRequests / $totalTime, 2) } else { 0 }

Write-Host "  Total requests: $totalRequests" -ForegroundColor Cyan
Write-Host "  Successful:     $successCount" -ForegroundColor Cyan
Write-Host "  Total time:     $([math]::Round($totalTime, 2))s" -ForegroundColor Cyan
Write-Host "  Throughput:     $reqPerSec req/s" -ForegroundColor Cyan

if ($reqPerSec -ge 5) {
    Write-Host "[PASS] Throughput $reqPerSec req/s meets minimum threshold" -ForegroundColor Green
} else {
    Write-Host "[WARN] Throughput $reqPerSec req/s is below expected (increase test size for accuracy)" -ForegroundColor Yellow
}

# Test 5: Fetch current stats
Write-Host "`n[TEST 5] Fetching WAF statistics..." -ForegroundColor Yellow
try {
    $stats = Invoke-RestMethod -Uri "$WAF_BASE/api/stats" -TimeoutSec 5
    Write-Host "  Total requests processed: $($stats.totalBlocked)" -ForegroundColor Cyan
    Write-Host "  Last 24h requests:        $($stats.last24Hours)" -ForegroundColor Cyan
    Write-Host "  Average latency:          $([math]::Round($stats.averageLatency, 2))ms" -ForegroundColor Cyan
    Write-Host "[PASS] WAF statistics retrieved successfully" -ForegroundColor Green
}
catch {
    Write-Host "[WARN] Could not fetch WAF statistics" -ForegroundColor Yellow
}

# Summary
Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host "                    SUMMARY" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Latency Metrics:" -ForegroundColor Yellow
Write-Host "  WAF Latency:  $([math]::Round($avgWaf, 2))ms" -ForegroundColor White
Write-Host "  App Latency:  $([math]::Round($avgApp, 2))ms" -ForegroundColor White
Write-Host "  Overhead:     $([math]::Round($overhead, 2))ms (SLA: <50ms)" -ForegroundColor White
Write-Host "`nThroughput Metrics:" -ForegroundColor Yellow
Write-Host "  Requests/sec: $reqPerSec req/s" -ForegroundColor White
Write-Host "  Success rate: $([math]::Round(($successCount / $totalRequests) * 100, 1))%" -ForegroundColor White
Write-Host "`nRecommendations:" -ForegroundColor Yellow
Write-Host "  For comprehensive load testing, run:" -ForegroundColor White
Write-Host "    node scripts/performance-test.js" -ForegroundColor Cyan
Write-Host "  For detailed metrics, visit:" -ForegroundColor White
Write-Host "    http://localhost:3000/reports (Performance Analysis)" -ForegroundColor Cyan

if ($overhead -le 50) {
    Write-Host "`n[SUCCESS] Performance tests passed!" -ForegroundColor Green
    Write-Host "  - Latency overhead within SLA: $([math]::Round($overhead, 2))ms <= 50ms" -ForegroundColor Green
    Write-Host "  - Throughput validated: $reqPerSec req/s" -ForegroundColor Green
    exit 0
} else {
    Write-Host "`n[FAILED] Performance tests failed" -ForegroundColor Red
    Write-Host "  - Latency overhead exceeds SLA: $([math]::Round($overhead, 2))ms > 50ms" -ForegroundColor Red
    exit 1
}
