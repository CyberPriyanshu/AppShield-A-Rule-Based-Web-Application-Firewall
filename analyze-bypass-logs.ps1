#!/usr/bin/env pwsh
# Analyze WAF Logs to Identify Bypass Testing Attacks

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "   WAF BYPASS ATTACK LOG ANALYZER" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

$WAF_URL = "http://localhost:8088"

# Fetch recent events
Write-Host "Fetching recent WAF events..." -ForegroundColor Cyan
$events = Invoke-RestMethod -Uri "$WAF_URL/api/events?limit=50"

if (-not $events -or $events.Count -eq 0) {
    Write-Host "No events found in WAF logs" -ForegroundColor Yellow
    exit
}

Write-Host "Found $($events.Count) events. Analyzing...`n" -ForegroundColor Green

# Function to identify bypass technique
function Get-BypassTechnique {
    param([string]$Path, [string]$RuleType)
    
    $path = $Path.ToLower()
    
    # Double-encoded attacks
    if ($path -match '%25(2e|2f|5c)') {
        return "Double URL Encoding"
    }
    
    # Mixed case SQL keywords
    if ($path -match '(select|union|drop|insert|delete)' -and $path -cnotmatch '[A-Z]') {
        # Check if there are mixed case letters in the original
        if ($Path -cmatch '[a-z][A-Z]|[A-Z][a-z]') {
            return "Mixed-Case SQL Keywords"
        }
    }
    
    # Mixed case XSS
    if ($path -match 'script|onerror|onload' -and $Path -cmatch '[a-z][A-Z]|[A-Z][a-z]') {
        return "Mixed-Case XSS"
    }
    
    # Unicode encoding
    if ($path -match '%c0%') {
        return "Unicode Encoding"
    }
    
    # Tab-separated
    if ($path -match '%09') {
        return "Tab-Separated Keywords"
    }
    
    # Comment-based bypass
    if ($path -match '(--|%23|%2f%2a|%2a%2f)') {
        return "Comment-Based Bypass"
    }
    
    # Standard attack (not a bypass attempt)
    return "Standard Attack"
}

# Function to decode URL-encoded path for display
function ConvertFrom-UrlPath {
    param([string]$Path)
    
    try {
        return [System.Uri]::UnescapeDataString($Path)
    }
    catch {
        return $Path
    }
}

# Categorize and display attacks
$bypassAttacks = @()
$standardAttacks = @()

foreach ($wafEvent in $events) {
    $technique = Get-BypassTechnique -Path $wafEvent.path -RuleType $wafEvent.matched_rules
    
    $attackInfo = [PSCustomObject]@{
        Timestamp = $wafEvent.ts
        Technique = $technique
        RuleMatched = $wafEvent.matched_rules
        Action = $wafEvent.action
        Path = $wafEvent.path
        DecodedPath = ConvertFrom-UrlPath -Path $wafEvent.path
        Method = $wafEvent.method
        IP = $wafEvent.ip
    }
    
    if ($technique -ne "Standard Attack") {
        $bypassAttacks += $attackInfo
    }
    else {
        $standardAttacks += $attackInfo
    }
}

# Display Bypass Attacks
if ($bypassAttacks.Count -gt 0) {
    Write-Host "========================================" -ForegroundColor Red
    Write-Host " BYPASS ATTEMPTS DETECTED: $($bypassAttacks.Count)" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    
    $groupedBypass = $bypassAttacks | Group-Object -Property Technique
    
    foreach ($group in $groupedBypass) {
        Write-Host "`n[$($group.Name)] - $($group.Count) attack(s)" -ForegroundColor Magenta
        Write-Host ("-" * 70) -ForegroundColor DarkGray
        
        foreach ($attack in $group.Group | Select-Object -First 5) {
            Write-Host "  Time:      $($attack.Timestamp)" -ForegroundColor Gray
            Write-Host "  Rule:      $($attack.RuleMatched)" -ForegroundColor Yellow
            Write-Host "  Action:    $($attack.Action.ToUpper())" -ForegroundColor $(if ($attack.Action -eq 'block') { 'Red' } else { 'Yellow' })
            Write-Host "  Path:      $($attack.Path)" -ForegroundColor Cyan
            
            if ($attack.DecodedPath -ne $attack.Path) {
                Write-Host "  Decoded:   $($attack.DecodedPath)" -ForegroundColor DarkCyan
            }
            
            Write-Host ""
        }
        
        if ($group.Count -gt 5) {
            Write-Host "  ... and $($group.Count - 5) more $($group.Name) attacks" -ForegroundColor DarkGray
            Write-Host ""
        }
    }
}
else {
    Write-Host "No bypass attempts detected in recent logs" -ForegroundColor Green
}

