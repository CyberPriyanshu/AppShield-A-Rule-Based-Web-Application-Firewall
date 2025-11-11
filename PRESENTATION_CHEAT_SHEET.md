# 📄 PRESENTATION CHEAT SHEET - Print This!

## 🚀 START SEQUENCE
```powershell
cd "d:\capstone project"
.\start-background.ps1
# Wait 15 seconds
start http://localhost:3000/index.html
```

## 🎯 DEMO ATTACKS (Copy-Paste Ready)

### 1. SQL Injection
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1--"
```

### 2. XSS Attack
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<script>alert('XSS')</script>"
```

### 3. Path Traversal
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/file?path=../../etc/passwd"
```

### 4. Command Injection
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=test; ls -la"
```

### 5. LDAP Injection
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin*)(uid=*))(|(uid=*"
```

## 🎬 ALL 13 RULES (Automated)
```powershell
.\test-all-13-rules.ps1
```

## 📊 CURRENT STATS
- **Total Blocked**: 43 attacks
- **Last 24 Hours**: 11 attacks
- **Active Rules**: 13 rules
- **Top Threats**: SQL Injection (17), XSS (9), Path Traversal (6)

## 🔗 URLS
- Dashboard: http://localhost:3000/index.html
- WAF Proxy: http://localhost:8088
- Vulnerable App: http://localhost:3001

## 🛟 EMERGENCY FIX
```powershell
Get-Process -Name node | Stop-Process -Force
.\start-background.ps1
```

## 📋 DEMO SCRIPT
1. **Open dashboard** → Show real-time stats
2. **Run attack** → Copy-paste command
3. **Show block** → Point out 403 Forbidden
4. **Refresh dashboard** → Show new log entry
5. **Explain rule** → Which rule blocked it

## ⏱️ TIMING
- Full demo: 8-10 minutes
- Quick demo: 5 minutes (use test script)
- Q&A buffer: 2-3 minutes

---
**Print this page and keep it next to you during the presentation!**
