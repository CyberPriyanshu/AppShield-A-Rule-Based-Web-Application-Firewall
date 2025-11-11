# check_performance.ps1 - Performance NFR Validator
# Tests latency overhead and basic load characteristics

param(
    [string]$WAF_BASE = $(if ($env:WAF_BASE) { $env:WAF_BASE } else { "http://localhost:8088" }),
    [string]$APP_BASE = $(if ($env:APP_BASE) { $env:APP_BASE } else { "http://localhost:3001" }),
    [int]$SLA_LATENCY_MS = $(if ($env:SLA_LATENCY_MS) { [int]$env:SLA_LATENCY_MS } else { 50 }),
    [int]$SLA_P95_MS = $(if ($env:SLA_P95_MS) { [int]$env:SLA_P95_MS } else { 200 })
)

$ErrorActionPreference = "Stop"

function Write-Header {
    param([string]$Title)
    Write-Host "`n$('='*60)" -ForegroundColor Blue
    Write-Host $Title.PadLeft(($Title.Length + 60) / 2) -ForegroundColor Blue
    Write-Host "$('='*60)`n" -ForegroundColor Blue
}

function Write-Test {
    param(
        [string]$Name,
        [bool]$Passed,
        [string]$Details = ""
    )
    
    $status = if ($Passed) { "[PASS]" } else { "[FAIL]" }
    $color = if ($Passed) { "Green" } else { "Red" }
    
    Write-Host "$status - $Name" -ForegroundColor $color
    if ($Details) {
        Write-Host "       $Details" -ForegroundColor Gray
    }
}

function Measure-EndpointLatency {
    param(
        [string]$Url,
        [int]$Iterations = 10
    )
    
    $times = @()
    
    for ($i = 0; $i -lt $Iterations; $i++) {
        try {
            $start = Get-Date
            $null = Invoke-WebRequest -Uri "$Url/health" -TimeoutSec 5 -UseBasicParsing
            $end = Get-Date
            $elapsed = ($end - $start).TotalMilliseconds
            $times += $elapsed
        }
        catch {
            Write-Warning "Request $($i+1) failed: $_"
        }
    }
    
    if ($times.Count -eq 0) {
        return @{ avg = 0; p50 = 0; p95 = 0; p99 = 0; failed = $true }
    }
    
    $sorted = $times | Sort-Object
    $avg = ($times | Measure-Object -Average).Average
    $p50 = $sorted[[Math]::Floor($sorted.Count * 0.50)]
    $p95 = $sorted[[Math]::Floor($sorted.Count * 0.95)]
    $p99 = $sorted[[Math]::Floor($sorted.Count * 0.99)]
    
    return @{
        avg = [Math]::Round($avg, 2)
        p50 = [Math]::Round($p50, 2)
        p95 = [Math]::Round($p95, 2)
        p99 = [Math]::Round($p99, 2)
        min = [Math]::Round(($sorted | Measure-Object -Minimum).Minimum, 2)
        max = [Math]::Round(($sorted | Measure-Object -Maximum).Maximum, 2)
        failed = $false
    }
}

function Test-LatencyOverhead {
    Write-Host "`nMeasuring Latency Overhead (10 requests each)..." -ForegroundColor Yellow
    
    Write-Host "  Testing APP_BASE ($APP_BASE)..." -NoNewline
    $appMetrics = Measure-EndpointLatency -Url $APP_BASE
    if ($appMetrics.failed) {
        Write-Host " FAILED" -ForegroundColor Red
        return $false, "Cannot connect to APP_BASE"
    }
    Write-Host " Done" -ForegroundColor Green
    
    Write-Host "  Testing WAF_BASE ($WAF_BASE)..." -NoNewline
    $wafMetrics = Measure-EndpointLatency -Url $WAF_BASE
    if ($wafMetrics.failed) {
        Write-Host " FAILED" -ForegroundColor Red
        return $false, "Cannot connect to WAF_BASE"
    }
    Write-Host " Done" -ForegroundColor Green
    
    # Calculate overhead
    $overhead = $wafMetrics.avg - $appMetrics.avg
    
    Write-Host "`n  APP Direct - Avg: $($appMetrics.avg)ms, p95: $($appMetrics.p95)ms"
    Write-Host "  WAF Proxy  - Avg: $($wafMetrics.avg)ms, p95: $($wafMetrics.p95)ms"
    Write-Host "  Overhead   - $([Math]::Round($overhead, 2))ms (SLA: $SLA_LATENCY_MS ms)"
    
    $latencyPass = $overhead -le $SLA_LATENCY_MS
    $p95Pass = $wafMetrics.p95 -le $SLA_P95_MS
    
    $details = "Overhead: $([Math]::Round($overhead, 2))ms, WAF p95: $($wafMetrics.p95)ms"
    
    return ($latencyPass -and $p95Pass), $details
}

