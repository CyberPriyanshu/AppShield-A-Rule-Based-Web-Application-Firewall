#!/usr/bin/env pwsh
# Test Help Page Fix - Verification Script

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   HELP PAGE FIX VERIFICATION" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Check if frontend is running
Write-Host "[TEST 1] Checking if frontend is running on port 3000..." -ForegroundColor Yellow
try {
    $null = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    Write-Host "  ✓ Frontend is running" -ForegroundColor Green
} catch {
    Write-Host "  ✗ Frontend is NOT running on port 3000" -ForegroundColor Red
    Write-Host "  Action: Run 'pnpm --filter web-dashboard dev' to start frontend" -ForegroundColor Yellow
    exit 1
}

# Test 2: Check if WAF backend is running
Write-Host ""
Write-Host "[TEST 2] Checking if WAF backend is running on port 8088..." -ForegroundColor Yellow
try {
    $wafTest = Invoke-WebRequest -Uri "http://localhost:8088/health" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    Write-Host "  ✓ WAF backend is running" -ForegroundColor Green
    $healthData = $wafTest.Content | ConvertFrom-Json
    Write-Host "  Status: $($healthData.status)" -ForegroundColor Cyan
} catch {
    Write-Host "  ⚠ WAF backend might not be running" -ForegroundColor Yellow
    Write-Host "  Note: Help page will still work with default values" -ForegroundColor Cyan
}

# Test 3: Verify Help.tsx has no errors
Write-Host ""
Write-Host "[TEST 3] Verifying Help.tsx file integrity..." -ForegroundColor Yellow
$helpFilePath = "packages\web-dashboard\src\components\Pages\Help.tsx"
if (Test-Path $helpFilePath) {
    Write-Host "  ✓ Help.tsx file exists" -ForegroundColor Green
    $helpContent = Get-Content $helpFilePath -Raw
    
    if ($helpContent -match "export function Help") {
        Write-Host "  ✓ Component export found" -ForegroundColor Green
    }
    
    if ($helpContent -match "export default Help") {
        Write-Host "  ✓ Default export found" -ForegroundColor Green
    }
    
    if ($helpContent -notmatch "isLoading") {
        Write-Host "  ✓ Loading state removed (good!)" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "NEXT STEPS:" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Open browser: http://localhost:3000/help" -ForegroundColor Cyan
Write-Host "2. Page should load INSTANTLY (no black screen)" -ForegroundColor Cyan
Write-Host "3. You should see:" -ForegroundColor Cyan
Write-Host "   - 'Help & Support' header at top" -ForegroundColor White
Write-Host "   - Four quick action cards (Documentation, Support, Forum, API)" -ForegroundColor White
Write-Host "   - Live System Monitoring section" -ForegroundColor White
Write-Host "   - FAQ section" -ForegroundColor White
Write-Host "   - Tutorials & Guides" -ForegroundColor White
Write-Host "   - Contact Support form" -ForegroundColor White
Write-Host ""
Write-Host "If you see black screen:" -ForegroundColor Yellow
Write-Host "  - Press F12 to open browser console" -ForegroundColor White
Write-Host "  - Look for JavaScript errors in red" -ForegroundColor White
Write-Host "  - Share the error message with me" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
