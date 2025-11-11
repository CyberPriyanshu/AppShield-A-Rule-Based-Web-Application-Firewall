# PowerShell script to run all tests in the AppShield WAF monorepo
# Usage: .\run_waf_tests.ps1

$ErrorActionPreference = "Continue"
$exitCode = 0

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "AppShield WAF - Full Test Suite" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Install dependencies
Write-Host "[1/4] Installing dependencies..." -ForegroundColor Yellow
npm ci
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    $exitCode = 1
} else {
    Write-Host "✓ Dependencies installed successfully" -ForegroundColor Green
}
Write-Host ""

# Step 2: Run unit tests
Write-Host "[2/4] Running unit tests..." -ForegroundColor Yellow
npm run test
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ Unit tests failed" -ForegroundColor Red
    $exitCode = 1
} else {
    Write-Host "✓ Unit tests passed" -ForegroundColor Green
}
Write-Host ""

# Step 3: Run integration tests (in tests workspace)
Write-Host "[3/4] Running integration tests..." -ForegroundColor Yellow
Push-Location -Path (Join-Path $PSScriptRoot "..\tests")
try {
    npm run test:integration
    if ($LASTEXITCODE -ne 0) {
        Write-Host "✗ Integration tests failed" -ForegroundColor Red
        $exitCode = 1
    } else {
        Write-Host "✓ Integration tests passed" -ForegroundColor Green
    }
} finally {
    Pop-Location
}
Write-Host ""

# Step 4: Run E2E tests
Write-Host "[4/4] Running E2E tests (Playwright)..." -ForegroundColor Yellow
npm run test:e2e
if ($LASTEXITCODE -ne 0) {
    Write-Host "✗ E2E tests failed" -ForegroundColor Red
    $exitCode = 1
} else {
    Write-Host "✓ E2E tests passed" -ForegroundColor Green
}
Write-Host ""

# Summary
Write-Host "=====================================" -ForegroundColor Cyan
if ($exitCode -eq 0) {
    Write-Host "✓ All tests passed successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Some tests failed. Check output above." -ForegroundColor Red
}
Write-Host "=====================================" -ForegroundColor Cyan

exit $exitCode
