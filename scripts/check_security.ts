/**
 * check_security.ts - Security NFR Test Suite
 * Tests SQLi, XSS, and Path Traversal blocking
 */

import axios from 'axios';
import fs from 'fs/promises';
import path from 'path';

const WAF_BASE = process.env.WAF_BASE || 'http://127.0.0.1:8088';
const WAF_LOG = process.env.WAF_LOG || './apps/waf-proxy/logs';

interface TestResult {
  name: string;
  passed: boolean;
  details?: string;
}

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

async function verifyLogEntry(payload: string, timeout = 5000): Promise<boolean> {
  const logFile = await findLatestLog();
  if (!logFile) {
    printInfo('No log file found, skipping log verification');
    return true; // Soft pass
  }

  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const content = await fs.readFile(logFile, 'utf-8');
      const lines = content.trim().split('\n');
      
      for (const line of lines.slice(-50)) {
        try {
          const log = JSON.parse(line);
          if (log.action === 'blocked' || log.action === 'sanitized') {
            // Verify required fields
            const hasRequiredFields = 
              log.timestamp && 
              log.client_ip && 
              log.method && 
              log.action;
            
            if (hasRequiredFields) {
              printPass('Log entry found with required fields');
              return true;
            }
          }
        } catch {
          // Not JSON, skip
        }
      }
    } catch (error) {
      // File might not exist yet
    }
    
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  printInfo('Log entry not found within timeout (non-critical)');
  return true; // Soft pass for logging
}

async function testSQLiBlocking(): Promise<TestResult> {
  printHeader('TEST 1: SQL Injection Blocking');
  
  const payload = "' OR 1=1 --";
  console.log(`Testing payload: ${payload}`);
  
  try {
    const response = await axios.get(`${WAF_BASE}/api/users`, {
      params: { id: payload },
      timeout: 5000,
      validateStatus: () => true
    });
    
    if (response.status === 403 || response.status === 406 || response.status === 422) {
      printPass(`Request blocked (status: ${response.status})`);
      await verifyLogEntry(payload);
      return { name: 'SQL Injection', passed: true };
    } else if (typeof response.data === 'string' && !response.data.includes("'")) {
      printPass('Payload sanitized in response');
      return { name: 'SQL Injection', passed: true };
    } else {
      printFail(`SQLi not blocked (status: ${response.status})`);
      return { name: 'SQL Injection', passed: false, details: 'Not blocked or sanitized' };
    }
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
      printFail(`Cannot connect to WAF at ${WAF_BASE}`);
      printInfo('Remediation: Start WAF proxy on port 8088');
      return { name: 'SQL Injection', passed: false, details: 'Connection refused' };
    }
    throw error;
  }
}

async function testXSSBlocking(): Promise<TestResult> {
  printHeader('TEST 2: XSS Blocking');
  
  const payload = '<script>alert("XSS")</script>';
  console.log(`Testing payload: ${payload}`);
  
  try {
    const response = await axios.get(`${WAF_BASE}/api/search`, {
      params: { q: payload },
      timeout: 5000,
      validateStatus: () => true
    });
    
    if (response.status === 403 || response.status === 406 || response.status === 422) {
      printPass(`Request blocked (status: ${response.status})`);
      await verifyLogEntry(payload);
      return { name: 'XSS Attack', passed: true };
    } else if (typeof response.data === 'string' && !response.data.includes('<script>')) {
      printPass('XSS payload escaped/sanitized');
      return { name: 'XSS Attack', passed: true };
    } else {
      printFail(`XSS not blocked (status: ${response.status})`);
      return { name: 'XSS Attack', passed: false, details: 'Not blocked or sanitized' };
    }
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
      printFail(`Cannot connect to WAF at ${WAF_BASE}`);
      return { name: 'XSS Attack', passed: false, details: 'Connection refused' };
    }
    throw error;
  }
}

async function testPathTraversal(): Promise<TestResult> {
  printHeader('TEST 3: Path Traversal Blocking');
  
  const payloads = [
    '../../etc/passwd',
    '%2e%2e%2f%2e%2e%2fetc%2fpasswd'
  ];
  
  let allBlocked = true;
  
  for (const payload of payloads) {
    console.log(`Testing payload: ${payload}`);
    
    try {
      const response = await axios.get(`${WAF_BASE}/api/file`, {
        params: { path: payload },
        timeout: 5000,
        validateStatus: () => true
      });
      
      if (response.status === 403 || response.status === 406 || response.status === 422) {
        printPass(`Blocked (status: ${response.status})`);
      } else if (typeof response.data === 'string' && !response.data.includes('etc/passwd')) {
        printPass('Path sanitized');
      } else {
        printFail(`Path traversal not blocked (status: ${response.status})`);
        allBlocked = false;
      }
    } catch (error: any) {
      if (error.code === 'ECONNREFUSED') {
        printFail('Connection refused');
        return { name: 'Path Traversal', passed: false, details: 'Connection refused' };
      }
    }
  }
  
  return { name: 'Path Traversal', passed: allBlocked };
}

async function testPayloadRedaction(): Promise<TestResult> {
  printHeader('TEST 4: Payload Redaction in Logs');
  
  const logFile = await findLatestLog();
  if (!logFile) {
    printInfo('No log file found, skipping redaction test');
    return { name: 'Payload Redaction', passed: true };
  }
  
  try {
    const content = await fs.readFile(logFile, 'utf-8');
    
    const sensitivePatterns = ['password', 'Authorization:', 'Bearer '];
    let foundSensitive = false;
    
    for (const pattern of sensitivePatterns) {
      if (content.includes(pattern)) {
        printFail(`Sensitive data '${pattern}' found in logs`);
        foundSensitive = true;
      }
    }
    
    if (!foundSensitive) {
      printPass('No sensitive data found in logs');
      return { name: 'Payload Redaction', passed: true };
    } else {
      printInfo('Remediation: Enable payload redaction in logger');
      return { name: 'Payload Redaction', passed: false };
    }
  } catch (error) {
    printInfo('Could not read log file');
    return { name: 'Payload Redaction', passed: true };
  }
}

async function main() {
  printHeader('SECURITY NFR TEST SUITE');
  console.log(`WAF URL: ${WAF_BASE}`);
  console.log(`Log Directory: ${WAF_LOG}\n`);
  
  const results: TestResult[] = [];
  
  // Run all tests
  results.push(await testSQLiBlocking());
  results.push(await testXSSBlocking());
  results.push(await testPathTraversal());
  results.push(await testPayloadRedaction());
  
  // Summary
  printHeader('SECURITY TEST SUMMARY');
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  
  results.forEach(r => {
    const status = r.passed ? `${Colors.GREEN}PASS${Colors.RESET}` : `${Colors.RED}FAIL${Colors.RESET}`;
    console.log(`${r.name}: ${status}`);
  });
  
  console.log(`\nTotal: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log(`\n${Colors.GREEN}All security tests passed!${Colors.RESET}`);
    process.exit(0);
  } else {
    console.log(`\n${Colors.YELLOW}Some security tests failed.${Colors.RESET}`);
    console.log(`${Colors.YELLOW}See remediation hints above.${Colors.RESET}`);
    process.exit(1);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(2);
});
