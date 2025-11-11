/**
 * @file waf-api-service.ts
 * @description Service to fetch real data from WAF Proxy APIs
 * 
 * This replaces the mock data with actual API calls to:
 * - GET /api/events - Recent blocked attacks
 * - GET /api/stats - Attack statistics
 * - GET /api/rules - Active security rules
 * - GET /health - WAF health status
 * 
 * Now uses HTTP interceptor with automatic Authorization header injection
 */

import { get, post, put, del, parseJSON } from '../lib/http';

const WAF_BASE_URL = 'http://localhost:8088';

export interface WafEvent {
  id: string;
  ts: string;
  request_id: string;
  src_ip: string;
  method: string;
  path: string;
  matched_rules: string;
  action: string;
  status_code: number;
}

export interface WafStats {
  totalBlocked: number;        // Total attacks (all actions)
  last24Hours: number;          // Attacks in last 24 hours (all actions)
  totalBlockedOnly?: number;    // Total blocked-only attacks
  blockedLast24Hours?: number;  // Blocked attacks in last 24 hours
  averageLatency?: number;
  topRules: Array<{
    rule: string;
    count: number;
  }>;
}

export interface WafRule {
  id: string;
  description: string;
  target: string;
  fields: string[];
  pattern: string;
  action: string;
  priority: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HealthStatus {
  status: string;
  uptime: number;
  timestamp: string;
}

class WafApiService {
  private baseUrl: string;

  constructor(baseUrl: string = WAF_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Fetch recent security events/blocked attacks
   * Now uses fetchWithAuth for automatic Authorization header injection
   */
  async getEvents(limit: number = 50): Promise<WafEvent[]> {
    try {
      const response = await get(`${this.baseUrl}/api/events?limit=${limit}`);
      return await parseJSON<WafEvent[]>(response);
    } catch (error) {
      console.error('Error fetching events:', error);
      return [];
    }
  }

  /**
   * Fetch attack statistics
   * Now uses fetchWithAuth for automatic Authorization header injection
   */
  async getStats(): Promise<WafStats> {
    try {
      const response = await get(`${this.baseUrl}/api/stats`);
      return await parseJSON<WafStats>(response);
    } catch (error) {
      console.error('Error fetching stats:', error);
      return {
        totalBlocked: 0,
        last24Hours: 0,
        topRules: []
      };
    }
  }

  /**
   * Fetch active security rules
   * Now uses fetchWithAuth for automatic Authorization header injection
   */
  async getRules(): Promise<WafRule[]> {
    try {
      const response = await get(`${this.baseUrl}/api/rules`);
      return await parseJSON<WafRule[]>(response);
    } catch (error) {
      console.error('Error fetching rules:', error);
      return [];
    }
  }

  /**
   * Fetch WAF health status
   * Now uses fetchWithAuth for automatic Authorization header injection
   */
  async getHealth(): Promise<HealthStatus | null> {
    try {
      const response = await get(`${this.baseUrl}/health`);
      return await parseJSON<HealthStatus>(response);
    } catch (error) {
      console.error('Error fetching health:', error);
      return null;
    }
  }

  /**
   * Create a new rule
   * Now uses post() for automatic Authorization header injection
   */
  async createRule(rule: Omit<WafRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<WafRule | null> {
    try {
      const response = await post(`${this.baseUrl}/api/rules`, rule);
      return await parseJSON<WafRule>(response);
    } catch (error) {
      console.error('Error creating rule:', error);
      return null;
    }
  }

  /**
   * Update an existing rule
   * Now uses put() for automatic Authorization header injection
   */
  async updateRule(ruleId: string, updates: Partial<Omit<WafRule, 'id' | 'createdAt' | 'updatedAt'>>): Promise<WafRule | null> {
    try {
      const response = await put(`${this.baseUrl}/api/rules/${ruleId}`, updates);
      return await parseJSON<WafRule>(response);
    } catch (error) {
      console.error('Error updating rule:', error);
      return null;
    }
  }

  /**
   * Delete a rule
   * Now uses del() for automatic Authorization header injection
   */
  async deleteRule(ruleId: string): Promise<boolean> {
    try {
      const response = await del(`${this.baseUrl}/api/rules/${ruleId}`);
      return response.ok;
    } catch (error) {
      console.error('Error deleting rule:', error);
      return false;
    }
  }

  /**
   * Poll for updates at regular intervals
   * Returns a cleanup function to stop polling
   * FIXED: Fetch ALL events (500) for accurate attack type percentages
   */
  startPolling(
    onStatsUpdate: (stats: WafStats) => void,
    onEventsUpdate: (events: WafEvent[]) => void,
    intervalMs: number = 5000
  ): () => void {
    let intervalId: NodeJS.Timeout;

    const poll = async () => {
      const [stats, events] = await Promise.all([
        this.getStats(),
        this.getEvents(500)  // FIXED: Get ALL events for accurate percentages
      ]);
      
      onStatsUpdate(stats);
      onEventsUpdate(events);
    };

    // Initial fetch
    poll();

    // Set up polling
    intervalId = setInterval(poll, intervalMs);

    // Return cleanup function
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }
}

// Export singleton instance
export const wafApiService = new WafApiService();
