# 🎯 Dashboard Real-Time Data Integration Guide

## Current State Analysis

Your dashboard currently displays **mock data**. Here's how to integrate it with **real-time WAF data**.

---

## 🔍 What Data Sources Are Available?

### 1. **WAF Health API** ✅ READY
```
GET http://127.0.0.1:8088/health
```
**Returns:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-26T06:20:00.000Z",
  "services": {
    "database": "healthy",
    "proxy_target": "http://127.0.0.1:3001",
    "logging": "healthy",
    "metrics": "healthy"
  },
  "uptime": 120.5,
  "memory": { "heapUsed": 15000000, "heapTotal": 20000000 },
  "version": "1.0.0"
}
```

### 2. **Security Rules API** ✅ READY
```
GET http://127.0.0.1:8088/api/rules
```
**Returns:** Array of 15 active security rules
```json
[
  {
    "id": "sql-injection-or-statement",
    "description": "Detects SQL OR-based injection attempts",
    "target": "query",
    "fields": ["*"],
    "pattern": "(\\bOR\\b.*=.*|'\\s*OR\\s*')",
    "action": "block",
    "priority": 1,
    "enabled": true,
    "createdAt": "2025-10-26...",
    "updatedAt": "2025-10-26..."
  },
  // ... 14 more rules
]
```

### 3. **Prometheus Metrics API** ✅ READY
```
GET http://127.0.0.1:8088/metrics
```
**Returns:** Prometheus-format metrics
```
# HELP waf_requests_total Total number of requests
# TYPE waf_requests_total counter
waf_requests_total{method="GET",status="200"} 45
waf_requests_total{method="GET",status="403"} 12

# HELP waf_request_duration_seconds Request duration
# TYPE waf_request_duration_seconds histogram
...
```

### 4. **Database Access** ✅ READY
```typescript
// Direct Prisma access to:
- WafRule table (15 security rules)
- WafEvent table (blocked attack logs)
```

---

## 📝 Step-by-Step Integration Plan

### **Step 1: Test Current APIs**

First, verify all APIs are returning real data:

```powershell
# Test Health API
Invoke-RestMethod "http://127.0.0.1:8088/health" | ConvertTo-Json

# Test Rules API
Invoke-RestMethod "http://127.0.0.1:8088/api/rules" | ConvertTo-Json -Depth 3

# Test Metrics
Invoke-WebRequest "http://127.0.0.1:8088/metrics" | Select-Object -ExpandProperty Content
```

**Expected Result:** All should return real data (not 404 or errors)

---

### **Step 2: Modify Dashboard to Fetch Real Data**

Your dashboard is in `packages/web-dashboard/src/`. Here's how to connect it:

#### **Option A: Update Existing Mock Data Files**

**File:** `packages/web-dashboard/src/components/Dashboard.tsx` (or similar)

**Find mock data like:**
```typescript
const mockRules = [
  { id: 1, name: "SQL Injection Rule", ... }
];
```

**Replace with API calls:**
```typescript
import { useEffect, useState } from 'react';

