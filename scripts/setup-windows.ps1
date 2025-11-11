<#
PowerShell helper for Windows developers to prepare environment for AppShield.
- Detects Node, npm, pnpm
- If Chocolatey is available, offers to install Node and pnpm
- Prints step-by-step guidance
#>

function Write-Info($msg) { Write-Host "[INFO] $msg" -ForegroundColor Cyan }
function Write-Warn($msg) { Write-Host "[WARN] $msg" -ForegroundColor Yellow }
function Write-Err($msg) { Write-Host "[ERROR] $msg" -ForegroundColor Red }

Write-Info "Checking environment..."

$node = Get-Command node -ErrorAction SilentlyContinue
$npm = Get-Command npm -ErrorAction SilentlyContinue
$pnpm = Get-Command pnpm -ErrorAction SilentlyContinue
$choco = Get-Command choco -ErrorAction SilentlyContinue

if ($node) { Write-Info "node: $($node.Path) -> $(node -v)" } else { Write-Warn "node not found" }
if ($npm) { Write-Info "npm: $($npm.Path) -> $(npm -v)" } else { Write-Warn "npm not found" }
if ($pnpm) { Write-Info "pnpm: $($pnpm.Path) -> $(pnpm -v)" } else { Write-Warn "pnpm not found" }

Write-Host "";

if (-not $node) {
  if ($choco) {
    Write-Info "Chocolatey detected. You can install Node.js via Chocolatey."
    Write-Host "Run (as Admin): choco install nodejs-lts -y" -ForegroundColor Green
  } else {
    Write-Info "No Chocolatey detected. Please download Node.js from https://nodejs.org/ and install LTS."
  }
}

if ($node -and -not $pnpm) {
  if ($npm) {
    Write-Info "You can install pnpm globally now: npm install -g pnpm"
    Write-Host "Run: npm install -g pnpm" -ForegroundColor Green
  } else {
    Write-Warn "npm not found even though node exists. Ensure Node installer installed npm." 
  }
}

Write-Host "";
Write-Info "After installing Node and pnpm, run the following commands in project root:";
Write-Host "pnpm install -w" -ForegroundColor Green
Write-Host "pnpm db:migrate" -ForegroundColor Green
Write-Host "pnpm db:seed" -ForegroundColor Green
Write-Host "pnpm dev:vuln  # start vuln app (term 1)" -ForegroundColor Green
Write-Host "pnpm dev:proxy # start WAF proxy (term 2)" -ForegroundColor Green
Write-Host "pnpm test      # run tests (optional)" -ForegroundColor Green

Write-Info "Script complete."