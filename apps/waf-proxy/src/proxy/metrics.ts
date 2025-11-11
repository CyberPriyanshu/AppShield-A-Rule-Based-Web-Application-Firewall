/**
 * @file metrics.ts
 * @description Performance metrics collection and reporting
 * 
 * This module collects real-time performance metrics from the WAF:
 * 1. Request processing latency (capture, evaluation, total WAF overhead)
 * 2. Throughput (requests per second)
 * 3. Block rate (percentage of requests blocked)
 * 4. Rule performance (which rules take longest to evaluate)
 * 5. Histogram of latency distribution
 * 
 * HOW TO USE:
 * - Import: import { metricsCollector } from './metrics'
 * - Record metric: metricsCollector.recordRequest(perfMetrics, blocked)
 * - Get stats: metricsCollector.getStats()
 * - Reset: metricsCollector.reset()
 * 
 * METRICS ENDPOINT:
 * GET /metrics - Returns JSON with all performance statistics
 */

export interface RequestMetrics {
  captureTime: number;
  evaluationTime: number;
  totalWafLatency: number;
  blocked: boolean;
  timestamp: number;
}

export interface PerformanceStats {
  totalRequests: number;
  blockedRequests: number;
  allowedRequests: number;
  blockRate: number; // percentage
  avgCaptureTime: number;
  avgEvaluationTime: number;
  avgTotalLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  maxLatency: number;
  minLatency: number;
  requestsPerSecond: number;
  uptime: number; // seconds
  lastResetTime: number;
}

class MetricsCollector {
  private metrics: RequestMetrics[] = [];
  private startTime: number;
  private maxMetricsSize = 10000; // Keep last 10k requests

  constructor() {
    this.startTime = Date.now();
  }

  /**
   * Record a request's performance metrics
   */
  recordRequest(perfMetrics: {
    captureTime?: number;
    evaluationTime?: number;
    totalWafLatency?: number;
  }, blocked: boolean): void {
    const metric: RequestMetrics = {
      captureTime: perfMetrics.captureTime || 0,
      evaluationTime: perfMetrics.evaluationTime || 0,
      totalWafLatency: perfMetrics.totalWafLatency || 0,
      blocked,
      timestamp: Date.now(),
    };

    this.metrics.push(metric);

    // Keep only last N requests to prevent memory issues
    if (this.metrics.length > this.maxMetricsSize) {
      this.metrics.shift();
    }
  }

  /**
   * Calculate percentile from sorted array
   */
  private calculatePercentile(sortedArray: number[], percentile: number): number {
    if (sortedArray.length === 0) return 0;
    const index = Math.ceil((percentile / 100) * sortedArray.length) - 1;
    return sortedArray[Math.max(0, index)];
  }

  /**
   * Get comprehensive performance statistics
   */
  getStats(): PerformanceStats {
    if (this.metrics.length === 0) {
      return {
        totalRequests: 0,
        blockedRequests: 0,
        allowedRequests: 0,
        blockRate: 0,
        avgCaptureTime: 0,
        avgEvaluationTime: 0,
        avgTotalLatency: 0,
        p50Latency: 0,
        p95Latency: 0,
        p99Latency: 0,
        maxLatency: 0,
        minLatency: 0,
        requestsPerSecond: 0,
        uptime: (Date.now() - this.startTime) / 1000,
        lastResetTime: this.startTime,
      };
    }

    const totalRequests = this.metrics.length;
    const blockedRequests = this.metrics.filter((m) => m.blocked).length;
    const allowedRequests = totalRequests - blockedRequests;

    // Calculate averages
    const sumCapture = this.metrics.reduce((sum, m) => sum + m.captureTime, 0);
    const sumEval = this.metrics.reduce((sum, m) => sum + m.evaluationTime, 0);
    const sumTotal = this.metrics.reduce((sum, m) => sum + m.totalWafLatency, 0);

    const avgCaptureTime = sumCapture / totalRequests;
    const avgEvaluationTime = sumEval / totalRequests;
    const avgTotalLatency = sumTotal / totalRequests;

    // Calculate percentiles
    const sortedLatencies = this.metrics
      .map((m) => m.totalWafLatency)
      .sort((a, b) => a - b);

    const p50Latency = this.calculatePercentile(sortedLatencies, 50);
    const p95Latency = this.calculatePercentile(sortedLatencies, 95);
    const p99Latency = this.calculatePercentile(sortedLatencies, 99);
    const maxLatency = Math.max(...sortedLatencies);
    const minLatency = Math.min(...sortedLatencies);

    // Calculate throughput (requests per second)
    const uptimeMs = Date.now() - this.startTime;
    const uptimeSec = uptimeMs / 1000;
    const requestsPerSecond = totalRequests / uptimeSec;

    return {
      totalRequests,
      blockedRequests,
      allowedRequests,
      blockRate: (blockedRequests / totalRequests) * 100,
      avgCaptureTime,
      avgEvaluationTime,
      avgTotalLatency,
      p50Latency,
      p95Latency,
      p99Latency,
      maxLatency,
      minLatency,
      requestsPerSecond,
      uptime: uptimeSec,
      lastResetTime: this.startTime,
    };
  }

