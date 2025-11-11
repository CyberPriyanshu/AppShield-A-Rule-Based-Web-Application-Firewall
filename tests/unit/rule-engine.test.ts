import { evaluateRequest, loadRules } from '@appshield/rule-engine';
import type { WafRule } from '@appshield/shared-types';
import { testDb } from '../fixtures/test-database';
import { testPayloads, testRules } from '../fixtures/test-helpers';

describe('Rule Engine - Core Functionality', () => {
  beforeAll(async () => {
    await testDb.setup();
  });

  afterAll(async () => {
    await testDb.teardown();
  });

  beforeEach(async () => {
    // Clear rules before each test
    await testDb.getPrisma().wafRule.deleteMany();
  });

  describe('Rule Loading', () => {
    test('should load rules from database', async () => {
      // Create test rules
      await testDb.createRule(testRules[0]);
      await testDb.createRule(testRules[1]);

      const rules = await loadRules();
      
      expect(rules).toHaveLength(2);
      expect(rules[0]).toHaveProperty('id');
      expect(rules[0]).toHaveProperty('pattern');
      expect(rules[0]).toHaveProperty('action');
    });

    test('should load rules ordered by priority', async () => {
      const rule1 = { ...testRules[0], priority: 1 };
      const rule2 = { ...testRules[1], priority: 10 };
      
      await testDb.createRule(rule1);
      await testDb.createRule(rule2);

      const rules = await loadRules();
      
      expect(rules[0].priority).toBe(10); // Higher priority first
      expect(rules[1].priority).toBe(1);
    });

    test('should only load enabled rules', async () => {
      const enabledRule = { ...testRules[0], enabled: true };
      const disabledRule = { ...testRules[1], enabled: false };
      
      await testDb.createRule(enabledRule);
      await testDb.createRule(disabledRule);

      const rules = await loadRules();
      
      expect(rules).toHaveLength(1);
      expect(rules[0].enabled).toBe(true);
    });
  });

  describe('Basic Detection', () => {
    test('should detect basic SQL injection', async () => {
      // Setup test rule
      await testDb.createRule(testRules[0]);
      const rules = await loadRules();

      const maliciousRequest = {
        method: 'POST',
        url: '/login',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: "username=admin' OR '1'='1'--&password=test",
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(maliciousRequest, rules);
      
      expect(result.action).toBe('block');
      expect(result.ruleId).toBeTruthy();
    });

    test('should allow legitimate requests', async () => {
      // Setup test rule
      await testDb.createRule(testRules[0]);
      const rules = await loadRules();

      const legitimateRequest = {
        method: 'POST',
        url: '/login',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: 'testuser', password: 'password123' }),
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(legitimateRequest, rules);
      
      expect(result.action).toBe('allow');
      expect(result.ruleId).toBeNull();
    });

    test('should test SQL injection payloads', async () => {
      // Setup test rule
      await testDb.createRule(testRules[0]);
      const rules = await loadRules();

      const payload = testPayloads.sqlInjection[0];
      const maliciousRequest = {
        method: 'POST',
        url: '/login',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: `username=${encodeURIComponent(payload)}&password=test`,
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(maliciousRequest, rules);
      
      expect(result.action).toBe('block');
      expect(result.ruleId).toBeTruthy();
    });
  });

  describe('XSS Detection', () => {
    test('should detect basic XSS', async () => {
      await testDb.createRule(testRules[1]);
      const rules = await loadRules();

      const maliciousRequest = {
        method: 'GET',
        url: '/search?q=<script>alert("xss")</script>',
        headers: {},
        body: '',
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(maliciousRequest, rules);
      
      expect(result.action).toBe('block');
      expect(result.ruleId).toBeTruthy();
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty request', async () => {
      await testDb.createRule(testRules[0]);
      const rules = await loadRules();

      const emptyRequest = {
        method: 'GET',
        url: '/',
        headers: {},
        body: '',
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(emptyRequest, rules);
      
      expect(result.action).toBe('allow');
      expect(result.ruleId).toBeNull();
    });

    test('should handle no rules', async () => {
      const rules = await loadRules();

      const request = {
        method: 'GET',
        url: '/test',
        headers: {},
        body: '',
        clientIp: '192.168.1.100'
      };

      const result = evaluateRequest(request, rules);
      
      expect(result.action).toBe('allow');
      expect(result.ruleId).toBeNull();
    });
  });
});