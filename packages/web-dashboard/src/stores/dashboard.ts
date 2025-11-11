import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  SecurityMetrics,
  ThreatData,
  WAFRule,
  SystemStatus,
  GeographicData,
  TimeSeriesData,
  AlertConfig,
  FilterOptions
} from '../types/index';

interface DashboardStore {
  // State properties
  metrics: SecurityMetrics;
  threats: ThreatData[];
  rules: WAFRule[];
  systemStatus: SystemStatus;
  geographicData: GeographicData[];
  timeSeriesData: TimeSeriesData[];
  alerts: AlertConfig[];
  isConnected: boolean;
  lastUpdate: number;
  filters: FilterOptions;
  
  // Actions
  updateMetrics: (metrics: SecurityMetrics) => void;
  addThreat: (threat: ThreatData) => void;
  updateThreats: (threats: ThreatData[]) => void;
  updateRules: (rules: WAFRule[]) => void;
  updateSystemStatus: (status: SystemStatus) => void;
  updateGeographicData: (data: GeographicData[]) => void;
  updateTimeSeriesData: (data: TimeSeriesData[]) => void;
  setConnected: (connected: boolean) => void;
  clearThreats: () => void;
  toggleRule: (ruleId: string) => void;
  updateRulePriority: (ruleId: string, priority: number) => void;
  
  // Filters
  updateFilters: (filters: Partial<FilterOptions>) => void;
  
  // Computed getters
  getFilteredThreats: () => ThreatData[];
  getThreatsByType: () => Record<string, number>;
  getThreatsBySeverity: () => Record<string, number>;
  getTopAttackers: () => Array<{ ip: string; count: number; country?: string }>;
  getActiveRules: () => WAFRule[];
}

export const useDashboardStore = create<DashboardStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    metrics: {
      totalRequests: 0,
      blockedRequests: 0,
      allowedRequests: 0,
      riskScore: 0,
      threatLevel: 'low',
      responseTime: 0,
      uptime: 0,
    },
    threats: [],
    rules: [],
    systemStatus: {
      wafProxy: {
        status: 'offline',
        port: 3000,
        uptime: 0,
        memory: 0,
        cpu: 0,
      },
      database: {
        status: 'disconnected',
        responseTime: 0,
        connections: 0,
      },
      mlSecurity: {
        status: 'inactive',
        modelAccuracy: 0,
        lastTrained: 0,
        threatsDetected: 0,
      },
    },
    geographicData: [],
    timeSeriesData: [],
    alerts: [],
    isConnected: false,
    lastUpdate: Date.now(),
    
    filters: {
      timeRange: '24h',
      threatTypes: [],
      severities: [],
      countries: [],
      blocked: undefined,
    },

    // Actions
    updateMetrics: (metrics) =>
      set((state) => ({
        ...state,
        metrics: { ...state.metrics, ...metrics },
        lastUpdate: Date.now(),
      })),

    addThreat: (threat) =>
      set((state) => ({
        ...state,
        threats: [threat, ...state.threats].slice(0, 1000), // Keep last 1000 threats
        lastUpdate: Date.now(),
      })),

    updateThreats: (threats) =>
      set((state) => ({
        ...state,
        threats,
        lastUpdate: Date.now(),
      })),

    updateRules: (rules) =>
      set((state) => ({
        ...state,
        rules,
        lastUpdate: Date.now(),
      })),

    updateSystemStatus: (status) =>
      set((state) => ({
        ...state,
        systemStatus: status,
        lastUpdate: Date.now(),
      })),

    updateGeographicData: (data) =>
      set((state) => ({
        ...state,
        geographicData: data,
        lastUpdate: Date.now(),
      })),

    updateTimeSeriesData: (data) =>
      set((state) => ({
        ...state,
        timeSeriesData: data,
        lastUpdate: Date.now(),
      })),

    setConnected: (connected) =>
      set((state) => ({
        ...state,
        isConnected: connected,
        lastUpdate: Date.now(),
      })),

    clearThreats: () =>
      set((state) => ({
        ...state,
        threats: [],
        lastUpdate: Date.now(),
      })),

    toggleRule: (ruleId) =>
      set((state) => ({
        ...state,
        rules: state.rules.map((rule) =>
          rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
        ),
        lastUpdate: Date.now(),
      })),

    updateRulePriority: (ruleId, priority) =>
      set((state) => ({
        ...state,
        rules: state.rules.map((rule) =>
          rule.id === ruleId ? { ...rule, priority } : rule
        ),
        lastUpdate: Date.now(),
      })),

    // Filters
    updateFilters: (newFilters) =>
      set((state) => ({
        filters: { ...state.filters, ...newFilters },
      })),

    // Computed getters
    getFilteredThreats: () => {
      const state = get();
      const { threats, filters } = state;
      const now = Date.now();
      
      // Time range filtering
      const timeRangeMs: Record<'1h' | '6h' | '24h' | '7d' | '30d', number> = {
        '1h': 60 * 60 * 1000,
        '6h': 6 * 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
      };

      const timeThreshold = now - timeRangeMs[filters.timeRange as keyof typeof timeRangeMs];

      return threats.filter((threat: ThreatData) => {
        // Time range filter
        if (threat.timestamp < timeThreshold) return false;
        
        // Threat type filter
        if (filters.threatTypes.length > 0 && !filters.threatTypes.includes(threat.type)) {
          return false;
        }
        
        // Severity filter
        if (filters.severities.length > 0 && !filters.severities.includes(threat.severity)) {
          return false;
        }
        
        // Country filter
        if (filters.countries.length > 0 && threat.country && !filters.countries.includes(threat.country)) {
          return false;
        }
        
        // Blocked status filter
        if (filters.blocked !== undefined && threat.blocked !== filters.blocked) {
          return false;
        }
        
        // IP address filter
        if (filters.ipAddress && !threat.clientIp.includes(filters.ipAddress)) {
          return false;
        }

        return true;
      });
    },

    getThreatsByType: () => {
      const threats = get().getFilteredThreats();
      const byType: Record<string, number> = {};
      
      threats.forEach((threat) => {
        byType[threat.type] = (byType[threat.type] || 0) + 1;
      });
      
      return byType;
    },

    getThreatsBySeverity: () => {
      const threats = get().getFilteredThreats();
      const bySeverity: Record<string, number> = {};
      
      threats.forEach((threat) => {
        bySeverity[threat.severity] = (bySeverity[threat.severity] || 0) + 1;
      });
      
      return bySeverity;
    },

    getTopAttackers: () => {
      const threats = get().getFilteredThreats();
      const attackers: Record<string, { count: number; country?: string }> = {};
      
      threats.forEach((threat) => {
        if (!attackers[threat.clientIp]) {
          attackers[threat.clientIp] = { count: 0, country: threat.country };
        }
        attackers[threat.clientIp].count++;
      });
      
      return Object.entries(attackers)
        .map(([ip, data]) => ({ ip, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
    },

    getActiveRules: () => {
      return get().rules.filter((rule) => rule.enabled);
    },
  }))
);

// Selectors for performance
export const useMetrics = () => useDashboardStore((state) => state.metrics);
export const useThreats = () => useDashboardStore((state) => state.getFilteredThreats());
export const useRules = () => useDashboardStore((state) => state.rules);
export const useSystemStatus = () => useDashboardStore((state) => state.systemStatus);
export const useIsConnected = () => useDashboardStore((state) => state.isConnected);
export const useFilters = () => useDashboardStore((state) => state.filters);