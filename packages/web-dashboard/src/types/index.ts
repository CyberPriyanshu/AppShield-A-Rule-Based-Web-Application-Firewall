// Dashboard Types for AppShield WAF
export interface SecurityMetrics {
  totalRequests: number;
  blockedRequests: number;
  allowedRequests: number;
  riskScore: number;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
  responseTime: number;
  uptime: number;
}

export interface ThreatData {
  id: string;
  timestamp: number;
  type: 'sql_injection' | 'xss' | 'path_traversal' | 'bot_attack' | 'ddos' | 'anomaly_detected' | 'geo_blocked' | 'malicious_bot' | 'known_malicious_ip';
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string;
  target: string;
  method: string;
  path: string;
  userAgent?: string;
  clientIp: string;
  country?: string;
  blocked: boolean;
  riskScore: number;
  description: string;
}

export interface WAFRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  type: 'regex' | 'ml' | 'geo' | 'rate_limit';
  enabled: boolean;
  priority: number;
  action: 'block' | 'allow' | 'monitor';
  conditions: RuleCondition[];
  statistics: {
    matches: number;
    blocks: number;
    lastTriggered?: number;
  };
}

export interface RuleCondition {
  field: 'path' | 'method' | 'headers' | 'query' | 'body' | 'ip' | 'country';
  operator: 'equals' | 'contains' | 'matches' | 'in' | 'not_in';
  value: string | string[];
}

export interface SystemStatus {
  wafProxy: {
    status: 'online' | 'offline' | 'degraded';
    port: number;
    uptime: number;
    memory: number;
    cpu: number;
  };
  database: {
    status: 'connected' | 'disconnected' | 'error';
    responseTime: number;
    connections: number;
  };
  mlSecurity: {
    status: 'active' | 'inactive' | 'training';
    modelAccuracy: number;
    lastTrained: number;
    threatsDetected: number;
  };
}

export interface GeographicData {
  country: string;
  countryCode: string;
  requests: number;
  blocked: number;
  riskScore: number;
  coordinates: [number, number];
}

export interface TimeSeriesData {
  timestamp: number;
  requests: number;
  blocked: number;
  threats: number;
  responseTime: number;
}

export interface AlertConfig {
  id: string;
  name: string;
  type: 'threshold' | 'anomaly' | 'rule_match';
  enabled: boolean;
  conditions: {
    metric: string;
    operator: 'gt' | 'lt' | 'eq';
    threshold: number;
    timeWindow: number; // minutes
  };
  actions: {
    email?: string[];
    webhook?: string;
    slack?: string;
  };
}

export interface DashboardState {
  metrics: SecurityMetrics;
  threats: ThreatData[];
  rules: WAFRule[];
  systemStatus: SystemStatus;
  geographicData: GeographicData[];
  timeSeriesData: TimeSeriesData[];
  alerts: AlertConfig[];
  isConnected: boolean;
  lastUpdate: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: number;
}

export interface WebSocketMessage {
  type: 'metrics_update' | 'threat_detected' | 'rule_triggered' | 'system_status' | 'alert';
  data: any;
  timestamp: number;
}

export interface FilterOptions {
  timeRange: '1h' | '6h' | '24h' | '7d' | '30d';
  threatTypes: string[];
  severities: string[];
  countries: string[];
  ipAddress?: string;
  blocked?: boolean;
}

export interface ChartData {
  name: string;
  value: number;
  color?: string;
  timestamp?: number;
}

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  render?: (value: any, row: any) => React.ReactNode;
}

export interface NavigationItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  badge?: number;
  children?: NavigationItem[];
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  refreshInterval: number; // seconds
  notifications: boolean;
  compactMode: boolean;
  defaultTimeRange: string;
}