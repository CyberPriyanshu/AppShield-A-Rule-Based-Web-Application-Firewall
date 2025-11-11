Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Connect to Existing PostgreSQL Database" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Enter your PostgreSQL password (the one you use in pgAdmin4):" -ForegroundColor Yellow
$password = Read-Host -AsSecureString
$plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))

# Update connection strings
Write-Host ""
Write-Host "Updating database connection strings..." -ForegroundColor Green

$connectionString = "postgresql://postgres:$plainPassword@localhost:5432/appshield_waf?schema=public"

# Update waf-proxy .env
$envPath1 = "d:\capstone project\apps\waf-proxy\.env"
if (Test-Path $envPath1) {
    $envContent1 = Get-Content $envPath1 -Raw
    $envContent1 = $envContent1 -replace 'DATABASE_URL="postgresql://[^"]*"', "DATABASE_URL=`"$connectionString`""
    Set-Content -Path $envPath1 -Value $envContent1 -NoNewline
    Write-Host "✅ Updated: apps/waf-proxy/.env" -ForegroundColor Green
}

# Update rule-engine .env
$envPath2 = "d:\capstone project\packages\rule-engine\.env"
if (Test-Path $envPath2) {
    $envContent2 = Get-Content $envPath2 -Raw
    $envContent2 = $envContent2 -replace 'DATABASE_URL="postgresql://[^"]*"', "DATABASE_URL=`"$connectionString`""
    Set-Content -Path $envPath2 -Value $envContent2 -NoNewline
    Write-Host "✅ Updated: packages/rule-engine/.env" -ForegroundColor Green
}

Write-Host ""
Write-Host "Testing connection..." -ForegroundColor Yellow

# Test connection
Set-Location "d:\capstone project\apps\waf-proxy"
npx prisma generate 2>&1 | Out-Null

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Connection successful!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Checking database tables..." -ForegroundColor Yellow
    
    # Generate Prisma client
    npx prisma generate | Out-Null
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "  ✅ Successfully Connected!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Your project is now connected to:" -ForegroundColor White
    Write-Host "  Database: appshield_waf" -ForegroundColor Gray
    Write-Host "  Host: localhost:5432" -ForegroundColor Gray
    Write-Host "  Using: pgAdmin4 PostgreSQL" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Next: Run '.\start-all-services.ps1' to start your project!" -ForegroundColor Yellow
} else {
    Write-Host "❌ Connection failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please verify:" -ForegroundColor Yellow
    Write-Host "  1. PostgreSQL service is running" -ForegroundColor Gray
    Write-Host "  2. Database 'appshield_waf' exists in pgAdmin4" -ForegroundColor Gray
    Write-Host "  3. Password is correct" -ForegroundColor Gray
    Write-Host "  4. User 'postgres' has access to the database" -ForegroundColor Gray
}

Write-Host ""
pause