function Test-ThroughputBasic {
    Write-Host "`nTesting Basic Throughput (50 concurrent requests)..." -ForegroundColor Yellow
    
    $jobs = @()
    $successCount = 0
    $totalTime = Measure-Command {
        # Launch 50 concurrent requests
        for ($i = 0; $i -lt 50; $i++) {
            $jobs += Start-Job -ScriptBlock {
                param($url)
                try {
                    Invoke-WebRequest -Uri "$url/health" -TimeoutSec 5 -UseBasicParsing | Out-Null
                    return $true
                }
                catch {
                    return $false
                }
            } -ArgumentList $WAF_BASE
        }
        
        # Wait for all jobs
        $results = $jobs | Wait-Job | Receive-Job
        $successCount = ($results | Where-Object { $_ -eq $true }).Count
        
        # Cleanup
        $jobs | Remove-Job -Force
    }
    
    $throughput = [Math]::Round(50 / $totalTime.TotalSeconds, 2)
    $errorRate = [Math]::Round((50 - $successCount) / 50 * 100, 2)
    
    Write-Host "  Requests: 50, Success: $successCount, Time: $([Math]::Round($totalTime.TotalSeconds, 2))s"
    Write-Host "  Throughput: $throughput req/s, Error rate: $errorRate%"
    
    $passed = $errorRate -lt 5  # Allow up to 5% errors in basic test
    $details = "Throughput: $throughput req/s, Error rate: $errorRate%"
    
    return $passed, $details
}

# Main execution
Write-Header "PERFORMANCE NFR TESTS"

# Check if services are running
try {
    $null = Invoke-WebRequest -Uri "$WAF_BASE/health" -TimeoutSec 2 -UseBasicParsing
}
catch {
    Write-Host "? Cannot connect to WAF at $WAF_BASE" -ForegroundColor Red
    Write-Host "  Start WAF with: npm run dev" -ForegroundColor Yellow
    exit 2
}

$results = @()

# Test 1: Latency Overhead
$passed, $details = Test-LatencyOverhead
Write-Test -Name "Latency Overhead" -Passed $passed -Details $details
$results += $passed

# Test 2: Basic Throughput
$passed, $details = Test-ThroughputBasic
Write-Test -Name "Basic Throughput" -Passed $passed -Details $details
$results += $passed

# Summary
Write-Host "`n$('='*60)" -ForegroundColor Blue
$total = $results.Count
$passedCount = ($results | Where-Object { $_ }).Count
$failedCount = $total - $passedCount

if ($failedCount -eq 0) {
    Write-Host "? ALL TESTS PASSED ($passedCount/$total)" -ForegroundColor Green
    
    Write-Host "`n?? Remediation Hints (if tests fail):" -ForegroundColor Yellow
    Write-Host "  ? High latency: Reduce rule complexity, enable async logging"
    Write-Host "  ? Low throughput: Enable connection pooling, scale WAF instances"
    Write-Host "  ? High error rate: Check resource limits, optimize database queries"
    Write-Host "  ? Run k6 load test: k6 run tests/k6_health_load.js" -ForegroundColor Cyan
    
    exit 0
}
else {
    Write-Host "? TESTS FAILED ($passedCount/$total passed, $failedCount failed)" -ForegroundColor Red
    exit 1
}
