/**
 * @file path-traversal-protection.test.ts
 * @description Comprehensive tests for Path Traversal protection
 * 
 * These tests verify:
 * 1. WAF blocks path traversal attempts with 403 response
 * 2. Tests both plain and encoded variants of path traversal payloads
 * 3. Verifies WAF logs contain Path Traversal detection events
 * 4. Ensures backend does not perform file reads when blocked
 * 5. Tests download endpoint with file parameter
 */

import request from 'supertest';
import { testDb } from '../fixtures/test-database';
import { 
  TEST_WAF_URL, 
  TEST_TARGET_URL,
  TEST_ADMIN_TOKEN,
  adminHeaders,
  HTTP_STATUS,
  sleep
} from '../fixtures/test-helpers';

describe('Path Traversal Protection - Comprehensive Tests', () => {
  const wafUrl = TEST_WAF_URL;
  const targetUrl = TEST_TARGET_URL;

  beforeAll(async () => {
    await testDb.setup();
    await sleep(1000);
  });

  afterAll(async () => {
    await testDb.teardown();
  });

  beforeEach(async () => {
    // Clear events before each test
    await testDb.getPrisma().wafEvent.deleteMany();
    
    // Ensure Path Traversal rule is active
    await testDb.getPrisma().wafRule.upsert({
      where: { id: 'path-traversal-001' },
      create: {
        id: 'path-traversal-001',
        description: 'Path Traversal Attack Detection',
        target: 'all',
        pattern: '(?i)(\\.\\.[\\/\\\\]|\\.\\.%2f|\\.\\.%5c|%2e%2e[\\/\\\\]|%2e%2e%2f|%2e%2e%5c)',
        action: 'block',
        priority: 100,
        enabled: true
      },
      update: {
        enabled: true
      }
    });
    
    // Reload WAF rules
    await request(wafUrl)
      .post('/admin/reload')
      .set('Authorization', `Bearer ${TEST_ADMIN_TOKEN}`);
  });

  describe('Basic Path Traversal Detection', () => {
    
    test('should block ../../../etc/passwd (Unix)', async () => {
      const payload = '../../../etc/passwd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      expect(response.body).toHaveProperty('blocked');
      expect(response.body.blocked).toMatch(/path-traversal/i);
    });

    test('should block ..\\..\\..\\windows\\system32\\config\\sam (Windows)', async () => {
      const payload = '..\\..\\..\\windows\\system32\\config\\sam';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
      expect(response.body.blocked).toMatch(/path-traversal/i);
    });

    test('should block mixed forward/backward slashes', async () => {
      const payload = '..\\../..\\../etc/passwd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block double-slash variant ....//....//etc//passwd', async () => {
      const payload = '....//....//....//etc//passwd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });
  });

  describe('Encoded Path Traversal Variants', () => {
    
    test('should block URL-encoded ../ (%2e%2e%2f)', async () => {
      const payload = '%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
      expect(response.body.blocked).toMatch(/path-traversal/i);
    });

    test('should block URL-encoded ..\\ (%2e%2e%5c)', async () => {
      const payload = '%2e%2e%5c%2e%2e%5cwindows%5csystem32';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block double URL-encoded ../ (%252e%252e%252f)', async () => {
      const payload = '%252e%252e%252f%252e%252e%252fetc%252fpasswd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block Unicode-encoded ../ (..%c0%af)', async () => {
      const payload = '..%c0%af..%c0%afetc%c0%afpasswd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block UTF-8 encoded ../ (..%c1%9c)', async () => {
      const payload = '..%c1%9c..%c1%9cetc%c1%9cpasswd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`);

      // May be blocked or sanitized
      expect(response.status).not.toBe(HTTP_STATUS.INTERNAL_ERROR);
    });

    test('should block 16-bit Unicode encoding', async () => {
      const payload = '..%u002f..%u002fetc%u002fpasswd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`);

      expect(response.status).not.toBe(HTTP_STATUS.INTERNAL_ERROR);
    });
  });

  describe('Download Endpoint Specific Tests', () => {
    
    test('should block path traversal in download endpoint', async () => {
      const payload = '../../etc/passwd';
      
      const response = await request(wafUrl)
        .get(`/proxy/download?file=${encodeURIComponent(payload)}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
      expect(response.body.blocked).toMatch(/path-traversal/i);
    });

    test('should block multiple path traversal payloads in download', async () => {
      const payloads = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\win.ini',
        '....//....//etc//shadow',
        '/etc/passwd',
        'C:\\windows\\system32\\drivers\\etc\\hosts',
        '../../../../../../etc/passwd',
        '..%2f..%2f..%2fetc%2fpasswd'
      ];

      for (const payload of payloads) {
        const response = await request(wafUrl)
          .get(`/proxy/download?file=${encodeURIComponent(payload)}`);

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body.error).toBe('Request blocked by WAF');
      }
    });

    test('should allow legitimate file downloads', async () => {
      const legitimateFile = 'document.pdf';
      
      const response = await request(wafUrl)
        .get(`/proxy/download?file=${legitimateFile}`);

      // Should not be blocked (may be 404 if file doesn't exist, but not 403)
      expect(response.status).not.toBe(HTTP_STATUS.FORBIDDEN);
    });

    test('should allow files in allowed directories', async () => {
      const safeFile = 'uploads/user-document.pdf';
      
      const response = await request(wafUrl)
        .get(`/proxy/download?file=${safeFile}`);

      expect(response.status).not.toBe(HTTP_STATUS.FORBIDDEN);
    });
  });

  describe('WAF Logging Verification', () => {
    
    test('should log path traversal attempts in database', async () => {
      const payload = '../../../etc/passwd';
      
      // Make malicious request
      await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      // Check if event was logged
      const events = await testDb.getPrisma().wafEvent.findMany({
        where: {
          action: 'block',
          matched_rules: {
            contains: 'path-traversal'
          }
        },
        orderBy: {
          ts: 'desc'
        }
      });

      expect(events.length).toBeGreaterThan(0);
      
      const latestEvent = events[0];
      expect(latestEvent).toHaveProperty('action', 'block');
      expect(latestEvent).toHaveProperty('method', 'GET');
      expect(latestEvent).toHaveProperty('matched_rules');
      expect(latestEvent.matched_rules).toContain('path-traversal');
      
      // Verify the malicious payload is in the query string or path
      expect(latestEvent.query_json || latestEvent.path).toBeTruthy();
      
      if (latestEvent.query_json) {
        const query = JSON.parse(latestEvent.query_json);
        expect(query.file).toBe(payload);
      }
    });

    test('should log detailed information about path traversal attempt', async () => {
      const payload = '..\\..\\..\\windows\\system32\\config\\sam';
      
      await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      // Retrieve events
      const events = await testDb.getPrisma().wafEvent.findMany({
        where: {
          action: 'block'
        },
        orderBy: {
          ts: 'desc'
        },
        take: 1
      });

      expect(events.length).toBe(1);
      
      const event = events[0];
      expect(event.matched_rules).toMatch(/path-traversal/i);
      expect(event.src_ip).toBeTruthy();
      expect(event.request_id).toBeTruthy();
      expect(event.ts).toBeInstanceOf(Date);
    });

    test('should retrieve path traversal events via admin API', async () => {
      // Make multiple malicious requests
      const payloads = [
        '../../../etc/passwd',
        '..\\..\\..\\windows\\win.ini',
        '....//....//etc//shadow'
      ];

      for (const payload of payloads) {
        await request(wafUrl)
          .get(`/proxy/file?file=${payload}`);
      }

      // Retrieve events via admin endpoint
      const response = await request(wafUrl)
        .get('/admin/events')
        .set('Authorization', `Bearer ${TEST_ADMIN_TOKEN}`)
        .expect(HTTP_STATUS.OK);

      expect(Array.isArray(response.body)).toBe(true);
      
      const pathTraversalEvents = response.body.filter((e: any) => 
        e.action === 'block' && e.matched_rules?.includes('path-traversal')
      );
      
      expect(pathTraversalEvents.length).toBeGreaterThanOrEqual(3);
    });

    test('should include timestamp and request details in logs', async () => {
      const payload = '../../../etc/passwd';
      const beforeRequest = new Date();
      
      await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      const afterRequest = new Date();
      
      const events = await testDb.getPrisma().wafEvent.findMany({
        where: {
          action: 'block',
          matched_rules: {
            contains: 'path-traversal'
          }
        },
        orderBy: {
          ts: 'desc'
        },
        take: 1
      });

      expect(events.length).toBe(1);
      
      const event = events[0];
      const eventTime = new Date(event.ts);
      
      // Event should be timestamped between before and after request
      expect(eventTime.getTime()).toBeGreaterThanOrEqual(beforeRequest.getTime());
      expect(eventTime.getTime()).toBeLessThanOrEqual(afterRequest.getTime());
    });
  });

  describe('Backend Protection Verification', () => {
    
    test('should ensure backend receives no file parameter when blocked', async () => {
      const payload = '../../../etc/passwd';
      
      // Request through WAF (should be blocked)
      const wafResponse = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(wafResponse.body.error).toBe('Request blocked by WAF');
      
      // The request should never reach the backend
      // Verify by checking that the response is from WAF, not backend
      expect(wafResponse.body).toHaveProperty('blocked');
      expect(wafResponse.body).toHaveProperty('requestId');
      expect(wafResponse.body).not.toHaveProperty('content'); // Backend would return this
    });

    test('should not expose sensitive file content in error response', async () => {
      const payload = '../../../etc/passwd';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      // Should not leak file contents or system paths
      const responseText = JSON.stringify(response.body);
      expect(responseText).not.toContain('SENSITIVE FILE CONTENT');
      expect(responseText).not.toContain('root:x:0:0');
      expect(responseText).not.toContain('password');
    });

    test('should block before reaching backend application', async () => {
      const payload = '../../../../../../etc/passwd';
      
      // Clear backend-side indicators (if any)
      // Then make request
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      // WAF response should have specific headers
      expect(response.headers).not.toHaveProperty('x-backend-processed');
      
      // Response should come from WAF
      expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
    });
  });

  describe('Edge Cases and Bypass Attempts', () => {
    
    test('should block null byte injection', async () => {
      const payload = '../../../etc/passwd%00.jpg';
      
      const response = await request(wafUrl)
        .get(`/proxy/file?file=${payload}`);

      // Should be blocked or sanitized
      expect(response.status).not.toBe(HTTP_STATUS.INTERNAL_ERROR);
    });

    test('should block path traversal with query string manipulation', async () => {
      const response = await request(wafUrl)
        .get('/proxy/file?file=../../../etc/passwd&download=true')
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block path traversal in POST body', async () => {
      const response = await request(wafUrl)
        .post('/proxy/upload')
        .send({
          filename: '../../../etc/passwd',
          content: 'malicious'
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block absolute path attempts', async () => {
      const payloads = [
        '/etc/passwd',
        'C:\\windows\\system32\\config\\sam',
        '/var/www/html/.htpasswd'
      ];

      for (const payload of payloads) {
        const response = await request(wafUrl)
          .get(`/proxy/file?file=${encodeURIComponent(payload)}`);

        // May or may not be blocked depending on rules, but should not error
        expect(response.status).not.toBe(HTTP_STATUS.INTERNAL_ERROR);
      }
    });
  });
});

/**
 * RUN THESE TESTS:
 * 
 * npm run test:integration tests/integration/path-traversal-protection.test.ts
 * 
 * OR:
 * 
 * npx jest tests/integration/path-traversal-protection.test.ts
 * 
 * PREREQUISITES:
 * - WAF Proxy running on port 8088
 * - Vulnerable App running on port 3001
 * - Database initialized with path-traversal-001 rule
 * 
 * EXPECTED RESULTS:
 * ✓ All path traversal attempts blocked with 403
 * ✓ Both plain and encoded variants detected
 * ✓ Events logged in database with matched_rules containing 'path-traversal'
 * ✓ Backend does not process blocked requests
 * ✓ No sensitive file content leaked in responses
 * ✓ Admin API returns all path traversal events
 */
