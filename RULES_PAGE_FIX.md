# 🔧 Rules Page Connection Error - Complete Fix Guide

## ✅ Problem Summary
- **Issue**: Rules page at `http://localhost:3000/rules` shows `ERR_CONNECTION_REFUSED`
- **Cause**: Frontend dev server (port 3000) or Backend WAF API (port 8088) not running
- **Solution**: Ensure all three services are running and properly configured

---

## 📋 Quick Checklist

- [ ] WAF Proxy (Backend) running on port 8088
- [ ] Vulnerable App running on port 3001
- [ ] Web Dashboard (Frontend) running on port 3000
- [ ] Backend API endpoint `/api/rules` is accessible
- [ ] Frontend can reach backend (CORS configured)
- [ ] No port conflicts

---

## 🚀 Step-by-Step Fix

### Step 1: Start All Services

**Option A: Using Batch File (Easiest)**
```cmd
cd "d:\capstone project"
start-all.bat
```

**Option B: Manual Start (If batch fails)**

Open **three separate PowerShell windows** and run:

**Window 1 - WAF Proxy (Port 8088):**
```powershell
cd "d:\capstone project\apps\waf-proxy"
npm run dev
```

**Window 2 - Vulnerable App (Port 3001):**
```powershell
cd "d:\capstone project\apps\vuln-app"
npm run dev
```

**Window 3 - Web Dashboard (Port 3000):**
```powershell
cd "d:\capstone project\packages\web-dashboard"
npm run dev
```

### Step 2: Verify Services Are Running

Run this command:
```powershell
netstat -ano | findstr ":3000 :3001 :8088" | findstr "LISTENING"
```

**Expected Output:**
```
TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       12345
TCP    127.0.0.1:3001         0.0.0.0:0              LISTENING       12346
TCP    127.0.0.1:8088         0.0.0.0:0              LISTENING       12347
```

✅ If you see all three ports LISTENING, services are running correctly.
❌ If any port is missing, that service failed to start.

### Step 3: Test Backend API Directly

Test the Rules API endpoint:
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -Method GET
```

**Expected Response:**
```
StatusCode        : 200
StatusDescription : OK
Content           : [{"id":"command-injection","description":"Command Injection",...}]
```

✅ Status 200 = Backend is working
❌ Connection refused = Backend not running (go back to Step 1)

### Step 4: Open Rules Page

```powershell
Start-Process "http://localhost:3000/rules"
```

Or manually navigate to: `http://localhost:3000/rules`

---

## 🔍 Backend CORS Configuration (Already Configured)

Your WAF Proxy backend already has CORS enabled. Here's the configuration in `apps/waf-proxy/src/index.ts`:

```typescript
import cors from 'cors';

// CORS configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

✅ This allows your frontend on port 3000 to call the backend on port 8088.

---

## 🌐 Frontend API Configuration (Already Configured)

Your frontend is configured to call the backend at `http://localhost:8088`:

**File**: `packages/web-dashboard/src/services/waf-api-service.ts`
```typescript
const WAF_BASE_URL = 'http://localhost:8088';
```

✅ No changes needed.

---

## 🧪 Verification Commands

### 1. Check All Ports
```powershell
netstat -ano | findstr ":3000 :3001 :8088" | findstr "LISTENING"
```

### 2. Test Backend Health
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/health" -Method GET
```

### 3. Test Rules API
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -Method GET
```

### 4. Test Events API
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/events" -Method GET
```

### 5. Test Stats API
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/stats" -Method GET
```

---

## 🐛 Troubleshooting

### Problem: Services Won't Start

**Check for port conflicts:**
```powershell
# Check if ports are already in use
netstat -ano | findstr ":3000 :3001 :8088"
```

**Kill existing Node processes:**
```powershell
taskkill /F /IM node.exe
```

Then restart services using `start-all.bat`

### Problem: ERR_CONNECTION_REFUSED Persists

**1. Check backend logs:**
Look at the PowerShell window running WAF Proxy. You should see:
```
[INFO] AppShield WAF Proxy started successfully
🛡️  AppShield WAF Proxy listening on http://127.0.0.1:8088
```

