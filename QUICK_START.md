# AppShield WAF - Quick Start Guide

## 🚀 Starting All Services

### Option 1: Using Batch File (Recommended)
Simply double-click or run:
```cmd
start-all.bat
```

This will:
- ✅ Stop any existing services
- ✅ Start WAF Proxy (Port 8088)
- ✅ Start Vulnerable App (Port 3001)
- ✅ Start Web Dashboard (Port 3000)
- ✅ Open the dashboard in your browser automatically

**Three separate windows will open** - one for each service. Keep them open!

### Option 2: Using PowerShell Script
```powershell
.\start-all-services.ps1
```

## 🛑 Stopping All Services

Double-click or run:
```cmd
stop-all.bat
```

This will stop all Node.js services cleanly.

## 📋 Service Details

| Service | Port | URL | Purpose |
|---------|------|-----|---------|
| **Web Dashboard** | 3000 | http://localhost:3000 | Main UI - Login, Profile, Monitoring |
| **Vulnerable App** | 3001 | http://127.0.0.1:3001 | Test application for WAF |
| **WAF Proxy** | 8088 | http://127.0.0.1:8088 | Web Application Firewall |

## 🔍 Checking Service Status

Run this command to check which services are running:
```powershell
netstat -ano | Select-String ":3000|:3001|:8088" | Select-String "LISTENING"
```

## 💡 Troubleshooting

### Services won't start?
1. Make sure no other application is using ports 3000, 3001, or 8088
2. Run `stop-all.bat` first to clean up
3. Then run `start-all.bat` again

### Port already in use?
Kill all Node processes:
```powershell
taskkill /F /IM node.exe
```

### Browser shows connection error?
Wait 10-15 seconds for all services to fully initialize, then refresh the page.

## 📝 Notes

- Services run in **separate CMD windows** - don't close them!
- To stop a single service: Press `Ctrl+C` in its window
- To stop all services: Run `stop-all.bat`
- The main control window can be closed after services start
