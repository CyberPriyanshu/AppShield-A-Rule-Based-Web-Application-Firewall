/**
 * @file realtime-service.ts
 * @description Real-time updates service using Server-Sent Events (SSE)
 * 
 * This service provides real-time updates for:
 * 1. Live attack detection notifications
 * 2. Real-time statistics updates (blocked requests, attacks prevented)
 * 3. Performance metrics streaming
 * 4. Security event feed
 * 
 * HOW TO USE:
 * import { realtimeService } from './services/realtime-service'
 * 
 * // Subscribe to updates
 * realtimeService.subscribe('stats', (data) => {
 *   console.log('New stats:', data)
 * })
 * 
 * // Connect to SSE endpoint
 * realtimeService.connect('http://localhost:8080/events')
 * 
 * // Disconnect when component unmounts
 * realtimeService.disconnect()
 */

export interface RealtimeStats {
  blockedRequestsToday: number;
  totalAttacksPrevented: number;
  activeRules: number;
  averageLatency: string;
  timestamp: string;
}

export interface SecurityEvent {
  id: string;
  type: string;
  ip: string;
  time: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  blocked: boolean;
  ruleId?: string;
  requestId?: string;
}

export interface PerformanceMetrics {
  requestsPerSecond: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  blockRate: number;
  uptime: number;
}

type EventType = 'stats' | 'security' | 'performance' | 'alert';
type EventCallback = (data: any) => void;

class RealtimeService {
  private eventSource: EventSource | null = null;
  private subscribers: Map<EventType, Set<EventCallback>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000; // 2 seconds
  private connected = false;

  constructor() {
    // Initialize subscriber sets
    ['stats', 'security', 'performance', 'alert'].forEach(type => {
      this.subscribers.set(type as EventType, new Set());
    });
  }

  /**
   * Connect to SSE endpoint
   */
  connect(url: string): void {
    if (this.eventSource) {
      console.warn('Already connected to SSE');
      return;
    }

    try {
      this.eventSource = new EventSource(url);

      this.eventSource.onopen = () => {
        console.log('✅ SSE connection established');
        this.connected = true;
        this.reconnectAttempts = 0;
      };

      this.eventSource.onerror = (error) => {
        console.error('❌ SSE connection error:', error);
        this.connected = false;
        this.handleReconnect(url);
      };

      // Listen for stats updates
      this.eventSource.addEventListener('stats', (event: MessageEvent) => {
        try {
          const data: RealtimeStats = JSON.parse(event.data);
          this.notifySubscribers('stats', data);
        } catch (error) {
          console.error('Error parsing stats event:', error);
        }
      });

      // Listen for security events
      this.eventSource.addEventListener('security', (event: MessageEvent) => {
        try {
          const data: SecurityEvent = JSON.parse(event.data);
          this.notifySubscribers('security', data);
        } catch (error) {
          console.error('Error parsing security event:', error);
        }
      });

      // Listen for performance metrics
      this.eventSource.addEventListener('performance', (event: MessageEvent) => {
        try {
          const data: PerformanceMetrics = JSON.parse(event.data);
          this.notifySubscribers('performance', data);
        } catch (error) {
          console.error('Error parsing performance event:', error);
        }
      });

      // Listen for alerts
      this.eventSource.addEventListener('alert', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          this.notifySubscribers('alert', data);
        } catch (error) {
          console.error('Error parsing alert event:', error);
        }
      });

    } catch (error) {
      console.error('Failed to create EventSource:', error);
    }
  }

  /**
   * Handle reconnection logic
   */
  private handleReconnect(url: string): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    console.log(`Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

    setTimeout(() => {
      this.disconnect();
      this.connect(url);
    }, this.reconnectDelay * this.reconnectAttempts);
  }

  /**
   * Disconnect from SSE endpoint
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      this.connected = false;
      console.log('SSE connection closed');
    }
  }

  /**
   * Subscribe to specific event type
   */
  subscribe(eventType: EventType, callback: EventCallback): () => void {
    const subscribers = this.subscribers.get(eventType);
    if (subscribers) {
      subscribers.add(callback);
    }

    // Return unsubscribe function
    return () => {
      const subs = this.subscribers.get(eventType);
      if (subs) {
        subs.delete(callback);
      }
    };
  }

  /**
   * Notify all subscribers of an event
   */
  private notifySubscribers(eventType: EventType, data: any): void {
    const subscribers = this.subscribers.get(eventType);
    if (subscribers) {
      subscribers.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in ${eventType} subscriber:`, error);
        }
      });
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Get connection status
   */
  getStatus(): { connected: boolean; reconnectAttempts: number } {
    return {
      connected: this.connected,
      reconnectAttempts: this.reconnectAttempts,
    };
  }
}

