Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  SQLite Database Cleanup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "🗑️  Removing old SQLite database files..." -ForegroundColor Yellow
Write-Host ""

$sqliteFiles = @(
    "d:\capstone project\apps\waf-proxy\prisma\dev.db",
    "d:\capstone project\packages\rule-engine\prisma\dev.db",
    "d:\capstone project\infra\db\prisma\dev.db",
    "d:\capstone project\infra\db\dev.db"
)

$removedCount = 0

foreach ($file in $sqliteFiles) {
    if (Test-Path $file) {
        try {
            Remove-Item -Path $file -Force
            Write-Host "✅ Removed: $file" -ForegroundColor Green
            $removedCount++
        } catch {
            Write-Host "⚠️  Could not remove: $file" -ForegroundColor Yellow
            Write-Host "   Error: $_" -ForegroundColor Gray
        }
    } else {
        Write-Host "⏭️  Not found: $file" -ForegroundColor Gray
    }
}

# Also check for SQLite journal files
$journalFiles = Get-ChildItem -Path "d:\capstone project" -Recurse -Filter "*.db-journal" -ErrorAction SilentlyContinue

if ($journalFiles) {
    Write-Host ""
    Write-Host "🗑️  Removing SQLite journal files..." -ForegroundColor Yellow
    foreach ($file in $journalFiles) {
        try {
            Remove-Item -Path $file.FullName -Force
            Write-Host "✅ Removed: $($file.FullName)" -ForegroundColor Green
            $removedCount++
        } catch {
            Write-Host "⚠️  Could not remove: $($file.FullName)" -ForegroundColor Yellow
        }
    }
}

# Check for SQLite WAL files
$walFiles = Get-ChildItem -Path "d:\capstone project" -Recurse -Filter "*.db-wal" -ErrorAction SilentlyContinue

if ($walFiles) {
    Write-Host ""
    Write-Host "🗑️  Removing SQLite WAL files..." -ForegroundColor Yellow
    foreach ($file in $walFiles) {
        try {
            Remove-Item -Path $file.FullName -Force
            Write-Host "✅ Removed: $($file.FullName)" -ForegroundColor Green
            $removedCount++
        } catch {
            Write-Host "⚠️  Could not remove: $($file.FullName)" -ForegroundColor Yellow
        }
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ✅ Cleanup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Summary: Removed $removedCount SQLite file(s)" -ForegroundColor White
Write-Host ""
Write-Host "Your project is now using PostgreSQL exclusively!" -ForegroundColor Green
Write-Host "Database: appshield_waf (in pgAdmin4)" -ForegroundColor Gray
Write-Host ""

pause
