# 🚀 AppShield WAF - Service Startup Options

## Quick Start Guide

Choose the startup method that works best for you:

---

## 🎯 Option 1: Background Processes (Recommended)

**Best for**: Normal development, can close PowerShell windows

### PowerShell (Recommended):
```powershell
.\start-background.ps1
```

### Batch File:
```cmd
start-background.bat
```

**Benefits:**
- ✅ Services run in background
- ✅ **Can close PowerShell windows**
- ✅ Services persist until stopped
- ✅ Rules page works after closing windows
- ✅ Logs saved to files

---

## 🪟 Option 2: Separate Windows

**Best for**: Debugging, watching live logs

```cmd
start-all.bat
```

**Benefits:**
- ✅ Each service in its own window
- ✅ See live logs in real-time
- ✅ Easy to restart individual services
- ❌ Must keep windows open

---

## 🛑 Stopping Services

**For all startup methods:**
```cmd
stop-all.bat
```

Or manually:
```powershell
taskkill /F /IM node.exe
```

---

## ✅ Verification

**Check if services are running:**
```cmd
verify-services.bat
```

Or manually:
```powershell
netstat -ano | findstr ":3000 :3001 :8088" | findstr "LISTENING"
```

**Expected result:**
```
Port 3000 ✅ Dashboard
Port 3001 ✅ Vulnerable App
Port 8088 ✅ WAF Proxy
```

---

## 🔍 Quick Reference

| Script | Purpose | Windows Persist? |
|--------|---------|------------------|
| `start-background.ps1` | Background processes | ✅ Can close |
| `start-background.bat` | Background processes | ✅ Can close |
| `start-all.bat` | Separate windows | ❌ Must stay open |
| `stop-all.bat` | Stop all services | N/A |
| `verify-services.bat` | Check status | N/A |

---

## 📝 Service Logs

**When using background mode, logs are saved to:**
- `apps\waf-proxy\waf-proxy.log`
- `apps\vuln-app\vuln-app.log`
- `packages\web-dashboard\dashboard.log`

**View logs:**
```powershell
Get-Content "apps\waf-proxy\waf-proxy.log" -Tail 20
```

---

## 🌐 Access Points

| Service | URL | Purpose |
|---------|-----|---------|
| Dashboard | http://localhost:3000 | Main UI |
| Rules Page | http://localhost:3000/rules | Security Rules |
| WAF API | http://localhost:8088 | Backend API |
| Health Check | http://localhost:8088/health | Status |
| Vulnerable App | http://localhost:3001 | Test App |

---

## 🐛 Troubleshooting

### Services won't start?
```powershell
# Stop everything
.\stop-all.bat

# Wait 3 seconds
Start-Sleep -Seconds 3

# Start again
.\start-background.ps1
```

### Port already in use?
```powershell
# Check what's using the ports
netstat -ano | findstr ":3000 :3001 :8088"

# Kill Node processes
taskkill /F /IM node.exe
```

### Rules page connection error?
```powershell
# Verify backend is running
Invoke-RestMethod "http://localhost:8088/health"
Invoke-RestMethod "http://localhost:8088/api/rules"
```

---

## 📚 Documentation

- **Background Services**: `BACKGROUND_SERVICES_GUIDE.md`
- **Error Handling**: `ROBUST_ERROR_HANDLING.md`
- **Rules Page Fix**: `RULES_PAGE_FIX.md`
- **Quick Start**: `QUICK_START.md`

---

## ✨ Pro Tips

1. **Use background mode** for normal work - can close PowerShell
2. **Use window mode** when debugging - see live logs
3. **Check verify-services.bat** if unsure if running
4. **Use stop-all.bat** for clean shutdown
5. **Check log files** if services fail to start

---

**Default Recommendation**: Use `.\start-background.ps1` ✅
