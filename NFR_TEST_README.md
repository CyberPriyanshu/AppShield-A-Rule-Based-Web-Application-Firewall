# Non-Functional Requirements (NFR) Testing Suite

## Overview
This test suite validates Security, Performance, Reliability, Configurability, and Logging requirements for the AppShield WAF project.

## Environment Setup

### Required Environment Variables
```bash
# Windows PowerShell
$env:WAF_BASE="http://localhost:8088"
$env:APP_BASE="http://localhost:3001"
$env:DASHBOARD_API="http://localhost:3000/api"
$env:WAF_LOG="./apps/waf-proxy/logs"
$env:SLA_LATENCY_MS="50"
$env:SLA_P95_MS="200"
$env:RTO_SECONDS="30"

# Linux/Mac Bash
export WAF_BASE="http://localhost:8088"
export APP_BASE="http://localhost:3001"
export DASHBOARD_API="http://localhost:3000/api"
export WAF_LOG="./apps/waf-proxy/logs"
export SLA_LATENCY_MS=50
export SLA_P95_MS=200
export RTO_SECONDS=30
```

## Prerequisites
1. **Services Running**: WAF Proxy (8088), Vulnerable App (3001), Dashboard (3000)
2. **Dependencies**:
   - Python 3.8+: `pip install requests psutil`
   - Node.js 18+: Already installed
   - k6 (optional): `choco install k6` or download from k6.io
   - PowerShell 5.1+ (Windows) or Bash (Linux/Mac)

## Quick Start - Run All Tests

### Windows PowerShell
```powershell
cd "d:\capstone project"

# Start all services first
.\scripts\start-all-services.ps1

# Run all NFR tests
python scripts\check_security.py
.\scripts\check_performance.ps1
.\scripts\check_reliability.ps1
python scripts\check_configurability.py
python scripts\check_logging.py

# Optional: Browser-based XSS test (requires Puppeteer)
node tests\ui_block_check.js

# Optional: Load testing (requires k6)
k6 run tests\k6_health_load.js

# Generate summary report
python scripts\summary_report.py
```

### Linux/Mac Bash
```bash
cd /path/to/capstone-project

# Start services
npm run dev:all

# Run all NFR tests
python3 scripts/check_security.py
bash scripts/check_performance.sh
bash scripts/check_reliability.sh
python3 scripts/check_configurability.py
python3 scripts/check_logging.py

# Optional: Browser-based XSS test (requires Puppeteer)
node tests/ui_block_check.js

# Optional: Load testing (requires k6)
k6 run tests/k6_health_load.js

# Generate summary report
python3 scripts/summary_report.py
```

# Generate summary report
python3 scripts/summary_report.py
```

## Individual Test Execution

### 1. Security Checks
**File**: `scripts/check_security.py`  
**Purpose**: Validates WAF blocks SQLi, XSS, Path Traversal attacks  
**Run**:
```bash
python scripts/check_security.py
```
**Expected Output**:
```
✓ SQLi blocked (403)
✓ XSS blocked (403)
✓ Path Traversal blocked (403)
✓ Encoded Path Traversal blocked (403)
✓ Log entries verified
PASS: 5/5 security checks
```

### 2. Performance Checks
**File**: `scripts/check_performance.ps1` or `.sh`  
**Purpose**: Measures latency overhead and load test performance  
**Run**:
```powershell
.\scripts\check_performance.ps1
```
**Expected Output**:
```
WAF latency overhead: 12ms (SLA: 50ms) ✓
p95 latency: 145ms (SLA: 200ms) ✓
Error rate: 0.02% (SLA: <1%) ✓
PASS: All performance checks
```

### 3. Load Testing (Optional - requires k6)
**File**: `tests/k6_health_load.js`  
**Run**:
```bash
k6 run tests/k6_health_load.js
```

### 4. Reliability Checks
**File**: `scripts/check_reliability.ps1` or `.sh`  
**Purpose**: Tests uptime, restart resilience, failover  
**Run**:
```powershell
.\scripts\check_reliability.ps1
```
**Expected Output**:
```
Health check success rate: 100% (Required: >99%) ✓
Restart recovery time: 8s (RTO: 30s) ✓
Failover handling: Clean 502 errors ✓
PASS: All reliability checks
```

### 5. Configurability Checks
**File**: `scripts/check_configurability.py`  
**Purpose**: Validates rule creation via file and API  
**Run**:
```bash
python scripts/check_configurability.py
```
**Expected Output**:
```
✓ File-based rule applied (10s)
✓ API-based rule created
✓ Custom rule blocks requests
PASS: 3/3 configurability checks
```

### 6. Logging Checks
**File**: `scripts/check_logging.py`  
**Purpose**: Verifies log structure, redaction, latency  
**Run**:
```bash
python scripts/check_logging.py
```
**Expected Output**:
```
✓ Log entry contains required fields
✓ Payload redaction working
✓ Log latency < 5s
PASS: All logging checks
```

### 7. UI XSS Check (Browser-based)
**File**: `tests/ui_block_check.js`  
**Purpose**: Validates XSS is blocked in browser UI  
**Run**:
```bash
node tests/ui_block_check.js
```

### 8. Summary Report
**File**: `scripts/summary_report.py`  
**Output**: `reports/nonfunctional_report.json`  
**Run**:
```bash
python scripts/summary_report.py
```

## Test Results Location
- **Console Output**: Real-time PASS/FAIL status
- **JSON Report**: `reports/nonfunctional_report.json`
- **Test Logs**: `reports/test_*.log`

## Common Issues & Remediation

### Security Tests Failing
- **SQLi not blocked**: Enable rule `sqli-001` in WAF config
- **XSS passing through**: Increase normalization, check rule `xss-001`
- **Path traversal working**: Enable encoded path detection

### Performance Tests Failing
- **High latency**: Reduce rule complexity, enable async logging, add caching
- **Load test errors**: Scale WAF instances, optimize database queries
- **p95 violations**: Profile slow rules, enable connection pooling

### Reliability Tests Failing
- **Health checks failing**: Check database connection, increase timeout
- **Slow restart**: Optimize startup scripts, reduce dependency loading
- **Failover crashes**: Add circuit breakers, improve error handling

### Configurability Tests Failing
- **Rules not applying**: Check file permissions, verify API authentication
- **Slow rule reload**: Implement hot-reload, reduce restart overhead

### Logging Tests Failing
- **Missing fields**: Update logging middleware, enable structured logging
- **No redaction**: Implement payload sanitization in logger
- **High latency**: Use async logging, optimize file writes

## Exit Codes
- **0**: All tests passed
- **1**: One or more tests failed
- **2**: Configuration error (missing env vars, services not running)

## CI/CD Integration
Add to your pipeline:
```yaml
- name: Run NFR Tests
  run: |
    python scripts/check_security.py
    python scripts/check_logging.py
    python scripts/summary_report.py
  continue-on-error: false
```

## Support
- **Issues**: File GitHub issue with test output and `nonfunctional_report.json`
- **Logs**: Include WAF logs from last 5 minutes: `tail -n 500 apps/waf-proxy/logs/*.log`
