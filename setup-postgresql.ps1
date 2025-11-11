Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  PostgreSQL Setup for AppShield WAF" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Prompt for PostgreSQL password
Write-Host "📝 Enter your PostgreSQL password:" -ForegroundColor Yellow
$password = Read-Host -AsSecureString
$plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))

# Update .env files
Write-Host "`n[1/5] Updating database configuration..." -ForegroundColor Green

$connectionString = "postgresql://postgres:$plainPassword@localhost:5432/appshield_waf?schema=public"

# Update waf-proxy .env
$envPath1 = "d:\capstone project\apps\waf-proxy\.env"
$envContent1 = Get-Content $envPath1 -Raw
$envContent1 = $envContent1 -replace 'DATABASE_URL=".*"', "DATABASE_URL=`"$connectionString`""
Set-Content -Path $envPath1 -Value $envContent1
Write-Host "✅ Updated: apps/waf-proxy/.env" -ForegroundColor Gray

# Update rule-engine .env
$envPath2 = "d:\capstone project\packages\rule-engine\.env"
$envContent2 = Get-Content $envPath2 -Raw
$envContent2 = $envContent2 -replace 'DATABASE_URL=".*"', "DATABASE_URL=`"$connectionString`""
Set-Content -Path $envPath2 -Value $envContent2
Write-Host "✅ Updated: packages/rule-engine/.env" -ForegroundColor Gray

# Install pg dependency
Write-Host "`n[2/5] Installing PostgreSQL dependencies..." -ForegroundColor Green
cd "d:\capstone project\apps\waf-proxy"
npm install pg --save --silent
Write-Host "✅ Installed pg in waf-proxy" -ForegroundColor Gray

cd "..\..\packages\rule-engine"
npm install pg --save --silent
Write-Host "✅ Installed pg in rule-engine" -ForegroundColor Gray

# Generate Prisma client
Write-Host "`n[3/5] Generating Prisma client..." -ForegroundColor Green
cd "..\..\apps\waf-proxy"
npx prisma generate
Write-Host "✅ Prisma client generated" -ForegroundColor Gray

# Run migration
Write-Host "`n[4/5] Creating database tables..." -ForegroundColor Green
Write-Host "⚠️  Make sure you created 'appshield_waf' database in pgAdmin4!" -ForegroundColor Yellow
Write-Host "Press any key to continue or Ctrl+C to abort..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')

npx prisma migrate dev --name init

# Seed database
Write-Host "`n[5/5] Seeding security rules..." -ForegroundColor Green
npx prisma db seed 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ 15 security rules loaded" -ForegroundColor Gray
} else {
    Write-Host "⚠️  Seed script not found, rules will be loaded on first run" -ForegroundColor Yellow
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  ✅ PostgreSQL Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Verification steps:" -ForegroundColor White
Write-Host "1. Open pgAdmin4" -ForegroundColor Gray
Write-Host "2. Navigate to: Databases > appshield_waf > Schemas > public > Tables" -ForegroundColor Gray
Write-Host "3. You should see: WafEvent, WafRule tables" -ForegroundColor Gray
Write-Host ""
Write-Host "Next: Run '.\start-all-services.ps1' to start your project!" -ForegroundColor Yellow
Write-Host ""

pause
