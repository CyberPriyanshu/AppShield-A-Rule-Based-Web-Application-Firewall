import request from 'supertest';
import { testDb } from '../fixtures/test-database';
import { 
  TEST_WAF_URL, 
  TEST_TARGET_URL, 
  TEST_ADMIN_TOKEN,
  adminHeaders,
  commonHeaders,
  testPayloads,
  HTTP_STATUS,
  sleep
} from '../fixtures/test-helpers';

// Integration tests for WAF Proxy
describe('WAF Proxy - Integration Tests', () => {
  const wafApp = TEST_WAF_URL;
  const targetApp = TEST_TARGET_URL;

  beforeAll(async () => {
    await testDb.setup();
    // Wait for services to be ready
    await sleep(2000);
  });

  afterAll(async () => {
    await testDb.teardown();
  });

  beforeEach(async () => {
    // Reset rules before each test
    await testDb.getPrisma().wafRule.deleteMany();
    await testDb.getPrisma().wafEvent.deleteMany();
  });

  describe('Health Check Endpoints', () => {
    test('WAF proxy health endpoint should respond', async () => {
      const response = await request(wafApp)
        .get('/health')
        .expect(HTTP_STATUS.OK);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });

    test('Metrics endpoint should be accessible', async () => {
      const response = await request(wafApp)
        .get('/metrics')
        .expect(HTTP_STATUS.OK);

      expect(response.text).toContain('appshield_requests_total');
      expect(response.text).toContain('appshield_blocked_total');
    });
  });

  describe('Admin API Endpoints', () => {
    test('should require authentication for admin endpoints', async () => {
      await request(wafApp)
        .get('/admin/rules')
        .expect(HTTP_STATUS.UNAUTHORIZED);
    });

    test('should accept valid admin token', async () => {
      const response = await request(wafApp)
        .get('/admin/rules')
        .set(adminHeaders)
        .expect(HTTP_STATUS.OK);

      expect(Array.isArray(response.body)).toBe(true);
    });

    test('should reload rules via admin endpoint', async () => {
      const response = await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders)
        .expect(HTTP_STATUS.OK);

      expect(response.body).toHaveProperty('message', 'Rules reloaded successfully');
      expect(response.body).toHaveProperty('timestamp');
    });

    test('should fetch security events via admin endpoint', async () => {
      const response = await request(wafApp)
        .get('/admin/events')
        .set(adminHeaders)
        .expect(HTTP_STATUS.OK);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('WAF Rule Enforcement', () => {
    beforeEach(async () => {
      // Create test rules
      await testDb.createRule({
        id: 'sql-injection-test',
        name: 'SQL Injection Test Rule',
        pattern: '(?i)(union|select|insert|update|delete|drop|create|alter)',
        action: 'block',
        priority: 1,
        enabled: true,
        description: 'Test SQL injection rule'
      });

      await testDb.createRule({
        id: 'xss-test',
        name: 'XSS Test Rule',
        pattern: '(?i)(<script|javascript:|vbscript:|onload=|onerror=)',
        action: 'block',
        priority: 2,
        enabled: true,
        description: 'Test XSS rule'
      });

      // Reload rules
      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders);
    });

    test('should block SQL injection attempts', async () => {
      const maliciousPayload = "admin' OR '1'='1'--";
      
      const response = await request(wafApp)
        .post('/proxy/login')
        .set(commonHeaders)
        .send(`username=${encodeURIComponent(maliciousPayload)}&password=test`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      expect(response.body).toHaveProperty('ruleId', 'sql-injection-test');
    });

    test('should block XSS attempts', async () => {
      const xssPayload = '<script>alert("XSS")</script>';
      
      const response = await request(wafApp)
        .get(`/proxy/search?q=${encodeURIComponent(xssPayload)}`)
        .set(commonHeaders)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      expect(response.body).toHaveProperty('ruleId', 'xss-test');
    });

    test('should allow legitimate requests', async () => {
      const response = await request(wafApp)
        .post('/proxy/login')
        .set('Content-Type', 'application/json')
        .send({ username: 'testuser', password: 'password123' })
        .expect(HTTP_STATUS.OK);

      // Request should be proxied to target app
      expect(response.headers).toHaveProperty('x-waf-status', 'passed');
    });

    test('should log security events', async () => {
      // Make a malicious request
      await request(wafApp)
        .get(`/proxy/search?q=${encodeURIComponent('<script>alert("test")</script>')}`)
        .set(commonHeaders)
        .expect(HTTP_STATUS.FORBIDDEN);

      // Check if event was logged
      const events = await testDb.getPrisma().wafEvent.findMany();
      expect(events).toHaveLength(1);
      expect(events[0]).toHaveProperty('action', 'block');
    });
  });

  describe('Comprehensive Attack Testing', () => {
    beforeEach(async () => {
      // Create comprehensive rules
      await testDb.createRule({
        id: 'comprehensive-sql',
        name: 'Comprehensive SQL Injection',
        pattern: '(?i)(union|select|insert|update|delete|drop|create|alter|exec|execute|sp_|xp_|waitfor|delay)',
        action: 'block',
        priority: 1,
        enabled: true,
        description: 'Comprehensive SQL injection detection'
      });

      await testDb.createRule({
        id: 'comprehensive-xss',
        name: 'Comprehensive XSS',
        pattern: '(?i)(<script|</script|javascript:|vbscript:|onload=|onerror=|onclick=|onmouseover=|onfocus=|onchange=)',
        action: 'block',
        priority: 2,
        enabled: true,
        description: 'Comprehensive XSS detection'
      });

      await testDb.createRule({
        id: 'path-traversal',
        name: 'Path Traversal',
        pattern: '(?i)(\\.\\.[\\/\\\\]|\\.\\.%2f|\\.\\.%5c|%2e%2e[\\/\\\\])',
        action: 'block',
        priority: 3,
        enabled: true,
        description: 'Path traversal detection'
      });

      await testDb.createRule({
        id: 'command-injection',
        name: 'Command Injection',
        pattern: '(?i)(;|\\||&|`|\\$\\(|\\$\\{)',
        action: 'block',
        priority: 4,
        enabled: true,
        description: 'Command injection detection'
      });

      // Reload rules
      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders);
    });

    test('should block all SQL injection payloads', async () => {
      for (const payload of testPayloads.sqlInjection) {
        const response = await request(wafApp)
          .post('/proxy/login')
          .set('Content-Type', 'application/x-www-form-urlencoded')
          .send(`username=${encodeURIComponent(payload)}&password=test`);

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      }
    });

    test('should block all XSS payloads', async () => {
      for (const payload of testPayloads.xss) {
        const response = await request(wafApp)
          .get(`/proxy/search?q=${encodeURIComponent(payload)}`)
          .set(commonHeaders);

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      }
    });

    test('should block all path traversal payloads', async () => {
      for (const payload of testPayloads.pathTraversal) {
        const response = await request(wafApp)
          .get(`/proxy/download?file=${encodeURIComponent(payload)}`)
          .set(commonHeaders);

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      }
    });

    test('should block all command injection payloads', async () => {
      for (const payload of testPayloads.commandInjection) {
        const response = await request(wafApp)
          .post('/proxy/ping')
          .set('Content-Type', 'application/json')
          .send({ host: payload });

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      }
    });
  });

  describe('Performance and Load Testing', () => {
    beforeEach(async () => {
      await testDb.createRule({
        id: 'performance-test-rule',
        name: 'Performance Test Rule',
        pattern: 'malicious_pattern_that_wont_match',
        action: 'block',
        priority: 1,
        enabled: true,
        description: 'Performance testing rule'
      });

      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders);
    });

    test('should handle multiple concurrent requests', async () => {
      const promises = [];
      const requestCount = 10;

      for (let i = 0; i < requestCount; i++) {
        promises.push(
          request(wafApp)
            .get(`/proxy/test?id=${i}`)
            .set(commonHeaders)
        );
      }

      const responses = await Promise.all(promises);
      
      // All requests should be processed
      expect(responses).toHaveLength(requestCount);
      responses.forEach(response => {
        expect([HTTP_STATUS.OK, HTTP_STATUS.NOT_FOUND]).toContain(response.status);
      });
    });

    test('should maintain performance under load', async () => {
      const startTime = Date.now();
      
      const promises = [];
      for (let i = 0; i < 50; i++) {
        promises.push(
          request(wafApp)
            .get('/proxy/health')
            .set(commonHeaders)
        );
      }

      await Promise.all(promises);
      
      const endTime = Date.now();
      const totalTime = endTime - startTime;
      
      // Should complete 50 requests in under 5 seconds
      expect(totalTime).toBeLessThan(5000);
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed requests gracefully', async () => {
      const response = await request(wafApp)
        .post('/proxy/test')
        .set('Content-Type', 'application/json')
        .send('invalid-json{')
        .expect(HTTP_STATUS.BAD_REQUEST);

      expect(response.body).toHaveProperty('error');
    });

    test('should handle oversized requests', async () => {
      const largePayload = 'x'.repeat(2 * 1024 * 1024); // 2MB payload
      
      const response = await request(wafApp)
        .post('/proxy/upload')
        .set('Content-Type', 'text/plain')
        .send(largePayload);

      // Should either block or handle gracefully
      expect([
        HTTP_STATUS.BAD_REQUEST,
        HTTP_STATUS.FORBIDDEN,
        HTTP_STATUS.REQUEST_TOO_LARGE
      ]).toContain(response.status);
    });

    test('should handle invalid admin tokens', async () => {
      const response = await request(wafApp)
        .get('/admin/rules')
        .set('Authorization', 'Bearer invalid-token')
        .expect(HTTP_STATUS.UNAUTHORIZED);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Logging and Monitoring', () => {
    beforeEach(async () => {
      await testDb.createRule({
        id: 'logging-test-rule',
        name: 'Logging Test Rule',
        pattern: 'trigger_log',
        action: 'log',
        priority: 1,
        enabled: true,
        description: 'Rule for testing logging'
      });

      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders);
    });

    test('should log security events for log action', async () => {
      await request(wafApp)
        .get('/proxy/test?param=trigger_log')
        .set(commonHeaders);

      const events = await testDb.getPrisma().wafEvent.findMany();
      expect(events).toHaveLength(1);
      expect(events[0]).toHaveProperty('action', 'log');
    });

    test('metrics should update with request counts', async () => {
      // Make some requests
      await request(wafApp).get('/proxy/test1').set(commonHeaders);
      await request(wafApp).get('/proxy/test2').set(commonHeaders);
      await request(wafApp).get('/proxy/test3').set(commonHeaders);

      const metricsResponse = await request(wafApp)
        .get('/metrics')
        .expect(HTTP_STATUS.OK);

      expect(metricsResponse.text).toContain('appshield_requests_total');
      // Should have at least 3 requests recorded
      expect(metricsResponse.text).toMatch(/appshield_requests_total.*[3-9]/);
    });
  });

  describe('Rule Management', () => {
    test('should create and apply new rules dynamically', async () => {
      // Create a new rule via API (if implemented) or database
      await testDb.createRule({
        id: 'dynamic-rule',
        name: 'Dynamic Test Rule',
        pattern: 'dynamic_test_pattern',
        action: 'block',
        priority: 1,
        enabled: true,
        description: 'Dynamically created rule'
      });

      // Reload rules
      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders)
        .expect(HTTP_STATUS.OK);

      // Test the new rule
      const response = await request(wafApp)
        .get('/proxy/test?param=dynamic_test_pattern')
        .set(commonHeaders)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('ruleId', 'dynamic-rule');
    });

    test('should handle rule priority changes', async () => {
      // Create two rules with different priorities
      await testDb.createRule({
        id: 'high-priority',
        name: 'High Priority Rule',
        pattern: 'test_priority',
        action: 'block',
        priority: 1,
        enabled: true,
        description: 'High priority rule'
      });

      await testDb.createRule({
        id: 'low-priority',
        name: 'Low Priority Rule',
        pattern: 'test_priority',
        action: 'log',
        priority: 2,
        enabled: true,
        description: 'Low priority rule'
      });

      await request(wafApp)
        .post('/admin/reload')
        .set(adminHeaders);

      // Should match high priority rule first
      const response = await request(wafApp)
        .get('/proxy/test?param=test_priority')
        .set(commonHeaders)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('ruleId', 'high-priority');
    });
  });
});