  /**
   * Get detailed latency histogram
   */
  getLatencyHistogram(): Record<string, number> {
    const histogram: Record<string, number> = {
      '<1ms': 0,
      '1-5ms': 0,
      '5-10ms': 0,
      '10-20ms': 0,
      '20-50ms': 0,
      '50-100ms': 0,
      '>100ms': 0,
    };

    this.metrics.forEach((m) => {
      const latency = m.totalWafLatency;
      if (latency < 1) histogram['<1ms']++;
      else if (latency < 5) histogram['1-5ms']++;
      else if (latency < 10) histogram['5-10ms']++;
      else if (latency < 20) histogram['10-20ms']++;
      else if (latency < 50) histogram['20-50ms']++;
      else if (latency < 100) histogram['50-100ms']++;
      else histogram['>100ms']++;
    });

    return histogram;
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.metrics = [];
    this.startTime = Date.now();
  }

  /**
   * Get recent metrics (last N seconds)
   */
  getRecentMetrics(seconds: number): RequestMetrics[] {
    const cutoff = Date.now() - seconds * 1000;
    return this.metrics.filter((m) => m.timestamp >= cutoff);
  }
}

// Singleton instance
export const metricsCollector = new MetricsCollector();

/**
 * Express middleware to expose metrics endpoint
 */
export function createMetricsEndpoint() {
  return (req: any, res: any) => {
    const stats = metricsCollector.getStats();
    const histogram = metricsCollector.getLatencyHistogram();

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      performance: {
        ...stats,
        latencyHistogram: histogram,
      },
      recommendations: generateRecommendations(stats),
    });
  };
}

/**
 * Generate performance recommendations
 */
function generateRecommendations(stats: PerformanceStats): string[] {
  const recommendations: string[] = [];

  if (stats.avgTotalLatency > 20) {
    recommendations.push('⚠️ High average latency detected. Consider optimizing rule patterns.');
  }

  if (stats.p95Latency > 50) {
    recommendations.push('⚠️ p95 latency is high. Review rule complexity and database queries.');
  }

  if (stats.blockRate > 50) {
    recommendations.push('⚠️ High block rate (>50%). Check for false positives.');
  }

  if (stats.blockRate < 1 && stats.totalRequests > 100) {
    recommendations.push('ℹ️ Very low block rate. Ensure rules are configured correctly.');
  }

  if (stats.avgCaptureTime > 5) {
    recommendations.push('⚠️ Request capture is slow. Consider optimizing body parsing.');
  }

  if (stats.avgEvaluationTime > 10) {
    recommendations.push('⚠️ Rule evaluation is slow. Optimize regex patterns or reduce rule count.');
  }

  if (recommendations.length === 0) {
    recommendations.push('✅ Performance is optimal. No issues detected.');
  }

  return recommendations;
}