// Singleton instance
export const realtimeService = new RealtimeService();

/**
 * Mock data generator for testing without backend
 */
export class MockRealtimeService {
  private intervals: NodeJS.Timeout[] = [];
  private callbacks: Map<EventType, Set<EventCallback>> = new Map();

  constructor() {
    ['stats', 'security', 'performance', 'alert'].forEach(type => {
      this.callbacks.set(type as EventType, new Set());
    });
  }

  connect(): void {
    console.log('🔧 Mock SSE: Starting mock data generation');

    // Generate stats updates every 3 seconds
    const statsInterval = setInterval(() => {
      const mockStats: RealtimeStats = {
        blockedRequestsToday: Math.floor(Math.random() * 2000) + 1000,
        totalAttacksPrevented: Math.floor(Math.random() * 100000) + 80000,
        activeRules: 156 + Math.floor(Math.random() * 10),
        averageLatency: `${(Math.random() * 5 + 1).toFixed(1)}ms`,
        timestamp: new Date().toISOString(),
      };
      this.notifySubscribers('stats', mockStats);
    }, 3000);

    // Generate security events every 5 seconds
    const securityInterval = setInterval(() => {
      const types = ['SQL Injection', 'XSS Attack', 'Path Traversal', 'Command Injection'];
      const severities: Array<'low' | 'medium' | 'high' | 'critical'> = ['low', 'medium', 'high', 'critical'];
      
      const mockEvent: SecurityEvent = {
        id: Math.random().toString(36).substr(2, 9),
        type: types[Math.floor(Math.random() * types.length)],
        ip: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
        time: 'Just now',
        severity: severities[Math.floor(Math.random() * severities.length)],
        blocked: Math.random() > 0.1, // 90% blocked
        ruleId: `rule-${Math.floor(Math.random() * 100)}`,
        requestId: Math.random().toString(36).substr(2, 12),
      };
      this.notifySubscribers('security', mockEvent);
    }, 5000);

    // Generate performance metrics every 4 seconds
    const perfInterval = setInterval(() => {
      const mockPerf: PerformanceMetrics = {
        requestsPerSecond: Math.floor(Math.random() * 500) + 800,
        p50Latency: Math.random() * 5 + 3,
        p95Latency: Math.random() * 10 + 15,
        p99Latency: Math.random() * 15 + 25,
        blockRate: Math.random() * 30 + 10,
        uptime: Math.floor(Math.random() * 10000) + 5000,
      };
      this.notifySubscribers('performance', mockPerf);
    }, 4000);

    this.intervals.push(statsInterval, securityInterval, perfInterval);
  }

  disconnect(): void {
    this.intervals.forEach(interval => clearInterval(interval));
    this.intervals = [];
    console.log('🔧 Mock SSE: Stopped mock data generation');
  }

  subscribe(eventType: EventType, callback: EventCallback): () => void {
    const subscribers = this.callbacks.get(eventType);
    if (subscribers) {
      subscribers.add(callback);
    }

    return () => {
      const subs = this.callbacks.get(eventType);
      if (subs) {
        subs.delete(callback);
      }
    };
  }

  private notifySubscribers(eventType: EventType, data: any): void {
    const subscribers = this.callbacks.get(eventType);
    if (subscribers) {
      subscribers.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in mock ${eventType} subscriber:`, error);
        }
      });
    }
  }

  isConnected(): boolean {
    return this.intervals.length > 0;
  }
}

// Export mock service for testing
export const mockRealtimeService = new MockRealtimeService();
