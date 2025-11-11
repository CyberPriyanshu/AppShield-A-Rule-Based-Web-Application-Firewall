/**
 * Security Testing & Verification Script
 * 
 * Run this in browser console to verify all security features
 * URL: http://localhost:3000
 */

// ============================================
// 🧪 TEST SUITE: HTTP Interceptor Security
// ============================================

console.log('\n%c🧪 Starting HTTP Interceptor Security Test Suite', 'font-size: 16px; font-weight: bold; color: #00ff00');

// Test 1: Password Removal
console.log('\n%c📝 TEST 1: Automatic Password Removal', 'font-size: 14px; font-weight: bold; color: #ffaa00');
console.log('Setting localStorage with password field...');

localStorage.setItem('test_security', JSON.stringify({
  token: 'test_jwt_token_12345',
  user: 'testuser@example.com',
  password: 'insecure_password_123', // ❌ Should be removed
  timestamp: Date.now()
}));

console.log('✅ Test data set. Now reload the page to trigger security cleanup.');
console.log('Expected: Console will show "⚠️ SECURITY: Password found..." and remove it');

// Test 2: Token Validation
console.log('\n%c📝 TEST 2: Token Format Validation', 'font-size: 14px; font-weight: bold; color: #ffaa00');

// Invalid tokens (should be rejected)
const invalidTokens = [
  { value: 'true', description: 'Boolean string "true"' },
  { value: 'false', description: 'Boolean string "false"' },
  { value: '123', description: 'Too short (< 10 chars)' },
  { value: '', description: 'Empty string' },
];

console.log('❌ These tokens should be REJECTED:');
invalidTokens.forEach(t => {
  console.log(`   - ${t.description}: "${t.value}"`);
});

// Valid tokens (should be accepted)
const validTokens = [
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.test',
  'real_session_token_abc123456789',
  'Bearer_token_with_proper_length',
];

console.log('\n✅ These tokens should be ACCEPTED:');
validTokens.forEach(t => {
  console.log(`   - ${t.substring(0, 30)}...`);
});

// Test 3: Set Valid Token
console.log('\n%c📝 TEST 3: Setting Valid JWT Token', 'font-size: 14px; font-weight: bold; color: #ffaa00');

const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

localStorage.setItem('appshield_session', JSON.stringify({
  token: validToken,
  user: 'admin@appshield.com',
  timestamp: Date.now(),
  expiresAt: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
}));

console.log('✅ Valid JWT token set in appshield_session');
console.log('Token preview:', validToken.substring(0, 40) + '...');

// Test 4: Display Current State
console.log('\n%c📝 TEST 4: Current localStorage State', 'font-size: 14px; font-weight: bold; color: #ffaa00');

const authKeys = ['appshield_session', 'appshield_user', 'accessToken', 'auth_token'];
authKeys.forEach(key => {
  const value = localStorage.getItem(key);
  if (value) {
    try {
      const parsed = JSON.parse(value);
      console.log(`🔑 ${key}:`, {
        ...parsed,
        token: parsed.token ? '***' + parsed.token.slice(-10) : 'N/A',
        password: parsed.password ? '❌ INSECURE - FOUND!' : '✅ Not present'
      });
    } catch {
      console.log(`📝 ${key}:`, value.substring(0, 30) + '...');
    }
  } else {
    console.log(`⚪ ${key}: (empty)`);
  }
});

// Test 5: Authentication Status
console.log('\n%c📝 TEST 5: Authentication Status Check', 'font-size: 14px; font-weight: bold; color: #ffaa00');

// Check if token exists
const hasSession = localStorage.getItem('appshield_session');
const hasUser = localStorage.getItem('appshield_user');
const hasAccessToken = localStorage.getItem('accessToken');

console.log('Token locations:');
console.log(`   appshield_session: ${hasSession ? '✅ Present' : '❌ Missing'}`);
console.log(`   appshield_user: ${hasUser ? '✅ Present' : '❌ Missing'}`);
console.log(`   accessToken: ${hasAccessToken ? '✅ Present' : '❌ Missing'}`);

