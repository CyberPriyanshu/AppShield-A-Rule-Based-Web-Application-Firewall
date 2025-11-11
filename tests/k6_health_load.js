/**
 * k6_health_load.js - k6 Performance Load Test
 * Tests WAF performance under sustained load
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
    stages: [
        { duration: '10s', target: 10 },  // Ramp up to 10 VUs
        { duration: '30s', target: 50 },  // Ramp up to 50 VUs
        { duration: '30s', target: 50 },  // Stay at 50 VUs
        { duration: '10s', target: 0 },   // Ramp down
    ],
    thresholds: {
        http_req_duration: ['p(50)<100', 'p(95)<200', 'p(99)<500'],
        errors: ['rate<0.05'],  // Error rate < 5%
    },
};

const WAF_BASE = __ENV.WAF_BASE || 'http://127.0.0.1:8088';

export default function () {
    // Test health endpoint
    const healthRes = http.get(`${WAF_BASE}/health`);
    
    const healthCheck = check(healthRes, {
        'health status is 200': (r) => r.status === 200,
        'health response time < 100ms': (r) => r.timings.duration < 100,
    });
    
    errorRate.add(!healthCheck);

    // Test API endpoint
    const apiRes = http.get(`${WAF_BASE}/api/users`);
    
    const apiCheck = check(apiRes, {
        'api status is 2xx or blocked': (r) => r.status < 500,
        'api response time < 200ms': (r) => r.timings.duration < 200,
    });
    
    errorRate.add(!apiCheck);

    // Test with query parameter
    const queryRes = http.get(`${WAF_BASE}/api/search?q=test`);
    
    const queryCheck = check(queryRes, {
        'query status is 2xx or blocked': (r) => r.status < 500,
    });
    
    errorRate.add(!queryCheck);

    sleep(0.1);  // 100ms think time
}

export function handleSummary(data) {
    const passed = 
        data.metrics.http_req_duration.values['p(95)'] < 200 &&
        data.metrics.errors.values.rate < 0.05;

    console.log('\n' + '='.repeat(60));
    console.log('K6 LOAD TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Requests: ${data.metrics.http_reqs.values.count}`);
    console.log(`Error Rate: ${(data.metrics.errors.values.rate * 100).toFixed(2)}%`);
    console.log(`p50 Latency: ${data.metrics.http_req_duration.values['p(50)'].toFixed(2)}ms`);
    console.log(`p95 Latency: ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms`);
    console.log(`p99 Latency: ${data.metrics.http_req_duration.values['p(99)'].toFixed(2)}ms`);
    console.log('='.repeat(60));
    
    if (passed) {
        console.log('\x1b[92m✓ PASS: Performance SLA met\x1b[0m');
    } else {
        console.log('\x1b[91m✗ FAIL: Performance SLA not met\x1b[0m');
        if (data.metrics.http_req_duration.values['p(95)'] >= 200) {
            console.log('  - p95 latency exceeds 200ms target');
        }
        if (data.metrics.errors.values.rate >= 0.05) {
            console.log('  - Error rate exceeds 5% threshold');
        }
    }
    
    return {
        'stdout': '',
        'reports/k6_results.json': JSON.stringify(data, null, 2),
    };
}
