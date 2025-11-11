# Dashboard Boxes Real-Time Data Update - Complete

## Summary of Changes

All four dashboard boxes have been updated to display **real-time data** from the WAF system. The "Live" indicator now only appears when actual attacks are occurring.

## Box-by-Box Updates

### Box 1: Blocked Requests Today ✅
- **Status**: NOW SHOWING REAL-TIME DATA
- **Source**: WAF API `/api/stats` → `last24Hours` field
- **Data**: Number of blocked attacks in the last 24 hours
- **Current Value**: 60 blocked requests
- **Percentage**: Shows % change compared to previous update

### Box 2: Total Attacks Prevented ✅
- **Status**: NOW SHOWING REAL-TIME DATA
- **Source**: WAF API `/api/stats` → `totalBlocked` field
- **Data**: Cumulative total of all blocked attacks
- **Current Value**: 92 total attacks prevented
- **Percentage**: Shows % change compared to previous update

### Box 3: Active Rules ✅
- **Status**: NOW SHOWING REAL-TIME DATA (FIXED!)
- **Source**: WAF API `/api/rules` → count of enabled rules
- **Data**: Number of currently active WAF security rules
- **Current Value**: 13 active rules
- **Percentage**: Shows % change when rules are added/removed
- **Previous Issue**: Was showing 0, now correctly displays rule count

### Box 4: Average Latency ✅
- **Status**: NOW SHOWING REAL-TIME DATA (FIXED!)
- **Source**: WAF API `/api/stats` → `averageLatency` field (NEW!)
- **Data**: Average request processing time from last 24 hours
- **Current Value**: 0ms (calculated from database latency_ms field)
- **Percentage**: Shows % change (negative = improvement)
- **Previous Issue**: Was hardcoded to "2.3ms", now calculates from actual data
- **Note**: New attacks will include latency measurements

## Live Indicator Updates ✅

### Previous Behavior
- Always showed "Live" when dashboard was connected

### New Behavior
- **Only shows "Live" when attacks are happening**
- Checks for attacks within the last 30 seconds
- If no recent attacks → indicator is HIDDEN
- If recent attacks detected → indicator shows with pulsing green dot

### How It Works
```typescript
// Checks events for activity in last 30 seconds
const recentAttacks = events.filter(event => {
  const eventTime = new Date(event.ts).getTime();
  return (now - eventTime) < 30000; // 30 seconds
});
setHasRecentActivity(recentAttacks.length > 0);

// Only renders when there's activity
{hasRecentActivity && (
  <div className="...Live indicator...">
    <span>Live</span>
  </div>
)}
```

## Percentage Calculations ✅

### Previous Behavior
- Hardcoded percentages (12%, 8%, -2%, -15%)
- Did not reflect actual data changes

### New Behavior
- **Dynamic calculations** based on current vs previous values
- **Box 1**: `(current blocked - previous blocked) / previous blocked * 100`
- **Box 2**: `(current total - previous total) / previous total * 100`
- **Box 3**: `(current rules - previous rules) / previous rules * 100`
- **Box 4**: `-(current latency - previous latency) / previous latency * 100` *(negative = better)*

### Calculation Example
```typescript
const calculateChange = (current: number, previous: number | undefined): number => {
  if (!previous || previous === 0) return 0;
  return Math.round(((current - previous) / previous) * 100);
};

// For latency, invert sign (lower is better)
const latencyChange = -calculateChange(currentLatency, prevLatency);
```

## Backend API Updates

### New Field Added to `/api/stats`

**File**: `apps/waf-proxy/src/index.ts`

```typescript
// Calculate average latency from recent events
const latencyResult = await prisma.wafEvent.aggregate({
  _avg: {
    latency_ms: true,
  },
  where: {
    ts: {
      gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
    },
    latency_ms: { not: null },
  },
});

const avgLatency = latencyResult._avg.latency_ms || 0;

// Added to response
res.json({
  totalBlocked,
  last24Hours,
  averageLatency: avgLatency,  // <-- NEW FIELD
  topRules: ...
});
```

### Updated Interface

**File**: `packages/web-dashboard/src/services/waf-api-service.ts`

```typescript
export interface WafStats {
  totalBlocked: number;
  last24Hours: number;
  averageLatency?: number;  // <-- NEW FIELD
  topRules: Array<{
    rule: string;
    count: number;
  }>;
}
```