# Display Statistics
Write-Host "`n========================================" -ForegroundColor DarkGray
Write-Host " ATTACK STATISTICS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor DarkGray

Write-Host "`nTotal Events: $($events.Count)" -ForegroundColor White
Write-Host "Bypass Attempts: $($bypassAttacks.Count)" -ForegroundColor Magenta
Write-Host "Standard Attacks: $($standardAttacks.Count)" -ForegroundColor Yellow

if ($bypassAttacks.Count -gt 0) {
    Write-Host "`nBypass Techniques Used:" -ForegroundColor Cyan
    $bypassAttacks | Group-Object -Property Technique | 
        Sort-Object Count -Descending | 
        ForEach-Object {
            $percentage = [math]::Round(($_.Count / $bypassAttacks.Count) * 100, 1)
            Write-Host "  $($_.Name): $($_.Count) ($percentage percent)" -ForegroundColor White
        }
}

Write-Host "`nTop Matched Rules:" -ForegroundColor Cyan
$events | Group-Object -Property matched_rules | 
    Sort-Object Count -Descending | 
    Select-Object -First 5 | 
    ForEach-Object {
        Write-Host "  $($_.Name): $($_.Count)" -ForegroundColor White
    }

# Show how to query specific bypass types
Write-Host "`n========================================" -ForegroundColor DarkGray
Write-Host " HOW TO FIND SPECIFIC BYPASS ATTACKS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor DarkGray

Write-Host "`n1. Double-Encoded Attacks (look for %25):" -ForegroundColor Yellow
Write-Host "   Pattern: %252e, %252f, %255c in path" -ForegroundColor Gray
Write-Host '   Command: $events | Where-Object { $_.path -match "%25" }' -ForegroundColor DarkCyan

Write-Host "`n2. Mixed-Case SQL Keywords:" -ForegroundColor Yellow
Write-Host "   Pattern: sElEcT, uNiOn, DrOp with mixed case" -ForegroundColor Gray
Write-Host '   Command: $events | Where-Object { $_.path -imatch "select|union" -and $_.path -cmatch "[a-z][A-Z]" }' -ForegroundColor DarkCyan

Write-Host "`n3. Comment-Based Bypasses:" -ForegroundColor Yellow
Write-Host "   Pattern: -- or # or /* */ in query" -ForegroundColor Gray
Write-Host '   Command: $events | Where-Object { $_.path -match "(--|%23|%2f%2a)" }' -ForegroundColor DarkCyan

Write-Host "`n4. Unicode Encoding:" -ForegroundColor Yellow
Write-Host "   Pattern: %c0%af (Unicode slash)" -ForegroundColor Gray
Write-Host '   Command: $events | Where-Object { $_.path -match "%c0%" }' -ForegroundColor DarkCyan

Write-Host "`n========================================" -ForegroundColor DarkGray
Write-Host " EXPORT OPTIONS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor DarkGray

Write-Host "`nExport bypass attacks to CSV:" -ForegroundColor Yellow
Write-Host '  $events | Where-Object { $_.path -match "%25" } | Export-Csv bypass_attacks.csv' -ForegroundColor DarkCyan

Write-Host "`nExport to JSON for detailed analysis:" -ForegroundColor Yellow
Write-Host '  $events | ConvertTo-Json -Depth 10 | Out-File waf_logs.json' -ForegroundColor DarkCyan

Write-Host ""