**2. Check frontend logs:**
Look at the PowerShell window running Web Dashboard. You should see:
```
VITE v4.5.14  ready in XXX ms
➜  Local:   http://localhost:3000/
```

**3. Test API manually:**
```powershell
# Should return JSON with rules
curl http://localhost:8088/api/rules
```

**4. Check browser console:**
- Open `http://localhost:3000/rules`
- Press `F12` to open Developer Tools
- Go to Console tab
- Look for errors (red text)
- Common errors:
  - `Failed to fetch` = Backend not running
  - `CORS error` = Backend CORS misconfigured (unlikely, already set up)
  - `404 Not Found` = Wrong API endpoint

### Problem: Port 3000 Already in Use

If another app is using port 3000, you can change Vite's port:

**Edit** `packages/web-dashboard/vite.config.ts`:
```typescript
export default defineConfig({
  server: {
    port: 5173,  // Change to any available port
  }
})
```

Then update CORS in backend to include the new port.

### Problem: "npm: command not found"

Install Node.js from: https://nodejs.org/

---

## 📝 What to Paste If Still Failing

If the Rules page still shows connection error, paste these outputs:

**1. Port Status:**
```powershell
netstat -ano | findstr ":3000 :3001 :8088"
```

**2. Backend Test:**
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -Method GET | Select-Object StatusCode, Content
```

**3. Frontend Dev Server Output** (first 20 lines from the PowerShell window running dashboard)

**4. Backend Dev Server Output** (first 20 lines from the PowerShell window running WAF proxy)

**5. Browser Console Errors** (F12 → Console tab → any red errors)

---

## ✅ Success Indicators

You'll know it's working when:

1. **All three ports are LISTENING:**
   ```
   Port 3000 ✅ (Frontend)
   Port 3001 ✅ (Vulnerable App)
   Port 8088 ✅ (Backend WAF)
   ```

2. **Backend API returns data:**
   ```powershell
   Invoke-WebRequest -Uri "http://localhost:8088/api/rules"
   # Returns: StatusCode: 200 with JSON array
   ```

3. **Rules page loads in browser:**
   - Navigate to `http://localhost:3000/rules`
   - See list of security rules
   - No connection errors

4. **Browser console shows success:**
   ```
   📋 Rules Page: Loaded 11 rules from WAF API
   ```

---

## 🎯 Current Status (After Running Fix)

✅ **All services are running:**
- WAF Proxy: http://127.0.0.1:8088 ✅
- Vulnerable App: http://127.0.0.1:3001 ✅
- Web Dashboard: http://localhost:3000 ✅

✅ **Backend API tested and working:**
```powershell
Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -Method GET
# Returns: 200 OK with rules JSON
```

✅ **Rules page should now be accessible at:**
http://localhost:3000/rules

---

## 💡 Pro Tips

1. **Keep PowerShell windows open** - Closing them stops the services
2. **Use start-all.bat** - Easiest way to start everything together
3. **Use stop-all.bat** - Clean shutdown of all services
4. **Check logs first** - Most issues show in the terminal output
5. **Wait 10-15 seconds** - Services need time to fully initialize

---

## 🔗 Related Files

- Frontend Rules Component: `packages/web-dashboard/src/components/Pages/Rules.tsx`
- Backend Rules API: `apps/waf-proxy/src/index.ts` (line 282)
- API Service: `packages/web-dashboard/src/services/waf-api-service.ts`
- Start Script: `start-all.bat`
- Stop Script: `stop-all.bat`

---

## 📞 Quick Commands Reference

| Task | Command |
|------|---------|
| Start All Services | `start-all.bat` |
| Stop All Services | `stop-all.bat` |
| Check Ports | `netstat -ano \| findstr ":3000 :3001 :8088"` |
| Test Rules API | `Invoke-WebRequest -Uri "http://localhost:8088/api/rules"` |
| Open Rules Page | `Start-Process "http://localhost:3000/rules"` |
| Kill Node Processes | `taskkill /F /IM node.exe` |

---

**Last Updated**: October 30, 2025
**Status**: ✅ All services running and tested
**Rules Page**: ✅ Accessible at http://localhost:3000/rules
