// Test helper utilities for AppShield WAF testing

export const TEST_ADMIN_TOKEN = 'test-admin-token-123';
export const TEST_TARGET_URL = 'http://localhost:3001';
export const TEST_WAF_URL = 'http://localhost:8088';

// Common HTTP headers for testing
export const commonHeaders = {
  'Content-Type': 'application/json',
  'User-Agent': 'AppShield-Test-Suite/1.0'
};

// Admin auth headers
export const adminHeaders = {
  ...commonHeaders,
  'Authorization': `Bearer ${TEST_ADMIN_TOKEN}`
};

// Sleep utility for async tests
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Generate test request ID
export const generateTestRequestId = (): string => {
  return `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Common test payloads
export const testPayloads = {
  sqlInjection: [
    "'; DROP TABLE users; --",
    "1' OR '1'='1",
    "admin'--",
    "' UNION SELECT * FROM users--"
  ],
  xss: [
    "<script>alert('xss')</script>",
    "javascript:alert('xss')",
    "<img src=x onerror=alert('xss')>",
    "';alert('xss');//"
  ],
  pathTraversal: [
    "../../../etc/passwd",
    "..\\..\\..\\windows\\system32\\config\\sam",
    "....//....//....//etc//passwd",
    // URL-encoded variants
    "%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd",
    "%2e%2e%5c%2e%2e%5cwindows%5csystem32",
    // Double URL-encoded
    "%252e%252e%252f%252e%252e%252fetc%252fpasswd",
    // Mixed encoding
    "..%2f..%2f..%2fetc%2fpasswd",
    "..%5c..%5c..%5cwindows",
    // Unicode encoding attempts
    "..%c0%af..%c0%afetc%c0%afpasswd",
    // Absolute paths
    "/etc/passwd",
    "C:\\windows\\system32\\config\\sam"
  ],
  commandInjection: [
    "; ls -la",
    "| whoami",
    "&& cat /etc/passwd",
    "`id`"
  ]
};

// Test user data
export const testUsers = {
  admin: {
    username: 'admin',
    email: 'admin@test.com',
    role: 'admin'
  },
  user: {
    username: 'testuser',
    email: 'user@test.com',
    role: 'user'
  }
};

// WAF rule test cases
export const testRules = [
  {
    id: 'test-sql-injection',
    name: 'SQL Injection Test Rule',
    pattern: '(?i)(union|select|insert|update|delete|drop|create|alter)',
    action: 'block',
    priority: 1,
    enabled: true
  },
  {
    id: 'test-xss',
    name: 'XSS Test Rule', 
    pattern: '(?i)(<script|javascript:|vbscript:|onload=|onerror=)',
    action: 'block',
    priority: 2,
    enabled: true
  }
];

// HTTP status codes for testing
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TOO_LARGE: 413,
  INTERNAL_ERROR: 500
} as const;