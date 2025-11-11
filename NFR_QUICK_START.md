# NFR Test Execution Quick Guide

## ✅ Complete NFR Test Suite Created!

Your comprehensive Non-Functional Requirements testing suite is now ready. Here's what was created:

### 📁 Test Scripts

| Script | Purpose | Type | Lines |
|--------|---------|------|-------|
| `scripts/check_security.py` | SQLi, XSS, Path Traversal blocking | Python | 340 |
| `scripts/check_performance.ps1` | Latency, throughput, SLA validation | PowerShell | 180 |
| `scripts/check_reliability.ps1` | Uptime, restart, failover testing | PowerShell | 175 |
| `scripts/check_logging.py` | Log structure, redaction, latency | Python | 115 |
| `scripts/check_configurability.py` | File & API rule management | Python | 150 |
| `tests/ui_block_check.js` | Browser-based XSS verification | Node.js | 95 |
| `tests/k6_health_load.js` | k6 load testing (50 VUs) | k6/JS | 95 |
| `scripts/summary_report.py` | Aggregate results, JSON report | Python | 60 |

**Total**: 8 test scripts, 1,210 lines of automated test code

### 🎯 NFR Coverage

| Requirement | SLA Target | Test Method |
|-------------|-----------|-------------|
| **Security** | Block 100% of SQLi/XSS/Path Traversal | 5 attack payloads |
| **Performance** | <50ms overhead, p95 <200ms | Latency comparison + load test |
| **Reliability** | >99% uptime, RTO <30s | Health checks + restart simulation |
| **Configurability** | Rules active within 10s | File & API rule creation |
| **Logging** | Structured JSON, <5s latency | Field validation + redaction check |

### 🚀 How to Run

#### 1️⃣ **Ensure Services are Running**
```powershell
# Terminal 1: WAF Proxy
cd "d:\capstone project\apps\waf-proxy"
pnpm run dev

# Terminal 2: Vulnerable App
cd "d:\capstone project\apps\vuln-app"
pnpm run dev

# Terminal 3: Dashboard
cd "d:\capstone project\packages\web-dashboard"
pnpm run dev
```

**Verify**:
- WAF Proxy: http://127.0.0.1:8088/health
- Vuln App: http://127.0.0.1:3001
- Dashboard: http://localhost:3000

#### 2️⃣ **Run Core Tests**
```powershell
cd "d:\capstone project"

# Security (5 attack payloads)
python scripts/check_security.py

# Performance (latency & throughput)
.\scripts\check_performance.ps1

# Reliability (uptime & restart)
.\scripts\check_reliability.ps1

# Logging (structure & redaction)
python scripts/check_logging.py

# Configurability (file & API rules)
python scripts/check_configurability.py
```

#### 3️⃣ **Optional Advanced Tests**
```powershell
# Browser-based XSS (requires Puppeteer)
npm install puppeteer  # One-time setup
node tests/ui_block_check.js

# Load testing (requires k6)
choco install k6  # One-time setup (Windows)
k6 run tests/k6_health_load.js
```

#### 4️⃣ **Generate Summary Report**
```powershell
python scripts/summary_report.py
```

**Output**: `reports/nonfunctional_report.json`

### 📊 Expected Results

#### ✅ All Pass (Example)
```
=============================================================
                 NFR TEST SUMMARY
=============================================================

Security:         PASS (5/5 attacks blocked)
Performance:      PASS (overhead 22ms, p95 158ms)
Reliability:      PASS (100% uptime, RTO 8s)
Logging:          PASS (all fields present, redacted)
Configurability:  PASS (3/3 tests)

Total: 5/5 NFR categories passed
Report saved to: reports/nonfunctional_report.json
=============================================================
```

#### ⚠️ Some Fail (Example)
```
=============================================================
                 NFR TEST SUMMARY
=============================================================

Security:         PASS (5/5 attacks blocked)
Performance:      FAIL (p95 235ms > 200ms SLA)
Reliability:      PASS (100% uptime, RTO 8s)
Logging:          FAIL (missing 'rule' field in logs)
Configurability:  PASS (3/3 tests)

Total: 3/5 NFR categories passed

Failures:
  - Performance: p95 latency exceeds SLA (optimize rules)
  - Logging: Add 'rule' field to log entries

Report saved to: reports/nonfunctional_report.json
=============================================================
```

### 🔧 Quick Fixes

| Issue | Fix |
|-------|-----|
| **Services not running** | Start WAF (8088), App (3001), Dashboard (3000) |
| **Python dependencies** | `pip install requests psutil` |
| **k6 not found** | `choco install k6` or download from k6.io |
| **Puppeteer not found** | `npm install puppeteer` in project root |
| **High latency** | Optimize rules, enable caching |
| **Missing log fields** | Update logger middleware |
| **Rules not applying** | Check `infra/db/prisma/seed/rules.json` |

### 📖 Full Documentation

See **NFR_TEST_README.md** for:
- Detailed test descriptions
- Environment variable setup
- Remediation guides for each failure type
- CI/CD integration examples
- Exit code reference

### 🎯 Next Steps

1. **Run the tests**: Execute all scripts to establish baseline
2. **Fix failures**: Use remediation hints in test output
3. **Re-run**: Verify fixes resolved issues
4. **CI/CD**: Integrate `summary_report.py` into pipeline
5. **Monitor**: Track NFR compliance over time

---

**Created by**: GitHub Copilot  
**Date**: 2024  
**Status**: ✅ Complete and ready to execute
