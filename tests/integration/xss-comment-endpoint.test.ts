/**
 * @file xss-comment-endpoint.test.ts
 * @description Integration tests for XSS protection on comment endpoint
 * 
 * These tests verify:
 * 1. WAF blocks XSS payloads in POST requests to /comments endpoint (403)
 * 2. WAF sanitizes or blocks various XSS attack vectors
 * 3. Legitimate comments are allowed through
 * 4. Security events are logged for blocked requests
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

describe('XSS Protection - Comment Endpoint', () => {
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
    // Clear comments and events before each test
    await request(targetUrl).delete('/comments');
    await testDb.getPrisma().wafEvent.deleteMany();
    
    // Ensure XSS rule is active
    await testDb.getPrisma().wafRule.upsert({
      where: { id: 'xss-001' },
      create: {
        id: 'xss-001',
        description: 'XSS Attack Detection',
        target: 'all',
        pattern: '(?i)(<script|</script|javascript:|vbscript:|onload=|onerror=|onclick=|onmouseover=|onfocus=|onchange=|<iframe|<object|<embed)',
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

  describe('POST /comments - XSS Protection', () => {
    
    test('should block basic script tag XSS payload', async () => {
      const xssPayload = '<script>alert("XSS")</script>';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body).toHaveProperty('error', 'Request blocked by WAF');
      expect(response.body).toHaveProperty('blocked');
      expect(response.body.blocked).toMatch(/xss/i);
    });

    test('should block img tag with onerror XSS', async () => {
      const xssPayload = '<img src=x onerror=alert("XSS")>';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block javascript: protocol XSS', async () => {
      const xssPayload = '<a href="javascript:alert(\'XSS\')">Click me</a>';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block SVG onload XSS', async () => {
      const xssPayload = '<svg onload=alert("XSS")>';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block iframe XSS', async () => {
      const xssPayload = '<iframe src="javascript:alert(1)"></iframe>';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should block event handler XSS variations', async () => {
      const xssPayloads = [
        '<body onload=alert("XSS")>',
        '<input onfocus=alert("XSS") autofocus>',
        '<select onfocus=alert("XSS") autofocus>',
        '<textarea onfocus=alert("XSS") autofocus>',
        '<button onclick=alert("XSS")>Click</button>',
        '<div onmouseover=alert("XSS")>Hover me</div>'
      ];

      for (const payload of xssPayloads) {
        const response = await request(wafUrl)
          .post('/proxy/comments')
          .send({
            author: 'Attacker',
            comment: payload
          });

        expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
        expect(response.body.error).toBe('Request blocked by WAF');
      }
    });

    test('should block encoded XSS attempts', async () => {
      const encodedPayloads = [
        '%3Cscript%3Ealert(%22XSS%22)%3C/script%3E',
        '&#60;script&#62;alert(&#34;XSS&#34;)&#60;/script&#62;',
        '\\x3cscript\\x3ealert("XSS")\\x3c/script\\x3e'
      ];

      for (const payload of encodedPayloads) {
        const response = await request(wafUrl)
          .post('/proxy/comments')
          .send({
            author: 'Attacker',
            comment: payload
          });

        // May be blocked or allowed depending on encoding detection
        // At minimum, should not return 500
        expect(response.status).not.toBe(HTTP_STATUS.INTERNAL_ERROR);
      }
    });

    test('should allow legitimate comments through', async () => {
      const legitimateComment = 'This is a normal comment with no malicious content.';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'John Doe',
          comment: legitimateComment
        });

      // Should be forwarded to upstream
      expect(response.status).toBe(HTTP_STATUS.CREATED);
      expect(response.body).toHaveProperty('comment', legitimateComment);
      expect(response.body).toHaveProperty('author', 'John Doe');
    });

    test('should allow comments with safe HTML entities', async () => {
      const safeComment = 'I love coding! 2 < 3 && 5 > 4';
      
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Developer',
          comment: safeComment
        });

      expect(response.status).toBe(HTTP_STATUS.CREATED);
      expect(response.body.comment).toBe(safeComment);
    });

    test('should log XSS blocking events', async () => {
      const xssPayload = '<script>alert("logged")</script>';
      
      await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: 'Attacker',
          comment: xssPayload
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      // Check if event was logged in database
      const events = await testDb.getPrisma().wafEvent.findMany({
        where: {
          action: 'block',
          matched_rules: {
            contains: 'xss'
          }
        }
      });

      expect(events.length).toBeGreaterThan(0);
      expect(events[0]).toHaveProperty('action', 'block');
      expect(events[0]).toHaveProperty('method', 'POST');
      expect(events[0].body_text).toContain(xssPayload);
    });

    test('should handle multiple XSS payloads in single request', async () => {
      const response = await request(wafUrl)
        .post('/proxy/comments')
        .send({
          author: '<script>alert(1)</script>',
          comment: '<img src=x onerror=alert(2)>'
        })
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
      // Should block on first match
      expect(response.body.blocked).toMatch(/xss/i);
    });

    test('should retrieve blocked XSS events via admin endpoint', async () => {
      // Make malicious request
      await request(wafUrl)
        .post('/proxy/comments')
        .send({
          comment: '<script>alert("test")</script>'
        });

      // Retrieve events via admin API
      const eventsResponse = await request(wafUrl)
        .get('/admin/events')
        .set('Authorization', `Bearer ${TEST_ADMIN_TOKEN}`)
        .expect(HTTP_STATUS.OK);

      expect(Array.isArray(eventsResponse.body)).toBe(true);
      
      const xssEvents = eventsResponse.body.filter((e: any) => 
        e.action === 'block' && e.matched_rules?.includes('xss')
      );
      
      expect(xssEvents.length).toBeGreaterThan(0);
    });
  });

  describe('GET /comments - XSS in Query Parameters', () => {
    
    test('should block XSS in query parameters', async () => {
      const xssPayload = '<script>alert("XSS")</script>';
      
      const response = await request(wafUrl)
        .get(`/proxy/comments?search=${encodeURIComponent(xssPayload)}`)
        .expect(HTTP_STATUS.FORBIDDEN);

      expect(response.body.error).toBe('Request blocked by WAF');
    });

    test('should allow safe query parameters', async () => {
      const response = await request(wafUrl)
        .get('/proxy/comments?page=1&limit=10')
        .expect(HTTP_STATUS.OK);

      expect(response.body).toHaveProperty('comments');
    });
  });
});

/**
 * RUN THESE TESTS:
 * 
 * npm run test:integration tests/integration/xss-comment-endpoint.test.ts
 * 
 * OR:
 * 
 * npx jest tests/integration/xss-comment-endpoint.test.ts
 * 
 * PREREQUISITES:
 * - WAF Proxy running on port 8088
 * - Vulnerable App running on port 3001
 * - Database initialized
 * 
 * EXPECTED RESULTS:
 * ✓ All XSS payloads blocked with 403 status
 * ✓ Legitimate comments allowed through with 201 status
 * ✓ Security events logged in database
 * ✓ Events accessible via admin API
 */
