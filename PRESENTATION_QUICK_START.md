# 🎯 AppShield WAF - Presentation Quick Start Guide

## 📋 PRE-PRESENTATION CHECKLIST

### Before You Start:
```powershell
# 1. Navigate to project directory
cd "d:\capstone project"

# 2. Start all services
.\start-background.ps1

# 3. Wait 15 seconds for services to start

# 4. Verify services are running
.\verify-services.bat

# 5. Open dashboard
start http://localhost:3000/index.html
```

---

## 🚀 DEMO FLOW (5-10 minutes)

### STEP 1: Show Dashboard (1 minute)
1. Open: `http://localhost:3000/index.html`
2. Point out sections:
   - **Dashboard**: Real-time stats and charts
   - **Logs**: Attack history
   - **Alerts**: Security alerts
   - **Reports**: Statistics
   - **Rules**: 13 active security rules

### STEP 2: Explain Architecture (1 minute)
```
User Request → WAF Proxy (Port 8088) → Vulnerable App (Port 3001)
                    ↓
              [13 Security Rules]
                    ↓
              Block/Allow Decision
                    ↓
              PostgreSQL Database
                    ↓
              Dashboard (Port 3000)
```

### STEP 3: Live Attack Demonstration (3-5 minutes)

#### Option A: Quick Demo (Run Test Script)
```powershell
# Run automated test
.\test-all-13-rules.ps1

# Show results in dashboard:
# - Go to Logs page → See new attacks
# - Go to Dashboard → See updated stats
```

#### Option B: Manual Demo (Show 3-4 attacks)
```powershell
# 1. SQL Injection Attack
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1--"

# 2. XSS Attack
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<script>alert('XSS')</script>"

# 3. Path Traversal Attack
Invoke-WebRequest -Uri "http://localhost:8088/proxy/file?path=../../etc/passwd"

# 4. Command Injection Attack
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=test; ls -la"
```

### STEP 4: Show Dashboard Updates (1 minute)
1. Refresh Dashboard (or wait 10 seconds for auto-refresh)
2. Go to **Logs** page → Show new blocked attacks
3. Go to **Dashboard** → Show updated statistics
4. Point out:
   - Attack timestamps
   - Matched security rules
   - Attack types (SQL, XSS, Path Traversal, etc.)

---

## 🎭 PRESENTATION SCRIPT

### Opening (30 seconds)
> "Today I'm presenting **AppShield WAF** - a Web Application Firewall that protects applications from common security threats in real-time. It uses 13 security rules to detect and block attacks like SQL injection, XSS, and path traversal."

### Demo Introduction (30 seconds)
> "Let me show you how it works. Here's the dashboard showing real-time security monitoring. As you can see, we have [X] blocked attacks so far, with [Y] in the last 24 hours."

### Live Attack Demo (2 minutes)
> "Now I'll demonstrate a live attack. I'm sending a SQL injection payload to the vulnerable application through the WAF proxy..."

```powershell
# Run this command
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=admin' OR '1'='1--"
```

> "As you can see, the WAF blocked this attack with a 403 Forbidden response. The attack matched our SQL injection rule."

> "Let me show you a few more attacks..." *(run 2-3 more commands)*

### Dashboard Review (1 minute)
> "If we refresh the dashboard and go to the Logs page, you can see all the attacks we just performed. Each entry shows:"
> - The timestamp
> - The attack type (SQL injection, XSS, etc.)
> - Which security rule blocked it
> - The source IP address

> "The Dashboard page shows statistics - total attacks blocked, attack trends over time, and breakdown by attack type."

### Technical Highlights (30 seconds)
> "Key features of this system:"
> - **13 security rules** covering major OWASP Top 10 threats
> - **PostgreSQL database** for persistent logging
> - **Real-time dashboard** with auto-refresh
> - **Complete observability** - all attacks logged and tracked

### Closing (30 seconds)
> "This demonstrates how a WAF acts as a security layer between users and applications, protecting against common web attacks in real-time. Thank you!"

---

## 📊 CURRENT SYSTEM STATUS

**Total Blocked Attacks**: 43  
**Attacks in Last 24 Hours**: 11  
**Active Security Rules**: 13  

**Top Attack Types**:
- SQL Injection: 17 attacks
- XSS: 9 attacks
- Path Traversal: 6 attacks
- Command Injection: 2 attacks
- Server-Side Template Injection: 1 attack

---

## 🛠️ TROUBLESHOOTING DURING PRESENTATION

### If Dashboard Shows No Data:
```powershell
# Check if services are running
netstat -ano | findstr "3000 8088 3001"

# If not running, restart:
.\start-background.ps1
```

### If Attacks Don't Appear:
```powershell
# 1. Verify WAF is running
Invoke-WebRequest -Uri "http://localhost:8088/health"

# 2. Generate test attacks
.\test-all-13-rules.ps1

# 3. Refresh dashboard (F5 or wait 10 seconds)
```

### If Services Won't Start:
```powershell
# Kill all Node processes and restart
Get-Process -Name node | Stop-Process -Force
.\start-background.ps1
```

---

## 📁 KEY FILES FOR REFERENCE

- **Start Services**: `start-background.ps1`
- **Stop Services**: `stop-all.bat`
- **Test Script**: `test-all-13-rules.ps1`
- **Verify Services**: `verify-services.bat`
- **Dashboard URL**: http://localhost:3000/index.html
- **WAF Proxy**: http://localhost:8088
- **Vulnerable App**: http://localhost:3001

---

## 🎬 BACKUP DEMO (If Live Demo Fails)

If the live attack demo doesn't work during presentation:

1. **Show existing data**: Dashboard already has 43 blocked attacks logged
2. **Walk through logs**: Show historical attacks in the Logs page
3. **Explain rules**: Go to Rules page and explain each of the 13 rules
4. **Show architecture diagram**: Explain data flow from request to block

---

## ⏱️ TIME MANAGEMENT

- **5-minute presentation**: Steps 1, 2, 3 (Option A), 4
- **10-minute presentation**: Steps 1, 2, 3 (Option B with 5-6 attacks), 4 + Technical Highlights
- **15-minute presentation**: Full demo + Q&A

---

## 💡 PRACTICE TIPS

1. **Practice the commands** - Run through the demo 2-3 times before presenting
2. **Know your numbers** - Memorize current stats (43 attacks, 13 rules)
3. **Have backup plan** - If live demo fails, use existing dashboard data
4. **Time yourself** - Make sure you can complete in your allotted time
5. **Test before presenting** - Run `.\verify-services.bat` 5 minutes before you present

---

## 🎯 KEY TALKING POINTS

- **Real-time protection** against OWASP Top 10 threats
- **13 security rules** covering SQL injection, XSS, path traversal, command injection, etc.
- **Complete observability** with logging, metrics, and dashboard
- **Production-ready architecture** with PostgreSQL, Node.js, React
- **Extensible design** - easy to add new rules and detection patterns

---

## 📞 EMERGENCY CONTACTS

If something breaks:
1. Check `dashboard.log`, `waf-proxy.log`, `vuln-app.log`
2. Restart all services: `.\start-background.ps1`
3. Verify database: PostgreSQL should be running on port 5432

---

**Good luck with your presentation! 🚀**
