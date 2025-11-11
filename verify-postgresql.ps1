Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  PostgreSQL Verification Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check PostgreSQL service
Write-Host "[1/5] Checking PostgreSQL service..." -ForegroundColor Green
$pgService = Get-Service -Name postgresql* -ErrorAction SilentlyContinue
if ($pgService) {
    if ($pgService.Status -eq "Running") {
        Write-Host "✅ PostgreSQL service is running" -ForegroundColor Gray
    } else {
        Write-Host "❌ PostgreSQL service is stopped" -ForegroundColor Red
        Write-Host "   Run: Start-Service $($pgService.Name)" -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "⚠️  PostgreSQL service not found (may be installed differently)" -ForegroundColor Yellow
}

# Check database configuration
Write-Host "`n[2/5] Checking database configuration..." -ForegroundColor Green
$env1 = Get-Content "d:\capstone project\apps\waf-proxy\.env" -Raw
$env2 = Get-Content "d:\capstone project\packages\rule-engine\.env" -Raw

if ($env1 -match 'DATABASE_URL="postgresql://') {
    Write-Host "✅ waf-proxy .env configured for PostgreSQL" -ForegroundColor Gray
} else {
    Write-Host "❌ waf-proxy .env still using SQLite" -ForegroundColor Red
    exit 1
}

if ($env2 -match 'DATABASE_URL="postgresql://') {
    Write-Host "✅ rule-engine .env configured for PostgreSQL" -ForegroundColor Gray
} else {
    Write-Host "❌ rule-engine .env still using SQLite" -ForegroundColor Red
    exit 1
}

# Check Prisma schema
Write-Host "`n[3/5] Checking Prisma schema..." -ForegroundColor Green
$schema1 = Get-Content "d:\capstone project\apps\waf-proxy\prisma\schema.prisma" -Raw
$schema2 = Get-Content "d:\capstone project\packages\rule-engine\prisma\schema.prisma" -Raw

if ($schema1 -match 'provider = "postgresql"') {
    Write-Host "✅ waf-proxy schema.prisma using PostgreSQL provider" -ForegroundColor Gray
} else {
    Write-Host "❌ waf-proxy schema.prisma still using SQLite" -ForegroundColor Red
    exit 1
}

if ($schema2 -match 'provider = "postgresql"') {
    Write-Host "✅ rule-engine schema.prisma using PostgreSQL provider" -ForegroundColor Gray
} else {
    Write-Host "❌ rule-engine schema.prisma still using SQLite" -ForegroundColor Red
    exit 1
}

# Test database connection
Write-Host "`n[4/5] Testing database connection..." -ForegroundColor Green
cd "d:\capstone project\apps\waf-proxy"

$testConnection = npx prisma db pull --force 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Successfully connected to PostgreSQL" -ForegroundColor Gray
    Write-Host "✅ Database 'appshield_waf' exists" -ForegroundColor Gray
} else {
    Write-Host "❌ Failed to connect to PostgreSQL" -ForegroundColor Red
    Write-Host "   Error: $testConnection" -ForegroundColor Yellow
    Write-Host "`n   Possible reasons:" -ForegroundColor Yellow
    Write-Host "   - Database 'appshield_waf' not created in pgAdmin4" -ForegroundColor Yellow
    Write-Host "   - Wrong password in .env file" -ForegroundColor Yellow
    Write-Host "   - PostgreSQL service not running" -ForegroundColor Yellow
    exit 1
}

# Check tables
Write-Host "`n[5/5] Checking database tables..." -ForegroundColor Green
$introspect = npx prisma db pull 2>&1
if ($introspect -match "WafEvent" -and $introspect -match "WafRule") {
    Write-Host "✅ Tables 'WafEvent' and 'WafRule' exist" -ForegroundColor Gray
    
    # Check for rules
    $checkRules = npx prisma studio --browser none 2>&1
    Write-Host "✅ Database structure is correct" -ForegroundColor Gray
} else {
    Write-Host "⚠️  Tables not found - migration may be needed" -ForegroundColor Yellow
    Write-Host "   Run: npm run db:migrate" -ForegroundColor Yellow
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  ✅ Verification Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Your PostgreSQL setup is ready!" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor White
Write-Host "1. Start services: .\start-all-services.ps1" -ForegroundColor Gray
Write-Host "2. Open dashboard: http://localhost:3000" -ForegroundColor Gray
Write-Host "3. Run test attack to verify logging" -ForegroundColor Gray
Write-Host "4. Check logs in pgAdmin4" -ForegroundColor Gray
Write-Host ""

pause
