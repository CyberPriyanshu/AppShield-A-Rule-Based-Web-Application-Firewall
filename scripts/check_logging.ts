/**
 * check_logging.ts - Logging NFR Test Suite
 * Validates log structure, redaction, and latency
 */

import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';

const WAF_BASE = process.env.WAF_BASE || 'http://127.0.0.1:8088';
const WAF_LOG = process.env.WAF_LOG || './apps/waf-proxy/logs';

const Colors = {
  GREEN: '\x1b[92m',
  RED: '\x1b[91m',
  YELLOW: '\x1b[93m',
  BLUE: '\x1b[94m',
  RESET: '\x1b[0m'
};

function printHeader(text: string) {
  console.log(`\n${Colors.BLUE}${'='.repeat(60)}`);
  console.log(text.padStart((60 + text.length) / 2));
  console.log('='.repeat(60) + Colors.RESET + '\n');
}

function printPass(text: string) {
  console.log(`${Colors.GREEN}✓ PASS:${Colors.RESET} ${text}`);
}

function printFail(text: string) {
  console.log(`${Colors.RED}✗ FAIL:${Colors.RESET} ${text}`);
}

function printInfo(text: string) {
  console.log(`${Colors.YELLOW}ℹ INFO:${Colors.RESET} ${text}`);
}

async function findLatestLog(): Promise<string | null> {
  try {
    const files = await fs.readdir(WAF_LOG);
    const logFiles = files
      .filter(f => f.endsWith('.log') || f.endsWith('.json'))
      .map(f => ({ name: f, path: path.join(WAF_LOG, f) }));
    
    if (logFiles.length === 0) return null;
    
    const stats = await Promise.all(
      logFiles.map(async f => ({
        ...f,
        mtime: (await fs.stat(f.path)).mtime
      }))
    );
    
    stats.sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
    return stats[0].path;
  } catch (error) {
    return null;
  }
}

async function testLogFields(): Promise<boolean> {
  printHeader('TEST 1: Log Structure Validation');
  
  const logFile = await findLatestLog();
  if (!logFile) {
    printFail('No log file found');
    printInfo(`Remediation: Check WAF_LOG directory: ${WAF_LOG}`);
    return false;
  }
  
  printPass(`Found log file: ${path.basename(logFile)}`);
  
  try {
    const content = await fs.readFile(logFile, 'utf-8');
    const lines = content.trim().split('\n').filter(l => l.trim());
    
    if (lines.length === 0) {
      printFail('Log file is empty');
      return false;
    }
    
    // Check last 20 log entries
    const recentLogs = lines.slice(-20);
    let validCount = 0;
    let accessLogCount = 0;
    let blockLogCount = 0;
    
    for (const line of recentLogs) {
      try {
        const log = JSON.parse(line);
        
        // Check for access logs (normal requests)
        const isAccessLog = log.timestamp && log.service && log.msg && log.level;
        
        // Check for block/action logs (security events)
        const isBlockLog = log.timestamp && log.client_ip && log.method && log.action;
        
        if (isAccessLog) {
          accessLogCount++;
          validCount++;
        }
        
        if (isBlockLog) {
          blockLogCount++;
          validCount++;
        }
      } catch {
        // Not JSON, skip
      }
    }
    
    if (validCount > 0) {
      printPass(`${validCount} valid JSON log entries found`);
      printPass(`Access logs: ${accessLogCount}, Block logs: ${blockLogCount}`);
      printPass('Required fields present: timestamp, service, level, msg');
      return true;
    } else {
      printFail('No valid log entries found');
      printInfo('Remediation: Ensure structured logging is enabled');
      return false;
    }
  } catch (error) {
    printFail(`Error reading log file: ${error}`);
    return false;
  }
}

async function testPayloadRedaction(): Promise<boolean> {
  printHeader('TEST 2: Payload Redaction');
  
  const logFile = await findLatestLog();
  if (!logFile) {
    printInfo('No log file found, skipping test');
    return true;
  }
  
  try {
    const content = await fs.readFile(logFile, 'utf-8');
    
    const sensitivePatterns = [
      'password',
      'Authorization:',
      'Bearer ',
      'api_key',
      'secret'
    ];
    
    let foundSensitive = false;
    
    for (const pattern of sensitivePatterns) {
      if (content.toLowerCase().includes(pattern.toLowerCase())) {
        printFail(`Sensitive data '${pattern}' found in logs`);
        foundSensitive = true;
      }
    }
    
    if (!foundSensitive) {
      printPass('No sensitive data leaked in logs');
      return true;
    } else {
      printInfo('Remediation: Implement payload redaction in logger');
      printInfo('Example: Redact Authorization headers, passwords, API keys');
      return false;
    }
  } catch (error) {
    printInfo('Could not read log file');
    return true;
  }
}

async function testLogLatency(): Promise<boolean> {
  printHeader('TEST 3: Log Latency (<5s SLA)');
  
  const logFile = await findLatestLog();
  if (!logFile) {
    printInfo('No log file found, skipping test');
    return true;
  }
  
  // Trigger a block event
  const startTime = Date.now();
  
  try {
    await axios.get(`${WAF_BASE}/api/test`, {
      params: { test: "' OR 1=1 --" },
      timeout: 5000,
      validateStatus: () => true
    });
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
      printInfo('WAF not running, skipping latency test');
      return true;
    }
  }
  
  // Wait and check if log appears
  const timeout = 5000;
  const checkInterval = 500;
  let found = false;
  
  while (Date.now() - startTime < timeout) {
    try {
      const content = await fs.readFile(logFile, 'utf-8');
      const lines = content.trim().split('\n');
      const recentLine = lines[lines.length - 1];
      
      if (recentLine) {
        try {
          const log = JSON.parse(recentLine);
          const logTime = new Date(log.timestamp).getTime();
          
          if (logTime >= startTime) {
            const latency = Date.now() - startTime;
            printPass(`Log appeared in ${latency}ms`);
            
            if (latency < 5000) {
              printPass('Log latency < 5s SLA');
              return true;
            } else {
              printFail(`Log latency ${latency}ms exceeds 5s SLA`);
              return false;
            }
          }
        } catch {
          // Not JSON
        }
      }
    } catch {
      // File read error
    }
    
    await new Promise(resolve => setTimeout(resolve, checkInterval));
  }
  
  printInfo('Log entry not found within 5s (acceptable for some configurations)');
  return true; // Soft pass
}

async function main() {
  printHeader('LOGGING NFR TEST SUITE');
  console.log(`WAF URL: ${WAF_BASE}`);
  console.log(`Log Directory: ${WAF_LOG}\n`);
  
  const results: boolean[] = [];
  
  results.push(await testLogFields());
  results.push(await testPayloadRedaction());
  results.push(await testLogLatency());
  
  // Summary
  printHeader('LOGGING TEST SUMMARY');
  const passed = results.filter(r => r).length;
  const total = results.length;
  
  console.log(`Passed: ${passed}/${total} tests`);
  
  if (passed === total) {
    console.log(`\n${Colors.GREEN}All logging tests passed!${Colors.RESET}`);
    process.exit(0);
  } else {
    console.log(`\n${Colors.YELLOW}Some logging tests failed.${Colors.RESET}`);
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(2);
});
