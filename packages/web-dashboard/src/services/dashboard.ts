import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import type {
  SecurityMetrics,
  ThreatData,
  WAFRule,
  SystemStatus,
  GeographicData,
  TimeSeriesData,
  ApiResponse,
  FilterOptions
} from '../types/index';

class DashboardService {
  private socket: Socket | null = null;
  private baseURL = '/api';
  
  constructor() {
    this.initializeSocket();
  }

  private initializeSocket() {
    this.socket = io({
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to AppShield WAF');
    });

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from AppShield WAF');
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  }

  // Socket connection management
  connect() {
    this.socket?.connect();
  }

  disconnect() {
    this.socket?.disconnect();
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Real-time event subscriptions
  onMetricsUpdate(callback: (metrics: SecurityMetrics) => void) {
    this.socket?.on('metrics_update', callback);
  }

  onThreatDetected(callback: (threat: ThreatData) => void) {
    this.socket?.on('threat_detected', callback);
  }

  onSystemStatus(callback: (status: SystemStatus) => void) {
    this.socket?.on('system_status', callback);
  }

  onAlert(callback: (alert: any) => void) {
    this.socket?.on('alert', callback);
  }

  // API calls for initial data loading
  async getMetrics(): Promise<SecurityMetrics> {
    const response = await axios.get<ApiResponse<SecurityMetrics>>(`${this.baseURL}/metrics`);
    return response.data.data;
  }

  async getThreats(filters?: FilterOptions): Promise<ThreatData[]> {
    const params = filters ? { ...filters } : {};
    const response = await axios.get<ApiResponse<ThreatData[]>>(`${this.baseURL}/threats`, { params });
    return response.data.data;
  }

  async getRules(): Promise<WAFRule[]> {
    const response = await axios.get<ApiResponse<WAFRule[]>>(`${this.baseURL}/rules`);
    return response.data.data;
  }

  async getSystemStatus(): Promise<SystemStatus> {
    const response = await axios.get<ApiResponse<SystemStatus>>(`${this.baseURL}/system/status`);
    return response.data.data;
  }

  async getGeographicData(): Promise<GeographicData[]> {
    const response = await axios.get<ApiResponse<GeographicData[]>>(`${this.baseURL}/analytics/geographic`);
    return response.data.data;
  }

  async getTimeSeriesData(timeRange: string): Promise<TimeSeriesData[]> {
    const response = await axios.get<ApiResponse<TimeSeriesData[]>>(`${this.baseURL}/analytics/timeseries`, {
      params: { timeRange }
    });
    return response.data.data;
  }

  // Rule management
  async updateRule(ruleId: string, updates: Partial<WAFRule>): Promise<WAFRule> {
    const response = await axios.patch<ApiResponse<WAFRule>>(`${this.baseURL}/rules/${ruleId}`, updates);
    return response.data.data;
  }

  async createRule(rule: Omit<WAFRule, 'id' | 'statistics'>): Promise<WAFRule> {
    const response = await axios.post<ApiResponse<WAFRule>>(`${this.baseURL}/rules`, rule);
    return response.data.data;
  }

  async deleteRule(ruleId: string): Promise<void> {
    await axios.delete(`${this.baseURL}/rules/${ruleId}`);
  }

  async toggleRule(ruleId: string): Promise<WAFRule> {
    const response = await axios.post<ApiResponse<WAFRule>>(`${this.baseURL}/rules/${ruleId}/toggle`);
    return response.data.data;
  }

  // Security actions
  async blockIP(ip: string, duration?: number): Promise<void> {
    await axios.post(`${this.baseURL}/security/block-ip`, { ip, duration });
  }

  async unblockIP(ip: string): Promise<void> {
    await axios.post(`${this.baseURL}/security/unblock-ip`, { ip });
  }

  async getBlockedIPs(): Promise<string[]> {
    const response = await axios.get<ApiResponse<string[]>>(`${this.baseURL}/security/blocked-ips`);
    return response.data.data;
  }

  // ML Security controls
  async trainMLModel(): Promise<void> {
    await axios.post(`${this.baseURL}/ml/train`);
  }

  async updateThreatIntelligence(): Promise<void> {
    await axios.post(`${this.baseURL}/ml/update-threats`);
  }

  async getMLStatistics(): Promise<any> {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/ml/statistics`);
    return response.data.data;
  }

  // Configuration management
  async getConfiguration(): Promise<any> {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/config`);
    return response.data.data;
  }

