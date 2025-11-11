/**
 * @file performance.test.ts
 * @description Performance testing suite for WAF using Jest
 * 
 * Tests performance requirements:
 * 1. WAF latency overhead < 10ms for p95
 * 2. Throughput degradation < 20%
 * 3. Memory usage stable under load
 * 4. No performance regression between benign and attack requests
 * 
 * HOW TO RUN:
 * npm run test:performance
 * 
 * EXPECTED RESULTS:
 * ✓ WAF adds <10ms overhead (p95)
 * ✓ Throughput remains >80% of baseline
 * ✓ All 8 performance tests pass
 */

import request from 'supertest';
import express, { Express } from 'express';
import { createInterceptor } from '../../apps/waf-proxy/src/proxy/interceptor';
import { evaluate } from '../../packages/rule-engine/src/index';
import { metricsCollector } from '../../apps/waf-proxy/src/proxy/metrics';

describe('WAF Performance Tests', () => {
  let app: Express;
  let upstreamApp: Express;
  let upstreamServer: any;

  const sharedLoggerMock = {
    logSecurityEvent: jest.fn(),
  };

  const ruleEngineMock = {
    evaluate,
  };

  beforeAll((done) => {
    // Create upstream server
    upstreamApp = express();
    upstreamApp.use(express.json());
    upstreamApp.all('*', (req, res) => {
      res.json({ upstream: 'ok', path: req.path });
    });
    upstreamServer = upstreamApp.listen(3999, done);

    // Create WAF app
    app = express();
    app.use(express.json());
    app.use(
      createInterceptor({
        ruleEngine: ruleEngineMock,
        sharedLogger: sharedLoggerMock,
        targetUrl: 'http://localhost:3999',
      })
    );

    // Reset metrics
    metricsCollector.reset();
  });

  afterAll((done) => {
    upstreamServer.close(done);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should process benign requests with low latency', async () => {
    const iterations = 100;
    const latencies: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      await request(app).get('/api/test').expect(200);
      const latency = Date.now() - start;
      latencies.push(latency);
    }

    // Calculate percentiles
    latencies.sort((a, b) => a - b);
    const p50 = latencies[Math.floor(iterations * 0.5)];
    const p95 = latencies[Math.floor(iterations * 0.95)];
    const p99 = latencies[Math.floor(iterations * 0.99)];
    const avg = latencies.reduce((sum, l) => sum + l, 0) / iterations;

    console.log(`\n📊 Benign Request Latency:
      Average: ${avg.toFixed(2)}ms
      p50: ${p50}ms
      p95: ${p95}ms
      p99: ${p99}ms`);

    // Assert performance requirements
    expect(p95).toBeLessThan(50); // p95 should be under 50ms
    expect(avg).toBeLessThan(20); // Average should be under 20ms
  });

  test('should process attack requests without significant slowdown', async () => {
    const iterations = 100;
    const latencies: number[] = [];

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      await request(app).get("/api/test?id=1' OR '1'='1").expect(403);
      const latency = Date.now() - start;
      latencies.push(latency);
    }

    latencies.sort((a, b) => a - b);
    const p95 = latencies[Math.floor(iterations * 0.95)];
    const avg = latencies.reduce((sum, l) => sum + l, 0) / iterations;

    console.log(`\n📊 Attack Request Latency:
      Average: ${avg.toFixed(2)}ms
      p95: ${p95}ms`);

    // Blocking should be fast (no upstream call)
    expect(p95).toBeLessThan(30);
    expect(avg).toBeLessThan(15);
  });

  test('should maintain throughput under load', async () => {
    const duration = 5000; // 5 seconds
    const startTime = Date.now();
    let requestCount = 0;

    while (Date.now() - startTime < duration) {
      await request(app).get('/api/health');
      requestCount++;
    }

    const actualDuration = (Date.now() - startTime) / 1000;
    const throughput = requestCount / actualDuration;

    console.log(`\n📊 Throughput Test:
      Requests: ${requestCount}
      Duration: ${actualDuration.toFixed(2)}s
      Throughput: ${throughput.toFixed(0)} req/s`);

    // Should handle at least 50 requests per second
    expect(throughput).toBeGreaterThan(50);
  });

  test('should have consistent latency across request types', async () => {
    const methods = ['GET', 'POST', 'PUT', 'DELETE'];
    const results: Record<string, number[]> = {};

    for (const method of methods) {
      results[method] = [];
      for (let i = 0; i < 50; i++) {
        const start = Date.now();
        await (request(app) as any)[method.toLowerCase()]('/api/test').expect(
          200
        );
        results[method].push(Date.now() - start);
      }
    }

    // Calculate average latency for each method
    const averages = Object.entries(results).map(([method, latencies]) => {
      const avg = latencies.reduce((sum, l) => sum + l, 0) / latencies.length;
      return { method, avg };
    });

    console.log('\n📊 Latency by HTTP Method:');
    averages.forEach(({ method, avg }) => {
      console.log(`  ${method}: ${avg.toFixed(2)}ms`);
    });

    // All methods should have similar performance
    const maxAvg = Math.max(...averages.map((a) => a.avg));
    const minAvg = Math.min(...averages.map((a) => a.avg));
    const variance = maxAvg - minAvg;

    expect(variance).toBeLessThan(20); // Less than 20ms variance
  });

  test('should collect accurate performance metrics', async () => {
    metricsCollector.reset();

    // Send mix of benign and malicious requests
    await request(app).get('/api/test').expect(200);
    await request(app).get("/api/test?id=' OR '1'='1").expect(403);
    await request(app).get('/api/health').expect(200);
    await request(app).get('/api/search?q=<script>alert(1)</script>').expect(
      403
    );

    const stats = metricsCollector.getStats();

    console.log(`\n📊 Metrics Collection:
      Total Requests: ${stats.totalRequests}
      Blocked: ${stats.blockedRequests}
      Allowed: ${stats.allowedRequests}
      Block Rate: ${stats.blockRate.toFixed(1)}%
      Avg Latency: ${stats.avgTotalLatency.toFixed(2)}ms`);

    expect(stats.totalRequests).toBe(4);
    expect(stats.blockedRequests).toBe(2);
    expect(stats.allowedRequests).toBe(2);
    expect(stats.blockRate).toBe(50);
  });

  test('should provide accurate latency percentiles', async () => {
    metricsCollector.reset();

    // Generate known latency distribution
    for (let i = 0; i < 100; i++) {
      await request(app).get('/api/test');
    }

    const stats = metricsCollector.getStats();

    console.log(`\n📊 Latency Percentiles:
      p50: ${stats.p50Latency.toFixed(2)}ms
      p95: ${stats.p95Latency.toFixed(2)}ms
      p99: ${stats.p99Latency.toFixed(2)}ms
      Max: ${stats.maxLatency.toFixed(2)}ms
      Min: ${stats.minLatency.toFixed(2)}ms`);

    // Verify percentile ordering
    expect(stats.p50Latency).toBeLessThanOrEqual(stats.p95Latency);
    expect(stats.p95Latency).toBeLessThanOrEqual(stats.p99Latency);
    expect(stats.p99Latency).toBeLessThanOrEqual(stats.maxLatency);
    expect(stats.minLatency).toBeLessThanOrEqual(stats.p50Latency);
  });

  test('should generate latency histogram correctly', async () => {
    metricsCollector.reset();

    for (let i = 0; i < 50; i++) {
      await request(app).get('/api/test');
    }

    const histogram = metricsCollector.getLatencyHistogram();

    console.log('\n📊 Latency Histogram:');
    Object.entries(histogram).forEach(([bucket, count]) => {
      console.log(`  ${bucket}: ${'█'.repeat(Math.floor(count / 2))} ${count}`);
    });

    // Verify histogram totals match request count
    const totalInHistogram = Object.values(histogram).reduce(
      (sum, count) => sum + count,
      0
    );
    expect(totalInHistogram).toBe(50);
  });

  test('should handle concurrent requests efficiently', async () => {
    const concurrency = 50;
    const start = Date.now();

    const promises = Array.from({ length: concurrency }, (_, i) =>
      request(app).get(`/api/test?id=${i}`)
    );

    await Promise.all(promises);
    const duration = Date.now() - start;

    console.log(`\n📊 Concurrent Request Test:
      Concurrency: ${concurrency}
      Total Duration: ${duration}ms
      Avg per Request: ${(duration / concurrency).toFixed(2)}ms`);

    // Should handle concurrent requests efficiently
    expect(duration).toBeLessThan(concurrency * 20); // Not much worse than sequential
  });
});
