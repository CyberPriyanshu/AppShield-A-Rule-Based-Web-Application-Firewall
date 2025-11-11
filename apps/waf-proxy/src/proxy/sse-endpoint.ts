/**
 * @file sse-endpoint.ts
 * @description Server-Sent Events (SSE) endpoint for real-time dashboard updates
 * 
 * This module provides real-time streaming of:
 * 1. Performance statistics (requests/sec, latency, block rate)
 * 2. Security events (attacks detected, blocked requests)
 * 3. System health metrics
 * 
 * HOW TO USE:
 * import { createSSEEndpoint } from './sse-endpoint'
 * app.get('/events', createSSEEndpoint(metricsCollector, eventEmitter))
 * 
 * CLIENT USAGE:
 * const eventSource = new EventSource('http://localhost:8080/events')
 * eventSource.addEventListener('stats', (e) => console.log(JSON.parse(e.data)))
 * eventSource.addEventListener('security', (e) => console.log(JSON.parse(e.data)))
 */

import { Request, Response } from 'express';
import { EventEmitter } from 'events';

export interface SSEDependencies {
  metricsCollector: {
    getStats: () => any;
  };
  eventEmitter: EventEmitter;
}

/**
 * Create SSE endpoint handler
 */
export function createSSEEndpoint(deps: SSEDependencies) {
  return (req: Request, res: Response) => {
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    // Send initial connection message
    res.write('data: {"type":"connected","message":"SSE stream established"}\n\n');

    // Send stats every 3 seconds
    const statsInterval = setInterval(() => {
      const stats = deps.metricsCollector.getStats();
      
      const payload = {
        blockedRequestsToday: Math.floor(stats.totalRequests * (stats.blockRate / 100)),
        totalAttacksPrevented: stats.blockedRequests,
        activeRules: 156, // This would come from rule engine
        averageLatency: `${stats.avgTotalLatency.toFixed(1)}ms`,
        timestamp: new Date().toISOString(),
      };

      const message = `event: stats\ndata: ${JSON.stringify(payload)}\n\n`;
      res.write(message);
    }, 3000);

    // Listen for security events
    const securityHandler = (event: any) => {
      const payload = {
        id: event.requestId || Math.random().toString(36).substr(2, 9),
        type: event.ruleName || 'Unknown Attack',
        ip: event.clientIp || 'Unknown',
        time: 'Just now',
        severity: determineSeverity(event.matchedRule),
        blocked: event.action === 'blocked',
        ruleId: event.matchedRule,
        requestId: event.requestId,
      };

      const message = `event: security\ndata: ${JSON.stringify(payload)}\n\n`;
      res.write(message);
    };

    deps.eventEmitter.on('security-event', securityHandler);

    // Send performance metrics every 5 seconds
    const perfInterval = setInterval(() => {
      const stats = deps.metricsCollector.getStats();
      
      const payload = {
        requestsPerSecond: stats.requestsPerSecond,
        p50Latency: stats.p50Latency,
        p95Latency: stats.p95Latency,
        p99Latency: stats.p99Latency,
        blockRate: stats.blockRate,
        uptime: stats.uptime,
      };

      const message = `event: performance\ndata: ${JSON.stringify(payload)}\n\n`;
      res.write(message);
    }, 5000);

    // Send heartbeat every 30 seconds to keep connection alive
    const heartbeatInterval = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 30000);

    // Cleanup on client disconnect
    req.on('close', () => {
      clearInterval(statsInterval);
      clearInterval(perfInterval);
      clearInterval(heartbeatInterval);
      deps.eventEmitter.off('security-event', securityHandler);
      res.end();
      console.log('SSE client disconnected');
    });
  };
}

/**
 * Determine severity based on rule ID
 */
function determineSeverity(ruleId?: string): 'low' | 'medium' | 'high' | 'critical' {
  if (!ruleId) return 'medium';
  
  if (ruleId.includes('sql-injection') || ruleId.includes('command-injection')) {
    return 'critical';
  }
  
  if (ruleId.includes('xss') || ruleId.includes('path-traversal')) {
    return 'high';
  }
  
  return 'medium';
}

/**
 * Create event emitter for security events
 */
export function createSecurityEventEmitter(): EventEmitter {
  return new EventEmitter();
}

/**
 * Emit security event
 */
export function emitSecurityEvent(emitter: EventEmitter, event: any): void {
  emitter.emit('security-event', event);
}
