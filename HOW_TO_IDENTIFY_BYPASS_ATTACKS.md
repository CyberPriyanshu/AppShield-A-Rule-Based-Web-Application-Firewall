# How to Identify Bypass Testing Attacks in WAF Logs

## Quick Identification Guide

### Visual Indicators in Log Path/URL

| Bypass Type | Look For | Example | Rule Type |
|------------|----------|---------|-----------|
| **Double-Encoded** | `%252e` or `%255c` | `/file?file=%252e%252e%252f` | path-traversal-encoded |
| **Mixed-Case SQL** | `sElEcT`, `uNiOn`, `DrOp` | `/search?q=' uNiOn SeLeCt` | sql-injection-* |
| **Comment-Based** | `--`, `%23`, `%2f%2a` | `/search?q=' OR 1=1 --` | sql-injection-* |
| **Unicode Encoding** | `%c0%af` | `/file?file=..%c0%af..%c0%af` | path-traversal-* |
| **Tab-Separated** | `%09` | `/search?q='%09UNION%09SELECT` | sql-injection-* |

## Method 1: Using the Analyzer Script

```powershell
# Run the analyzer to automatically categorize all bypass attempts
.\analyze-bypass-logs.ps1
```

**Output shows:**
- ✅ Total bypass attempts detected
- ✅ Breakdown by technique (Double Encoding, Mixed-Case, etc.)
- ✅ Top 5 examples of each type
- ✅ Statistics and percentages

## Method 2: Using PowerShell Commands

### Find Double-Encoded Attacks
```powershell
$events = Invoke-RestMethod -Uri "http://localhost:8088/api/events?limit=50"
$events | Where-Object { $_.path -match "%25" } | Select-Object ts, matched_rules, path
```

**What to look for:** `%25` in the path (means something was double-encoded)

### Find Mixed-Case SQL Attacks
```powershell
$events | Where-Object { 
    $_.matched_rules -match "sql|ldap" -and 
    $_.path -match "select|union|drop" 
} | Select-Object ts, matched_rules, path
```

**What to look for:** SQL keywords in the path + matched by SQL/LDAP rules

### Find Comment-Based Bypasses
```powershell
$events | Where-Object { 
    $_.path -match "(--|%23|%2f%2a|%2a%2f)" 
} | Select-Object ts, matched_rules, path
```

**What to look for:** 
- `--` = SQL comment
- `%23` = URL-encoded `#`
- `%2f%2a` = URL-encoded `/*`

### Find Unicode Encoding Attempts
```powershell
$events | Where-Object { 
    $_.path -match "%c0%" 
} | Select-Object ts, matched_rules, path
```

**What to look for:** `%c0%af` = Unicode-encoded slash

## Method 3: Using the Dashboard UI

### View Recent Attacks
1. Open Dashboard: http://localhost:3000
2. Navigate to **Alerts** page
3. Look at the **Attack Type** column
4. Click on any event to see details

### Identifying Bypass Attacks in Dashboard
Look for these patterns in the **Path** column:

- **Double-Encoded**: Path contains `%252e` or `%255c`
- **Mixed-Case**: Path shows SQL keywords but with unusual capitalization
- **Comment-Based**: Path ends with `--` or contains `#` or `/*`

### Filter by Rule Type
On the Alerts page, you can filter by:
- `path-traversal-encoded` = Double-encoding attempts
- `sql-injection-union-attack` = UNION bypasses
- `sql-injection-or-statement` = OR-based bypasses

## Method 4: Direct Database Query

### Using PostgreSQL
```sql
-- Find double-encoded attacks
SELECT ts, matched_rules, path 
FROM "WafEvent" 
WHERE path LIKE '%252%' 
ORDER BY ts DESC 
LIMIT 10;

-- Find mixed-case SQL attacks
SELECT ts, matched_rules, path 
FROM "WafEvent" 
WHERE matched_rules LIKE '%sql%' 
  AND path ~* '(select|union|drop)' 
ORDER BY ts DESC 
LIMIT 10;

-- Find all bypass attempts from last hour
SELECT ts, matched_rules, action, path 
FROM "WafEvent" 
WHERE ts > NOW() - INTERVAL '1 hour'
  AND (path LIKE '%252%' OR path LIKE '%c0%' OR path LIKE '%09%')
ORDER BY ts DESC;
```

## Method 5: Export and Analyze

### Export to CSV
```powershell
$events = Invoke-RestMethod -Uri "http://localhost:8088/api/events?limit=100"
$events | Export-Csv -Path "waf_logs.csv" -NoTypeInformation

# Open in Excel and filter by:
# - Path contains "%25" = Double-encoded
# - Path contains "union" or "select" = SQL bypass
```

### Export to JSON
```powershell
$events | ConvertTo-Json -Depth 10 | Out-File "waf_logs.json"
```

## Real-World Examples from Your Logs

### Example 1: Double-Encoded Path Traversal ✅ BLOCKED
```
Timestamp:   2025-11-03T06:25:31.408Z
Attack Type: path-traversal-encoded
Action:      BLOCK
Path:        /file?file=%252e%252e%252f%252e%252e%252fetc%252fpasswd
Decoded:     /file?file=../../etc/passwd

HOW TO IDENTIFY:
- Contains %252e (double-encoded dot)
- Matched by: path-traversal-encoded
- Action: BLOCK (403)
```

### Example 2: Mixed-Case SQL Injection ✅ BLOCKED
```
Timestamp:   2025-11-03T06:25:31.495Z
Attack Type: sql-injection-union-attack
Action:      BLOCK
Path:        /search?q=%27%20uNiOn%20SeLeCt%201%2C2%2C3%20--
Decoded:     /search?q=' uNiOn SeLeCt 1,2,3 --

HOW TO IDENTIFY:
- Contains SQL keyword with mixed case (uNiOn SeLeCt)
- Matched by: sql-injection-union-attack
- Action: BLOCK (403)
```

### Example 3: Comment-Based Bypass ✅ BLOCKED
```
Timestamp:   2025-11-03T06:20:15.942Z
Attack Type: sql-injection-or-statement
Action:      LOG
Path:        /search?q='%20OR%20'1'%3D'1'%20--
Decoded:     /search?q=' OR '1'='1' --

HOW TO IDENTIFY:
- Ends with -- (SQL comment)
- Matched by: sql-injection-or-statement
- Action: LOG (attack logged)
```

## Quick Reference Commands

```powershell
# 1. Analyze all recent logs
.\analyze-bypass-logs.ps1

# 2. Count bypass attacks
$events = Invoke-RestMethod -Uri "http://localhost:8088/api/events?limit=100"
($events | Where-Object { $_.path -match "%25|%c0%|%09" }).Count

# 3. Show latest 5 bypass attempts
$events | Where-Object { $_.path -match "%25|%c0%|%09" } | Select-Object -First 5 ts, matched_rules, path | Format-Table

# 4. Group by bypass technique
$events | Where-Object { $_.path -match "%25" } | Measure-Object | Select-Object Count
Write-Host "Double-Encoded attacks found"
```

## Summary: Key Patterns to Look For

✅ **%25** in path = Double-encoded (e.g., `%252e` = `.`)
✅ **Mixed capitalization** in SQL keywords = Case bypass (e.g., `sElEcT`)
✅ **--** or **%23** or **%2f%2a** = Comment-based bypass
✅ **%c0%af** = Unicode encoding bypass
✅ **%09** = Tab-separated keyword bypass

All of these are automatically detected and logged by the WAF with the matched rule type!
