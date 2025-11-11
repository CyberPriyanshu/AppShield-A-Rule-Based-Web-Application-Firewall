# Pattern Matching Module - Test Commands

## ✅ WAF is WORKING! 
The Pattern Matching Module successfully detected and blocked SQL injection attempt with:
- **Rule ID**: `sql-injection-001`
- **Status Code**: `403 Forbidden`
- **Logged**: Security event with matched pattern details

---

## Test Commands for Pattern Matching Validation

### Prerequisites
Ensure all services are running:
```powershell
# Check if services are running
netstat -ano | Select-String ":3000|:3001|:8088" | Select-String "LISTENING"

# If not running, start them:
.\start-background.ps1
```

---

## 1️⃣ SQL Injection Tests

### PowerShell Commands

#### ❌ Test 1: Malicious SQL Injection (Should be BLOCKED)
```powershell
# Test classic SQL injection with OR 1=1
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/test?id=' OR 1=1 --" -UseBasicParsing
```
**Expected Response:**
- **Status Code**: `403 Forbidden`
- **Response Body**: 
  ```json
  {
    "error": "Request blocked by WAF",
    "ruleId": "sql-injection-001",
    "requestId": "<uuid>",
    "timestamp": "<iso-timestamp>"
  }
  ```

#### ❌ Test 2: SQL UNION Attack (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/users?id=1 UNION SELECT * FROM passwords" -UseBasicParsing
```
**Expected**: `403 Forbidden` with "Request blocked by WAF"

#### ❌ Test 3: SQL DROP TABLE Attack (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/data?query='; DROP TABLE users; --" -UseBasicParsing
```
**Expected**: `403 Forbidden` with "Request blocked by WAF"

#### ✅ Test 4: Safe Request (Should be ALLOWED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/health" -UseBasicParsing
```
**Expected**: 
- **Status Code**: `200 OK`
- **Response Body**: 
  ```json
  {
    "status": "ok",
    "db": "ok"
  }
  ```

---

### Bash/Git Bash Commands (on Windows)

#### ❌ Test 1: SQL Injection (Should be BLOCKED)
```bash
curl -i "http://127.0.0.1:8088/proxy/test?id=%27%20OR%201%3D1%20--"
```
**Note**: Use URL-encoded values: `'` = `%27`, space = `%20`, `=` = `%3D`

#### ❌ Test 2: UNION Attack (Should be BLOCKED)
```bash
curl -i "http://127.0.0.1:8088/proxy/api/users?id=1%20UNION%20SELECT%20*%20FROM%20passwords"
```

#### ✅ Test 3: Safe Request (Should be ALLOWED)
```bash
curl -i http://127.0.0.1:8088/proxy/health
```

---

## 2️⃣ XSS (Cross-Site Scripting) Tests

### PowerShell Commands

#### ❌ Test 1: Script Tag Injection (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/search?q=<script>alert('XSS')</script>" -UseBasicParsing
```
**Expected**: `403 Forbidden` with rule ID `xss-001` or similar

#### ❌ Test 2: Event Handler Injection (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/comment?text=<img src=x onerror=alert(1)>" -UseBasicParsing
```

#### ✅ Test 3: Safe HTML (Should be ALLOWED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/search?q=hello+world" -UseBasicParsing
```

---

## 3️⃣ Command Injection Tests

### PowerShell Commands

#### ❌ Test 1: Shell Command Injection (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/ping?host=google.com;whoami" -UseBasicParsing
```
**Expected**: `403 Forbidden` with rule ID `cmd-injection-001` or similar

#### ❌ Test 2: Pipe Command Injection (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/exec?cmd=ls | cat /etc/passwd" -UseBasicParsing
```

---

## 4️⃣ Path Traversal Tests

### PowerShell Commands

#### ❌ Test 1: Directory Traversal (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/file?path=../../etc/passwd" -UseBasicParsing
```

#### ❌ Test 2: Windows Path Traversal (Should be BLOCKED)
```powershell
Invoke-WebRequest -Uri "http://127.0.0.1:8088/proxy/api/download?file=..\..\..\..\windows\system32\config\sam" -UseBasicParsing
```

---

## 5️⃣ Verify Logs for Detection

### Check WAF Logs
```powershell
# View latest WAF logs
Get-Content "d:\capstone project\apps\waf-proxy\logs\appshield-2025-10-30.log" -Tail 50 | Select-String -Pattern "blocked|security"
```

**Expected Output**: Log entries showing:
- `"msg": "Request blocked by WAF rule <rule-id>"`
- `"event_type": "security"`
- `"matched_rules": ["<rule-id>"]`
- `"matched_pattern": "<regex-pattern>"`

### Check Database Events
```powershell
# Connect to PostgreSQL and query blocked events
$env:DATABASE_URL = "postgresql://appshield_user:secure_password123@localhost:5432/appshield_waf"
cd "d:\capstone project\apps\waf-proxy"
npx prisma studio
```
**Then in Prisma Studio**:
- Navigate to `SecurityEvent` table
- Filter by `action = 'block'`
- Verify entries with SQL injection patterns

---

## 6️⃣ Expected Outcomes Summary

| Test Type | Attack Pattern | Expected Status | Expected Rule ID |
|-----------|---------------|-----------------|------------------|
| SQL Injection | `' OR 1=1 --` | `403 Forbidden` | `sql-injection-001` |
| SQL UNION | `UNION SELECT` | `403 Forbidden` | `sql-injection-001` |
| SQL DROP | `DROP TABLE` | `403 Forbidden` | `sql-injection-001` |
| XSS Script Tag | `<script>` | `403 Forbidden` | `xss-001` |
| XSS Event Handler | `onerror=` | `403 Forbidden` | `xss-001` |
| Command Injection | `; whoami` | `403 Forbidden` | `cmd-injection-001` |
| Path Traversal | `../../` | `403 Forbidden` | `path-traversal-001` |
| Safe Request | Normal query | `200 OK` | (no rule triggered) |

---

## 7️⃣ Troubleshooting

### If you get 200 OK instead of 403 Forbidden:
1. Check if rules are loaded:
   ```powershell
   Invoke-WebRequest -Uri "http://127.0.0.1:8088/api/rules" -UseBasicParsing | ConvertFrom-Json
   ```
   - Should return 12 rules
   - Verify `sql-injection-001` exists with `enabled: true`

2. Check if middleware is active:
   ```powershell
   Get-Content "d:\capstone project\apps\waf-proxy\src\index.ts" | Select-String -Pattern "wafMiddleware"
   ```
   - Should show middleware applied to `/proxy/*` routes

3. Restart WAF proxy:
   ```powershell
   # Stop all services
   Get-Process | Where-Object {$_.Name -match "node"} | Stop-Process -Force
   
   # Restart
   .\start-background.ps1
   ```

### If logs are empty:
1. Check log file location:
   ```powershell
   Get-ChildItem "d:\capstone project\apps\waf-proxy\logs\" -Filter "*.log" | Sort-Object LastWriteTime -Descending
   ```

2. Verify logging configuration in `apps/waf-proxy/src/index.ts`

---

## ✅ Validation Complete!

**Current Status**: Pattern Matching Module is **WORKING** ✅
- SQL injection detected and blocked
- Proper error response returned
- Security events logged to file
- Request ID tracking enabled

**Next Steps**: 
- Test other attack patterns (XSS, command injection, path traversal)
- Verify database event storage
- Check dashboard displays blocked events
