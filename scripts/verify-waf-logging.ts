/**
 * @file verify-waf-logging.ts
 * @description Test script to verify WAF logging functionality
 * 
 * This script:
 * 1. Triggers one block for each rule type (SQLi, XSS, PathTraversal)
 * 2. Waits briefly for logs to be written
 * 3. Reads the JSON log file
 * 4. Asserts that log entries contain required fields:
 *    - timestamp
 *    - client_ip
 *    - method
 *    - path (or url)
 *    - rule (or matched_rules)
 *    - action
 * 5. Verifies payload redaction/length limitation
 * 
 * USAGE:
 *   npm run verify:logging
 *   OR
 *   ts-node scripts/verify-waf-logging.ts
 * 
 * PREREQUISITES:
 * - WAF Proxy running on http://localhost:8088
 * - Log directory exists at ./logs or ./apps/waf-proxy/logs
 */

import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

// Configuration
const WAF_URL = 'http://localhost:8088';
const LOG_DIR = process.env.LOG_DIR || './logs';
const MAX_WAIT_TIME = 5000; // 5 seconds
const MAX_PAYLOAD_LENGTH = 1000; // Max payload length in logs

interface LogEntry {
  timestamp?: string;
  level?: string;
  msg?: string;
  service?: string;
  event_type?: string;
  action?: string;
  client_ip?: string;
  method?: string;
  url?: string;
  path?: string;
  rule_id?: string;
  matched_rules?: string[];
  request_id?: string;
  [key: string]: any;
}

// Test attack payloads
const ATTACK_PAYLOADS = {
  sql_injection: {
    name: 'SQL Injection',
    url: `/proxy/search?q=' OR '1'='1`,
    expectedRule: /sql.*injection/i
  },
  xss: {
    name: 'XSS Attack',
    url: `/proxy/user?name=<script>alert("XSS")</script>`,
    expectedRule: /xss/i
  },
  path_traversal: {
    name: 'Path Traversal',
    url: `/proxy/file?file=../../../etc/passwd`,
    expectedRule: /path.*traversal/i
  }
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

function log(message: string, color: string = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message: string) {
  log(`✓ ${message}`, colors.green);
}

function logError(message: string) {
  log(`✗ ${message}`, colors.red);
}

function logInfo(message: string) {
  log(`ℹ ${message}`, colors.cyan);
}

function logWarning(message: string) {
  log(`⚠ ${message}`, colors.yellow);
}

// Sleep utility
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Get the latest log file
function getLatestLogFile(): string | null {
  if (!fs.existsSync(LOG_DIR)) {
    // Try alternate log directory
    const altLogDir = path.join('apps', 'waf-proxy', 'logs');
    if (fs.existsSync(altLogDir)) {
      return getLatestLogFileFromDir(altLogDir);
    }
    return null;
  }
  
  return getLatestLogFileFromDir(LOG_DIR);
}

function getLatestLogFileFromDir(dir: string): string | null {
  const files = fs.readdirSync(dir);
  const logFiles = files.filter(f => f.endsWith('.log') && f.startsWith('appshield'));
  
  if (logFiles.length === 0) {
    return null;
  }
  
  // Sort by modification time, get latest
  const sortedFiles = logFiles
    .map(f => ({
      name: f,
      path: path.join(dir, f),
      mtime: fs.statSync(path.join(dir, f)).mtime
    }))
    .sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
  
  return sortedFiles[0].path;
}

// Read and parse log file
function readLogFile(filePath: string, afterTimestamp?: Date): LogEntry[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  const entries: LogEntry[] = [];
  
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      
      // Filter by timestamp if provided
      if (afterTimestamp && entry.timestamp) {
        const entryTime = new Date(entry.timestamp);
        if (entryTime < afterTimestamp) {
          continue;
        }
      }
      
      entries.push(entry);
    } catch (e) {
      // Skip invalid JSON lines
    }
  }
  
  return entries;
}

// Trigger an attack and expect it to be blocked
async function triggerAttack(attackType: string, attackConfig: typeof ATTACK_PAYLOADS.sql_injection): Promise<boolean> {
  try {
    logInfo(`Triggering ${attackConfig.name}...`);
    
    const response = await axios.get(`${WAF_URL}${attackConfig.url}`, {
      validateStatus: () => true // Don't throw on any status
    });
    
    if (response.status === 403) {
      logSuccess(`${attackConfig.name} blocked (HTTP 403)`);
      return true;
    } else {
      logError(`${attackConfig.name} NOT blocked (HTTP ${response.status})`);
      return false;
    }
  } catch (error: any) {
    logError(`Error triggering ${attackConfig.name}: ${error.message}`);
    return false;
  }
}

