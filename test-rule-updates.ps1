# Test Rule Update Functionality
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "RULE UPDATE FUNCTIONALITY TEST" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$baseUrl = "http://localhost:8088"
$headers = @{ "Content-Type" = "application/json" }

# Test 1: Get current rules
Write-Host "`nTEST 1: Fetching Current Rules" -ForegroundColor Yellow
try {
    $rules = Invoke-RestMethod -Uri "$baseUrl/api/rules" -Method GET -Headers $headers
    $commandRule = $rules | Where-Object { $_.id -eq "command-injection" }
    Write-Host "Current action: $($commandRule.action)" -ForegroundColor Green
} catch {
    Write-Host "FAILED: $_" -ForegroundColor Red
    exit 1
}

# Test 2: Update to 'log' action
Write-Host "`nTEST 2: Updating to 'log' action" -ForegroundColor Yellow
$updatePayload = @{ action = "log" } | ConvertTo-Json
try {
    $updated = Invoke-RestMethod -Uri "$baseUrl/api/rules/command-injection" -Method PUT -Headers $headers -Body $updatePayload
    Write-Host "Updated action: $($updated.action)" -ForegroundColor Green
} catch {
    Write-Host "FAILED: $_" -ForegroundColor Red
    exit 1
}

# Test 3: Verify attack is allowed (log action should allow through)
Write-Host "`nTEST 3: Testing attack with 'log' action (should allow)" -ForegroundColor Yellow
Start-Sleep -Seconds 1
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/proxy/search?q=test;ls" -Method GET -ErrorAction SilentlyContinue
    Write-Host "Status: $($response.StatusCode) - PASSED (attack allowed)" -ForegroundColor Green
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    Write-Host "Status: $status - FAILED (should be 200)" -ForegroundColor Red
}

# Test 4: Update to 'block' action
Write-Host "`nTEST 4: Updating to 'block' action" -ForegroundColor Yellow
$updatePayload = @{ action = "block" } | ConvertTo-Json
try {
    $updated = Invoke-RestMethod -Uri "$baseUrl/api/rules/command-injection" -Method PUT -Headers $headers -Body $updatePayload
    Write-Host "Updated action: $($updated.action)" -ForegroundColor Green
} catch {
    Write-Host "FAILED: $_" -ForegroundColor Red
    exit 1
}

# Test 5: Verify attack is blocked
Write-Host "`nTEST 5: Testing attack with 'block' action (should block)" -ForegroundColor Yellow
Start-Sleep -Seconds 1
try {
    $response = Invoke-WebRequest -Uri "$baseUrl/proxy/search?q=test;ls" -Method GET -ErrorAction SilentlyContinue
    Write-Host "Status: $($response.StatusCode) - FAILED (should be 403)" -ForegroundColor Red
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    if ($status -eq 403) {
        Write-Host "Status: $status - PASSED (attack blocked)" -ForegroundColor Green
    } else {
        Write-Host "Status: $status - UNEXPECTED" -ForegroundColor Yellow
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "TEST COMPLETE" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