function Dashboard() {
  const [rules, setRules] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch real security rules
    fetch('http://127.0.0.1:8088/api/rules')
      .then(res => res.json())
      .then(data => {
        setRules(data);
        setLoading(false);
      })
      .catch(err => console.error('Failed to fetch rules:', err));

    // Fetch real health status
    fetch('http://127.0.0.1:8088/health')
      .then(res => res.json())
      .then(data => setHealth(data))
      .catch(err => console.error('Failed to fetch health:', err));

    // Poll for updates every 5 seconds
    const interval = setInterval(() => {
      fetch('http://127.0.0.1:8088/health')
        .then(res => res.json())
        .then(data => setHealth(data));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h1>Security Rules: {rules.length}</h1>
      <h2>System Status: {health?.status}</h2>
      {/* Render real data */}
    </div>
  );
}
```

#### **Option B: Create API Service Layer**

**File:** `packages/web-dashboard/src/services/wafApi.ts`

```typescript
const WAF_BASE_URL = 'http://127.0.0.1:8088';

export const wafApi = {
  // Get health status
  async getHealth() {
    const response = await fetch(`${WAF_BASE_URL}/health`);
    return response.json();
  },

  // Get security rules
  async getRules() {
    const response = await fetch(`${WAF_BASE_URL}/api/rules`);
    return response.json();
  },

  // Get metrics (parsed from Prometheus format)
  async getMetrics() {
    const response = await fetch(`${WAF_BASE_URL}/metrics`);
    const text = await response.text();
    return parsePrometheusMetrics(text);
  },

  // Create new rule
  async createRule(rule: any) {
    const response = await fetch(`${WAF_BASE_URL}/api/rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule),
    });
    return response.json();
  },

  // Delete rule
  async deleteRule(id: string) {
    await fetch(`${WAF_BASE_URL}/api/rules/${id}`, {
      method: 'DELETE',
    });
  },
};

// Helper to parse Prometheus metrics
function parsePrometheusMetrics(text: string) {
  const lines = text.split('\n');
  const metrics: any = {};
  
  lines.forEach(line => {
    if (line.startsWith('#') || !line.trim()) return;
    
    const match = line.match(/^(\w+)(\{[^}]+\})?\s+(.+)$/);
    if (match) {
      const [, name, labels, value] = match;
      metrics[name] = parseFloat(value);
    }
  });
  
  return metrics;
}
```

---

### **Step 3: Add Real-Time Attack Events**

To show real attack events in the dashboard, you need to fetch from the database.

#### **Create Backend API for Events**

**File:** `apps/waf-proxy/src/index.ts` (add new endpoint around line 380)

```typescript
// Get recent blocked attack events
app.get('/api/events', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    
    const events = await prisma.wafEvent.findMany({
      where: {
        action: 'blocked',
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });
    
    res.json(events);
  } catch (error) {
    logger.error('Failed to fetch events', { error });
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// Get attack statistics
app.get('/api/stats', async (req, res) => {
  try {
    const totalBlocked = await prisma.wafEvent.count({
      where: { action: 'blocked' },
    });
    
    const last24Hours = await prisma.wafEvent.count({
      where: {
        action: 'blocked',
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    });
    
    const topRules = await prisma.wafEvent.groupBy({
      by: ['ruleId'],
      _count: {
        id: true,
      },
      where: {
        action: 'blocked',
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: 10,
    });
    
    res.json({
      totalBlocked,
      last24Hours,
      topRules,
    });
  } catch (error) {
    logger.error('Failed to fetch stats', { error });
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});
```

#### **Fetch in Dashboard**

```typescript
// In your dashboard component
const [events, setEvents] = useState([]);
const [stats, setStats] = useState(null);

useEffect(() => {
  // Fetch recent attack events
  fetch('http://127.0.0.1:8088/api/events?limit=20')
    .then(res => res.json())
    .then(data => setEvents(data));

  // Fetch statistics
  fetch('http://127.0.0.1:8088/api/stats')
    .then(res => res.json())
    .then(data => setStats(data));

  // Real-time updates every 10 seconds
  const interval = setInterval(() => {
    fetch('http://127.0.0.1:8088/api/events?limit=20')
      .then(res => res.json())
      .then(data => setEvents(data));
  }, 10000);

  return () => clearInterval(interval);
}, []);
```

---

### **Step 4: Generate Test Attack Data**

To populate the dashboard with real data, generate some test attacks:

```powershell
# Generate test attack traffic
$attacks = @{
    "SQL Injection" = "http://127.0.0.1:8088/proxy/api/users?id='+OR+1=1+--"
    "XSS Attack" = "http://127.0.0.1:8088/proxy/api/comments?text=<script>alert(1)</script>"
    "Path Traversal" = "http://127.0.0.1:8088/proxy/api/files?path=../../etc/passwd"
}

# Run 10 attacks of each type
1..10 | ForEach-Object {
    foreach ($attack in $attacks.Values) {
        Invoke-WebRequest $attack -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 200
    }
}

Write-Host "✅ Generated 30 attack events for dashboard testing"
```

**Verify data was created:**
```powershell
# Check database
cd "D:\capstone project\apps\waf-proxy"
npx prisma studio
# Open WafEvent table - should show 30+ blocked events
```

---

### **Step 5: Fix CORS Issues (If Any)**

If dashboard can't fetch data due to CORS, add this to WAF:

**File:** `apps/waf-proxy/src/index.ts` (near top of file, around line 50)

```typescript
import cors from 'cors';

// Add CORS middleware
app.use(cors({
  origin: 'http://localhost:3000', // Dashboard URL
  credentials: true,
}));
```

---

## 🎯 Quick Test Checklist

```powershell
# 1. Start WAF
cd "D:\capstone project\apps\waf-proxy" ; npm start

# 2. Test APIs
Invoke-RestMethod "http://127.0.0.1:8088/health"
Invoke-RestMethod "http://127.0.0.1:8088/api/rules"

# 3. Generate test data
Invoke-WebRequest "http://127.0.0.1:8088/proxy/api/test?id='+OR+1=1+--" -ErrorAction SilentlyContinue

# 4. Start Dashboard
cd "D:\capstone project\packages\web-dashboard" ; npm run dev

# 5. Open browser
Start-Process "http://localhost:3000"

# 6. Verify real data shows up
```

---

## ✅ Expected Result

Once integrated, your dashboard will show:

- **Real Security Rules:** 15 active rules from database
- **Live System Health:** Uptime, memory usage, service status
- **Recent Attacks:** Last 20-50 blocked attack events
- **Attack Statistics:** Total blocked, attacks by type, top rules triggered
- **Real-Time Updates:** Auto-refresh every 5-10 seconds

---

## 🚀 Next Steps

1. ✅ Verify APIs are working (`/health`, `/api/rules`)
2. ✅ Add `/api/events` endpoint to WAF
3. ✅ Update dashboard components to use real API calls
4. ✅ Generate test attack data
5. ✅ Verify dashboard displays real-time data
6. ✅ Add auto-refresh for live monitoring

**Status:** All infrastructure is ready - just need to connect dashboard components to existing APIs!
