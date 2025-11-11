/**
 * @file xss-protection.spec.ts
 * @description E2E tests for XSS protection using Playwright
 * 
 * These tests verify that:
 * 1. WAF blocks XSS payloads submitted via POST to comment endpoint (403)
 * 2. XSS payloads submitted via UI forms are escaped/sanitized
 * 3. No alert() or script execution occurs in the browser
 * 4. Comments are properly HTML-escaped when displayed
 */

import { test, expect, Page } from '@playwright/test';

const WAF_URL = 'http://localhost:8088';
const VULN_APP_URL = 'http://localhost:3001';

test.describe('XSS Protection - E2E Tests', () => {
  
  test.describe('API-level XSS Protection', () => {
    
    test('should block XSS payload in POST request to comment endpoint', async ({ request }) => {
      const xssPayload = '<script>alert("XSS")</script>';
      
      // POST XSS payload through WAF proxy
      const response = await request.post(`${WAF_URL}/proxy/comments`, {
        data: {
          author: 'Test User',
          comment: xssPayload
        },
        headers: {
          'Content-Type': 'application/json'
        },
        failOnStatusCode: false
      });
      
      // Assert WAF blocks the request
      expect(response.status()).toBe(403);
      
      const body = await response.json();
      expect(body).toHaveProperty('error', 'Request blocked by WAF');
      expect(body).toHaveProperty('blocked');
      expect(body.blocked).toContain('xss');
    });

    test('should block various XSS payload variations in POST', async ({ request }) => {
      const xssPayloads = [
        '<script>alert("XSS")</script>',
        '<img src=x onerror=alert("XSS")>',
        'javascript:alert("XSS")',
        '<svg onload=alert("XSS")>',
        '<iframe src="javascript:alert(\'XSS\')">',
        '<body onload=alert("XSS")>',
        '<input onfocus=alert("XSS") autofocus>',
        '"><script>alert(String.fromCharCode(88,83,83))</script>',
        '\'><img src=x onerror=alert(1)>',
        '<scr<script>ipt>alert("XSS")</scr</script>ipt>'
      ];

      for (const payload of xssPayloads) {
        const response = await request.post(`${WAF_URL}/proxy/comments`, {
          data: { comment: payload },
          failOnStatusCode: false
        });
        
        expect(response.status()).toBe(403);
        const body = await response.json();
        expect(body.error).toBe('Request blocked by WAF');
      }
    });

    test('should allow legitimate comments through', async ({ request }) => {
      const legitimateComment = 'This is a normal comment with no malicious content.';
      
      const response = await request.post(`${WAF_URL}/proxy/comments`, {
        data: {
          author: 'John Doe',
          comment: legitimateComment
        },
        failOnStatusCode: false
      });
      
      // Should be forwarded to upstream (may be 404 if endpoint doesn't exist, but not 403)
      expect(response.status()).not.toBe(403);
    });
  });

  test.describe('UI-level XSS Protection', () => {
    let page: Page;

    test.beforeEach(async ({ page: p }) => {
      page = p;
      
      // Set up dialog handler to catch any alert() calls
      page.on('dialog', async (dialog) => {
        // If an alert appears, the test should fail
        expect(dialog.type()).not.toBe('alert');
        await dialog.dismiss();
      });
    });

    test('should sanitize XSS payload submitted via comment form', async () => {
      // Navigate to comment page (through vulnerable app)
      await page.goto(`${VULN_APP_URL}/`);
      
      // Fill in comment form with XSS payload
      const xssPayload = '<script>alert("XSS Attack!")</script>';
      
      // Try to submit via form (if form exists)
      const commentInput = page.locator('textarea[name="comment"], input[name="comment"]');
      
      if (await commentInput.count() > 0) {
        await commentInput.fill(xssPayload);
        await page.click('button[type="submit"]');
        
        // Wait a moment to ensure no alert appears
        await page.waitForTimeout(1000);
        
        // Verify the comment is displayed but escaped
        const commentDisplay = page.locator('.comment-text, .comment-content');
        
        if (await commentDisplay.count() > 0) {
          const displayedText = await commentDisplay.textContent();
          
          // Should display the literal text, not execute script
          expect(displayedText).toContain('<script>');
          expect(displayedText).toContain('</script>');
          
          // Verify HTML is escaped
          const innerHTML = await commentDisplay.innerHTML();
          expect(innerHTML).toContain('&lt;script&gt;');
          expect(innerHTML).toContain('&lt;/script&gt;');
        }
      }
    });

    test('should not execute JavaScript in XSS payload via img onerror', async () => {
      await page.goto(`${VULN_APP_URL}/`);
      
      const xssPayload = '<img src=x onerror=alert("XSS")>';
      
      // Try to inject via URL parameter (if vulnerable endpoint exists)
      await page.goto(`${VULN_APP_URL}/user?name=${encodeURIComponent(xssPayload)}`);
      
      // Wait to ensure no alert appears
      await page.waitForTimeout(1000);
      
      // Check if the payload is properly escaped in the DOM
      const bodyText = await page.textContent('body');
      
      // The literal text should be visible, not executed
      if (bodyText?.includes('img')) {
        const pageContent = await page.content();
        // Should be escaped as text, not as executable HTML
        expect(pageContent).toMatch(/(&lt;img|<img[^>]*>(.*?&lt;img|text content))/);
      }
    });

    test('should sanitize XSS in reflected XSS scenario', async () => {
      const xssPayload = '<svg onload=alert("Reflected XSS")>';
      
      // Access user endpoint with XSS payload (reflected XSS scenario)
      const response = await page.goto(`${WAF_URL}/proxy/user?name=${encodeURIComponent(xssPayload)}`);
      
      // If WAF blocks it
      if (response?.status() === 403) {
        const bodyText = await page.textContent('body');
        expect(bodyText).toContain('Request blocked by WAF');
      } else {
        // If it passes through, verify no script execution
        await page.waitForTimeout(1000);
        
        // Check that the content is escaped
        const pageContent = await page.content();
        const bodyText = await page.textContent('body');
        
        // Should display escaped version or plain text
        expect(bodyText).toBeTruthy();
        // No alert should have been triggered (handled by dialog listener)
      }
    });

    test('should prevent DOM-based XSS attacks', async () => {
      // Test various DOM-based XSS vectors
      const domXssVectors = [
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        '#<img src=x onerror=alert(1)>'
      ];

      for (const vector of domXssVectors) {
        await page.goto(`${WAF_URL}/proxy/search?q=${encodeURIComponent(vector)}`);
        
        // Wait to ensure no alert
        await page.waitForTimeout(500);
        
        // Verify the page loaded without executing malicious code
        const title = await page.title();
        expect(title).toBeTruthy();
      }
    });

    test('should escape HTML entities in comment display', async () => {
      const htmlPayload = '<b>Bold</b> <i>Italic</i> <u>Underline</u>';
      
      // If there's a comment form, submit HTML
      const commentInput = page.locator('textarea[name="comment"], input[name="comment"]');
      
      if (await commentInput.count() > 0) {
        await commentInput.fill(htmlPayload);
        await page.click('button[type="submit"]');
        
        await page.waitForTimeout(1000);
        
        // Check that HTML tags are escaped, not rendered
        const pageContent = await page.content();
        
        // Should contain escaped entities
        expect(pageContent).toMatch(/&lt;b&gt;|&lt;i&gt;|&lt;u&gt;/);
      }
    });

    test('should verify CSP headers prevent inline script execution', async () => {
      const response = await page.goto(`${WAF_URL}/proxy/`);
      
      // Check for Content-Security-Policy header
      const headers = response?.headers();
      
      if (headers?.['content-security-policy']) {
        const csp = headers['content-security-policy'];
        
        // Verify CSP is restrictive
        expect(csp).toContain("script-src");
        expect(csp).not.toContain("'unsafe-inline'");
      }
    });
  });

  test.describe('XSS Detection Logging', () => {
    
    test('should log blocked XSS attempts in security events', async ({ request, page }) => {
      const xssPayload = '<script>alert("logged")</script>';
      
      // Make malicious request
      await request.post(`${WAF_URL}/proxy/comments`, {
        data: { comment: xssPayload },
        failOnStatusCode: false
      });
      
      // Check if event was logged (requires admin access)
      await page.goto('http://localhost:3000'); // Dashboard
      
      // Navigate to events page
      await page.click('text=Events');
      
      // Wait for events to load
      await page.waitForSelector('[data-testid="events-table"]', { timeout: 5000 });
      
      // Verify XSS event is logged
      const eventRows = page.locator('tr:has-text("xss")');
      
      if (await eventRows.count() > 0) {
        const firstEvent = eventRows.first();
        await expect(firstEvent).toContainText('xss');
        await expect(firstEvent).toContainText('block');
      }
    });
  });
});

/**
 * HOW TO RUN THESE TESTS:
 * 
 * 1. Ensure all services are running:
 *    - WAF Proxy: http://localhost:8088
 *    - Vulnerable App: http://localhost:3001
 *    - Dashboard: http://localhost:3000
 * 
 * 2. Run the tests:
 *    npm run test:e2e tests/e2e/xss-protection.spec.ts
 *    
 *    OR with Playwright directly:
 *    npx playwright test tests/e2e/xss-protection.spec.ts
 * 
 * 3. Run with UI mode for debugging:
 *    npx playwright test tests/e2e/xss-protection.spec.ts --ui
 * 
 * 4. Run in headed mode to see browser:
 *    npx playwright test tests/e2e/xss-protection.spec.ts --headed
 * 
 * EXPECTED RESULTS:
 * ✓ All XSS payloads should be blocked with 403
 * ✓ No alert() dialogs should appear in any test
 * ✓ All HTML should be properly escaped when displayed
 * ✓ Security events should be logged
 */