  async updateConfiguration(config: any): Promise<any> {
    const response = await axios.patch<ApiResponse<any>>(`${this.baseURL}/config`, config);
    return response.data.data;
  }

  // Export/Import
  async exportRules(): Promise<Blob> {
    const response = await axios.get(`${this.baseURL}/rules/export`, {
      responseType: 'blob'
    });
    return response.data;
  }

  async importRules(file: File): Promise<WAFRule[]> {
    const formData = new FormData();
    formData.append('rules', file);
    
    const response = await axios.post<ApiResponse<WAFRule[]>>(`${this.baseURL}/rules/import`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data.data;
  }

  // System controls
  async restartWAF(): Promise<void> {
    await axios.post(`${this.baseURL}/system/restart`);
  }

  async clearLogs(): Promise<void> {
    await axios.delete(`${this.baseURL}/system/logs`);
  }

  async testRule(rule: Partial<WAFRule>, testData: any): Promise<{ matches: boolean; result: any }> {
    const response = await axios.post<ApiResponse<{ matches: boolean; result: any }>>(`${this.baseURL}/rules/test`, {
      rule,
      testData
    });
    return response.data.data;
  }

  // Mock data for development
  getMockMetrics(): SecurityMetrics {
    return {
      totalRequests: 15847,
      blockedRequests: 342,
      allowedRequests: 15505,
      riskScore: 23,
      threatLevel: 'low',
      responseTime: 45,
      uptime: 99.8,
    };
  }

  getMockThreats(): ThreatData[] {
    const threatTypes = ['sql_injection', 'xss', 'bot_attack', 'anomaly_detected', 'geo_blocked'] as const;
    const severities = ['low', 'medium', 'high', 'critical'] as const;
    const countries = ['US', 'CN', 'RU', 'BR', 'DE', 'FR', 'GB'];
    
    return Array.from({ length: 50 }, (_, i) => ({
      id: `threat_${i + 1}`,
      timestamp: Date.now() - Math.random() * 24 * 60 * 60 * 1000, // Last 24 hours
      type: threatTypes[Math.floor(Math.random() * threatTypes.length)],
      severity: severities[Math.floor(Math.random() * severities.length)],
      source: 'waf-proxy',
      target: 'example.com',
      method: Math.random() > 0.5 ? 'GET' : 'POST',
      path: ['/', '/login', '/api/users', '/admin', '/wp-admin'][Math.floor(Math.random() * 5)],
      clientIp: `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      country: countries[Math.floor(Math.random() * countries.length)],
      blocked: Math.random() > 0.3,
      riskScore: Math.floor(Math.random() * 100),
      description: `Detected ${threatTypes[Math.floor(Math.random() * threatTypes.length)].replace('_', ' ')} attempt`,
    }));
  }

  getMockSystemStatus(): SystemStatus {
    return {
      wafProxy: {
        status: 'online',
        port: 3000,
        uptime: 86400000, // 24 hours
        memory: 150, // MB
        cpu: 12, // %
      },
      database: {
        status: 'connected',
        responseTime: 25,
        connections: 5,
      },
      mlSecurity: {
        status: 'active',
        modelAccuracy: 95.2,
        lastTrained: Date.now() - 3600000, // 1 hour ago
        threatsDetected: 342,
      },
    };
  }
}

export const dashboardService = new DashboardService();