// Verify required fields in log entry
function verifyLogEntry(entry: LogEntry, attackType: string, expectedRule: RegExp): boolean {
  const requiredFields = ['timestamp', 'client_ip', 'method'];
  const missingFields: string[] = [];
  
  // Check required fields
  for (const field of requiredFields) {
    if (!entry[field]) {
      missingFields.push(field);
    }
  }
  
  // Check for path or url
  if (!entry.path && !entry.url) {
    missingFields.push('path or url');
  }
  
  // Check for rule identification
  if (!entry.rule_id && !entry.matched_rules) {
    missingFields.push('rule_id or matched_rules');
  }
  
  // Check for action
  if (!entry.action) {
    missingFields.push('action');
  }
  
  if (missingFields.length > 0) {
    logError(`Missing fields in ${attackType} log entry: ${missingFields.join(', ')}`);
    return false;
  }
  
  // Verify action is 'block' or 'deny'
  if (entry.action !== 'block' && entry.action !== 'deny') {
    logWarning(`Unexpected action in ${attackType} log entry: ${entry.action}`);
  }
  
  // Verify rule matches expected pattern
  const ruleMatch = entry.rule_id || (entry.matched_rules || []).join(',');
  if (!expectedRule.test(ruleMatch)) {
    logWarning(`Rule mismatch for ${attackType}: expected ${expectedRule}, got ${ruleMatch}`);
  }
  
  logSuccess(`${attackType} log entry verified: timestamp=${entry.timestamp}, action=${entry.action}, rule=${ruleMatch}`);
  return true;
}

// Verify payload redaction/length limitation
function verifyPayloadRedaction(entry: LogEntry, attackType: string): boolean {
  const payloadFields = ['payload', 'body', 'query', 'params'];
  let hasPayload = false;
  let payloadOk = true;
  
  for (const field of payloadFields) {
    if (entry[field]) {
      hasPayload = true;
      const payloadValue = typeof entry[field] === 'string' 
        ? entry[field] 
        : JSON.stringify(entry[field]);
      
      if (payloadValue.length > MAX_PAYLOAD_LENGTH) {
        logWarning(`${attackType} payload exceeds max length (${payloadValue.length} > ${MAX_PAYLOAD_LENGTH})`);
        payloadOk = false;
      } else {
        logSuccess(`${attackType} payload length OK (${payloadValue.length} chars)`);
      }
    }
  }
  
  if (!hasPayload) {
    logInfo(`${attackType} log entry has no explicit payload field`);
  }
  
  return payloadOk;
}

// Main test function
async function runTests() {
  log('\n=== WAF Logging Verification Test ===\n', colors.bright);
  
  // Check if WAF is running
  try {
    await axios.get(`${WAF_URL}/health`);
    logSuccess('WAF Proxy is running');
  } catch (error) {
    logError('WAF Proxy is not running. Please start it first.');
    process.exit(1);
  }
  
  // Find log file
  const logFile = getLatestLogFile();
  if (!logFile) {
    logError('Could not find log file');
    process.exit(1);
  }
  logInfo(`Using log file: ${logFile}`);
  
  // Record start time
  const startTime = new Date();
  logInfo(`Start time: ${startTime.toISOString()}\n`);
  
  // Trigger attacks
  log('Step 1: Triggering attacks...', colors.bright);
  const results: Record<string, boolean> = {};
  
  for (const [attackType, config] of Object.entries(ATTACK_PAYLOADS)) {
    results[attackType] = await triggerAttack(attackType, config);
    await sleep(500); // Small delay between attacks
  }
  
  // Wait for logs to be written
  log(`\nStep 2: Waiting ${MAX_WAIT_TIME / 1000}s for logs to be written...`, colors.bright);
  await sleep(MAX_WAIT_TIME);
  
  // Read log file
  log('\nStep 3: Reading and parsing log file...', colors.bright);
  const logEntries = readLogFile(logFile, startTime);
  logInfo(`Found ${logEntries.length} log entries since test start\n`);
  
  // Verify log entries
  log('Step 4: Verifying log entries...', colors.bright);
  const verificationResults: Record<string, boolean> = {};
  
  for (const [attackType, config] of Object.entries(ATTACK_PAYLOADS)) {
    // Find matching log entry
    const matchingEntry = logEntries.find(entry => {
      const hasBlockAction = entry.action === 'block' || entry.action === 'deny';
      const ruleMatch = entry.rule_id || (entry.matched_rules || []).join(',');
      const matchesRule = config.expectedRule.test(ruleMatch);
      return hasBlockAction && matchesRule;
    });
    
    if (!matchingEntry) {
      logError(`No log entry found for ${config.name}`);
      verificationResults[attackType] = false;
      continue;
    }
    
    // Verify required fields
    const fieldsOk = verifyLogEntry(matchingEntry, config.name, config.expectedRule);
    
    // Verify payload redaction
    const payloadOk = verifyPayloadRedaction(matchingEntry, config.name);
    
    verificationResults[attackType] = fieldsOk && payloadOk;
  }
  
  // Summary
  log('\n=== Test Results ===\n', colors.bright);
  
  let allPassed = true;
  for (const [attackType, config] of Object.entries(ATTACK_PAYLOADS)) {
    const attackBlocked = results[attackType];
    const logVerified = verificationResults[attackType];
    const passed = attackBlocked && logVerified;
    
    if (passed) {
      logSuccess(`${config.name}: PASSED`);
    } else {
      logError(`${config.name}: FAILED (blocked=${attackBlocked}, logged=${logVerified})`);
      allPassed = false;
    }
  }
  
  log('', colors.reset);
  
  if (allPassed) {
    log('✓ ALL TESTS PASSED', colors.green + colors.bright);
    log('WAF logging is working correctly!\n', colors.green);
    process.exit(0);
  } else {
    log('✗ SOME TESTS FAILED', colors.red + colors.bright);
    log('Please check WAF configuration and logging setup.\n', colors.red);
    process.exit(1);
  }
}

// Run the tests
runTests().catch(error => {
  logError(`Unexpected error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