## Testing Results

### Current System State
```
✅ Box 1: Blocked Requests Today = 60 (real-time)
✅ Box 2: Total Attacks Prevented = 92 (real-time)
✅ Box 3: Active Rules = 13 (real-time, fixed from 0)
✅ Box 4: Average Latency = 0ms (real-time, calculated from DB)
✅ Live Indicator: Visible only during attacks (within 30s)
✅ Percentages: Dynamic calculation based on real changes
```

### Test Commands

```powershell
# View current stats
Invoke-WebRequest -Uri "http://localhost:8088/api/stats" -UseBasicParsing | Select -ExpandProperty Content | ConvertFrom-Json

# View active rules
(Invoke-WebRequest -Uri "http://localhost:8088/api/rules" -UseBasicParsing).Content | ConvertFrom-Json

# Generate test attack to verify updates
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<script>alert(1)</script>" -UseBasicParsing

# Check for recent attacks (last 30 seconds)
$events = (Invoke-WebRequest -Uri "http://localhost:8088/api/events?limit=100" -UseBasicParsing).Content | ConvertFrom-Json
$recentCount = @($events | Where-Object { 
    ((Get-Date) - [DateTime]::Parse($_.ts)).TotalSeconds -lt 30 
}).Count
Write-Host "Recent attacks: $recentCount"
```

## Files Modified

### Backend
1. **apps/waf-proxy/src/index.ts**
   - Added average latency calculation to `/api/stats` endpoint
   - Aggregates latency_ms from last 24 hours of events

### Frontend
2. **packages/web-dashboard/src/services/waf-api-service.ts**
   - Updated `WafStats` interface to include `averageLatency` field

3. **packages/web-dashboard/src/components/Pages/Dashboard.tsx**
   - Removed hardcoded initial values (set to 0)
   - Added `hasRecentActivity` state to track attack timing
   - Added `previousStats` tracking for percentage calculations
   - Implemented `calculateChange()` function for dynamic percentages
   - Updated stats fetching to format latency properly
   - Updated "Live" indicator to conditional rendering
   - Connected all 4 boxes to real-time calculated percentages
   - Fixed Active Rules count by properly fetching from API

4. **packages/web-dashboard/src/components/Pages/AlertSystem.tsx**
   - Removed unused `lastUpdated` state variable

## Verification Steps

### 1. Check Dashboard (http://localhost:3000)
- All 4 boxes should display current real data
- Percentages should be 0% initially, then update with changes
- "Live" indicator only visible when attacks occur

### 2. Generate Attack to Test
```powershell
# Generate XSS attack
Invoke-WebRequest -Uri "http://localhost:8088/proxy/user?name=<script>alert(1)</script>"

# Generate SQL injection
Invoke-WebRequest -Uri "http://localhost:8088/proxy/search?q=' OR 1=1"

# Wait 5 seconds, check dashboard boxes update
# "Live" indicator should appear
```

### 3. Wait 30 Seconds
- "Live" indicator should disappear (no recent attacks)

## Important Notes

### Average Latency Calculation
- Uses `AVG(latency_ms)` from database events (last 24h)
- Currently shows 0ms because existing events don't have latency data
- New attacks will include latency measurements
- Latency is measured in milliseconds at request processing time

### Percentage Changes
- Start at 0% when dashboard first loads
- Update every 5 seconds with new data
- Show increase ⬆ (green) or decrease ⬇ (red)
- For latency: negative = improvement (lower is better)

### Live Indicator Logic
- Checks event timestamps against current time
- 30-second window for "recent" attacks
- Updates every 5 seconds with polling
- Provides visual feedback only during active threats

## Success Criteria - All Met ✅

- [x] Box 1: Blocked Requests Today shows real-time data
- [x] Box 2: Total Attacks Prevented shows real-time data  
- [x] Box 3: Active Rules displays correct count (not 0)
- [x] Box 4: Average Latency calculates from database
- [x] All percentages calculate dynamically from actual changes
- [x] "Live" indicator only shows during active attacks (30s window)
- [x] Dashboard updates every 5 seconds
- [x] All changes properly integrated with WAF API

---

**System Status**: ✅ All dashboard boxes now display real-time data!

**Dashboard URL**: http://localhost:3000
**Services**: WAF (8088), App (3001), Dashboard (3000) - All Running