// Test 6: Network Request Verification
console.log('\n%c📝 TEST 6: Network Request Verification', 'font-size: 14px; font-weight: bold; color: #ffaa00');
console.log('Instructions:');
console.log('1. Reload the page (Ctrl+R or F5)');
console.log('2. Open DevTools → Network tab');
console.log('3. Click any API request (e.g., /api/stats, /api/events)');
console.log('4. Click "Headers" tab');
console.log('5. Scroll to "Request Headers" section');
console.log('6. Verify you see:');
console.log('   ✅ Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
console.log('   ✅ Content-Type: application/json');

// Test 7: Console Output Verification
console.log('\n%c📝 TEST 7: Expected Console Output After Reload', 'font-size: 14px; font-weight: bold; color: #ffaa00');
console.log('After reloading, you should see:');
console.log(`
🔒 Security Initialization
  🛡️ Running security checks...
  ⚠️ SECURITY: Password found in "test_security" - removing it
  ✅ Cleaned "test_security" - password removed
  🔐 Authentication Status: ✅ Authenticated
  👤 Current User: admin@appshield.com
  🎫 Token Preview: ***ssw5c
  📡 Auth event listeners registered
  ✅ Security initialization complete

🔑 Interceptor Active: Token found in "appshield_session"
📝 Token preview: eyJhbGciOiJIUzI1NiI...

➡️ HTTP Request: GET http://localhost:8088/api/stats
  🌐 URL: http://localhost:8088/api/stats
  📋 Method: GET
  📤 Headers: {Authorization: "Bearer eyJ...", Content-Type: "..."}
  📦 Has Body: false

⬅️ HTTP Response: 200 OK
  🌐 URL: http://localhost:8088/api/stats
  📊 Status: 200 OK
  ✅ Success: true
  📥 Body Preview: {"totalRequests":1234,"blockedRequests":56}
`);

// Test 8: Security Audit
console.log('\n%c📝 TEST 8: Security Audit', 'font-size: 14px; font-weight: bold; color: #ffaa00');
console.log('To run security audit after reload, use:');
console.log('%cimport { performSecurityAudit } from "./lib/security-init";\nperformSecurityAudit();', 'background: #222; color: #0f0; padding: 10px;');

// Test 9: Emergency Cleanup
console.log('\n%c📝 TEST 9: Emergency Security Cleanup', 'font-size: 14px; font-weight: bold; color: #ffaa00');
console.log('If you need to clear ALL localStorage (in case of security breach):');
console.log('%cimport { emergencySecurityCleanup } from "./lib/security-init";\nemergencySecurityCleanup();', 'background: #222; color: #f00; padding: 10px;');
console.log('⚠️ WARNING: This will log you out and clear all data');

// Test 10: Summary
console.log('\n%c✅ TEST SUITE SETUP COMPLETE', 'font-size: 16px; font-weight: bold; color: #00ff00');
console.log('\n📋 NEXT STEPS:');
console.log('1. Reload the page (Ctrl+R) to see security cleanup in action');
console.log('2. Check console for security initialization messages');
console.log('3. Open DevTools → Network tab');
console.log('4. Verify Authorization header in API requests');
console.log('5. Verify passwords are removed from localStorage');
console.log('\n🎯 SUCCESS CRITERIA:');
console.log('✅ Security initialization runs on page load');
console.log('✅ Passwords automatically removed from localStorage');
console.log('✅ Valid JWT tokens accepted (not "true" or "false")');
console.log('✅ Authorization header present in all API requests');
console.log('✅ Enhanced logging with emojis in console');
console.log('✅ No passwords visible in DevTools → Application → localStorage');

// Export test functions
(window as any).httpInterceptorTests = {
  setValidToken: () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    localStorage.setItem('appshield_session', JSON.stringify({
      token,
      user: 'admin@appshield.com',
      timestamp: Date.now(),
      expiresAt: Date.now() + (24 * 60 * 60 * 1000)
    }));
    console.log('✅ Valid token set. Reload page to apply.');
  },
  
  setInvalidToken: () => {
    localStorage.setItem('appshield_session', JSON.stringify({
      token: 'true', // ❌ Invalid
      user: 'test'
    }));
    console.log('❌ Invalid token set. Reload page to see rejection.');
  },
  
  setInsecureData: () => {
    localStorage.setItem('appshield_user', JSON.stringify({
      token: 'test_token_123',
      user: 'admin',
      password: 'secret123' // ❌ Insecure
    }));
    console.log('⚠️ Insecure data set. Reload page to see cleanup.');
  },
  
  clearAll: () => {
    localStorage.clear();
    console.log('🗑️ All localStorage cleared.');
  },
  
  showHelp: () => {
    console.log('\n%c📖 Available Test Functions:', 'font-size: 14px; font-weight: bold;');
    console.log('httpInterceptorTests.setValidToken()   - Set valid JWT token');
    console.log('httpInterceptorTests.setInvalidToken() - Set invalid token (will be rejected)');
    console.log('httpInterceptorTests.setInsecureData() - Set data with password (will be cleaned)');
    console.log('httpInterceptorTests.clearAll()        - Clear all localStorage');
    console.log('httpInterceptorTests.showHelp()        - Show this help');
  }
};

console.log('\n%c📚 Quick Test Functions Available:', 'font-size: 14px; font-weight: bold; color: #00aaff');
console.log('Type: %chttpInterceptorTests.showHelp()%c for available commands', 'background: #222; color: #0ff; padding: 2px 5px;', '');

console.log('\n%c🚀 Ready to test! Reload the page when ready.', 'font-size: 16px; font-weight: bold; color: #ffaa00');
