# 🚀 AppShield WAF - Quick Start for Presentation

## ⚡ 3-Step Quick Start

### Step 1: Start Services (15 seconds)
```powershell
cd "d:\capstone project"
.\start-background.ps1
```
Wait 15 seconds.

### Step 2: Open Dashboard (5 seconds)
Open browser: `http://localhost:3000/index.html`
Navigate to **Logs** page (sidebar).

### Step 3: Run Attack Tests (30 seconds)
Open **NEW** PowerShell terminal:
```powershell
cd "d:\capstone project"
.\test-all-attacks.ps1
```

Watch attacks appear in real-time on the Logs page! 🎉

---

## 📊 What You'll See

### Test Results (in PowerShell):
```
Testing: [1] Command Injection
  ✓ BLOCKED (Status: 403)

Testing: [2] SQL Injection - UNION
  ✓ BLOCKED (Status: 403)

Testing: [3] XSS - Script Tag
  ✓ SANITIZED (Status: 200)

... (10 more tests)

TEST SUMMARY
Total Attacks Tested: 13
Blocked: 8-10
Sanitized: 2-3
```

### Dashboard Statistics:
- **Total Blocked**: 43+ attacks
- **Last 24 Hours**: 11+ attacks
- **Top Rules**: SQL Injection, XSS, Path Traversal
- **13 Active Security Rules**

---

## 🎤 Presentation Script (30 seconds per attack)

### For Each Attack:
1. **Announce**: "Testing [Attack Name]"
2. **Show Command**: Point to PowerShell terminal
3. **Show Result**: Point to "✓ BLOCKED" or "✓ SANITIZED"
4. **Show Dashboard**: Point to new entry in Logs page
5. **Explain**: "This protects against [attack type]"

---

## 📁 Files You Need

All files are ready in `d:\capstone project`:
- ✅ `start-background.ps1` - Starts all services
- ✅ `test-all-attacks.ps1` - Tests all 13 rules
- ✅ `stop-all.bat` - Stops services after demo
- ✅ `PRESENTATION_DEMO_GUIDE.md` - Full detailed guide
- ✅ `ATTACK_TESTING_GUIDE.md` - Individual attack commands

---

## ⚠️ Quick Troubleshooting

**Dashboard shows 404?**
→ Use `http://localhost:3000/index.html` (include `/index.html`)

**Attacks not blocking?**
→ Check URL has `/proxy/`: `http://localhost:8088/proxy/search?q=...`

**Services not running?**
→ Check: `netstat -ano | findstr "3000 8088 3001"`

**Need to restart?**
→ Run: `.\stop-all.bat` then `.\start-background.ps1`

---

## 🎯 Total Demo Time: 5-8 minutes

1. Start services: 15 seconds
2. Open dashboard: 5 seconds
3. Run tests: 30 seconds
4. Explain results: 2-3 minutes
5. Show dashboard sections: 2-3 minutes
6. Q&A: 1-2 minutes

---

## ✅ Pre-Presentation Checklist

Before presenting:
- [ ] Test services start: `.\start-background.ps1`
- [ ] Test dashboard loads: `http://localhost:3000/index.html`
- [ ] Test attacks work: `.\test-all-attacks.ps1`
- [ ] Check logs show data: Dashboard → Logs page
- [ ] Practice explaining one attack (30 seconds each)

---

## 🎉 You're Ready!

Everything is working:
- ✅ 13 security rules active
- ✅ 43 total blocked attacks in database
- ✅ Real-time dashboard with charts
- ✅ Automated test script ready
- ✅ All documentation complete

**Just follow these 3 steps and you're good to go!**

Good luck! 🚀
