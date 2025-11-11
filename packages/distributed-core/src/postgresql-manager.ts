import { Pool, PoolClient, QueryResult } from 'pg';
import { Logger } from 'winston';

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  poolSize?: number;
  connectionTimeoutMillis?: number;
  idleTimeoutMillis?: number;
}

export interface SecurityEvent {
  id?: string;
  timestamp: Date;
  ip: string;
  userAgent: string;
  method: string;
  url: string;
  threatType: string;
  threatScore: number;
  blocked: boolean;
  rule?: string;
  nodeId: string;
  sessionId?: string;
  geoLocation?: {
    country: string;
    city: string;
    region: string;
  };
  metadata?: Record<string, any>;
}

export interface ThreatPattern {
  id?: string;
  name: string;
  pattern: string;
  type: 'regex' | 'ml' | 'signature';
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy: string;
  description?: string;
  falsePositiveRate?: number;
}

export interface WafRule {
  id?: string;
  name: string;
  condition: string;
  action: 'block' | 'log' | 'redirect';
  priority: number;
  enabled: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy: string;
  description?: string;
  tags?: string[];
}

export class PostgreSQLManager {
  private pool: Pool;
  private logger: Logger;
  private isConnected: boolean = false;

  constructor(config: DatabaseConfig, logger: Logger) {
    this.logger = logger;
    
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      ssl: config.ssl,
      max: config.poolSize || 20,
      connectionTimeoutMillis: config.connectionTimeoutMillis || 30000,
      idleTimeoutMillis: config.idleTimeoutMillis || 10000,
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.pool.on('connect', () => {
      if (!this.isConnected) {
        this.isConnected = true;
        this.logger.info('PostgreSQL pool connected');
      }
    });

    this.pool.on('error', (error: Error) => {
      this.logger.error('PostgreSQL pool error:', error);
      this.isConnected = false;
    });
  }

  async initialize(): Promise<void> {
    try {
      await this.createTables();
      await this.createIndexes();
      this.logger.info('PostgreSQL database initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize PostgreSQL database:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      // Security events table
      await client.query(`
        CREATE TABLE IF NOT EXISTS security_events (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ip INET NOT NULL,
          user_agent TEXT,
          method VARCHAR(10) NOT NULL,
          url TEXT NOT NULL,
          threat_type VARCHAR(50) NOT NULL,
          threat_score INTEGER NOT NULL,
          blocked BOOLEAN NOT NULL DEFAULT FALSE,
          rule TEXT,
          node_id VARCHAR(50) NOT NULL,
          session_id UUID,
          geo_country VARCHAR(3),
          geo_city VARCHAR(100),
          geo_region VARCHAR(100),
          metadata JSONB
        )
      `);

      // Threat patterns table
      await client.query(`
        CREATE TABLE IF NOT EXISTS threat_patterns (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL UNIQUE,
          pattern TEXT NOT NULL,
          type VARCHAR(20) NOT NULL CHECK (type IN ('regex', 'ml', 'signature')),
          severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
          enabled BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_by VARCHAR(100) NOT NULL,
          description TEXT,
          false_positive_rate DECIMAL(5,4)
        )
      `);

      // WAF rules table
      await client.query(`
        CREATE TABLE IF NOT EXISTS waf_rules (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name VARCHAR(255) NOT NULL UNIQUE,
          condition TEXT NOT NULL,
          action VARCHAR(20) NOT NULL CHECK (action IN ('block', 'log', 'redirect')),
          priority INTEGER NOT NULL,
          enabled BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_by VARCHAR(100) NOT NULL,
          description TEXT,
          tags TEXT[]
        )
      `);

      // Sessions table
      await client.query(`
        CREATE TABLE IF NOT EXISTS sessions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          session_id VARCHAR(255) NOT NULL UNIQUE,
          ip INET NOT NULL,
          user_agent TEXT,
          request_count INTEGER NOT NULL DEFAULT 0,
          threat_score INTEGER NOT NULL DEFAULT 0,
          is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
          first_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          geo_country VARCHAR(3),
          geo_city VARCHAR(100),
          expires_at TIMESTAMPTZ NOT NULL
        )
      `);

      // Node health table
      await client.query(`
        CREATE TABLE IF NOT EXISTS node_health (
          node_id VARCHAR(50) PRIMARY KEY,
          status VARCHAR(20) NOT NULL DEFAULT 'active',
          last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          cpu_usage DECIMAL(5,2),
          memory_usage DECIMAL(5,2),
          requests_per_second INTEGER,
          threat_detections_per_minute INTEGER,
          version VARCHAR(20),
          metadata JSONB
        )
      `);

      // Analytics aggregates table
      await client.query(`
        CREATE TABLE IF NOT EXISTS analytics_aggregates (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          period_start TIMESTAMPTZ NOT NULL,
          period_end TIMESTAMPTZ NOT NULL,
          period_type VARCHAR(10) NOT NULL CHECK (period_type IN ('hour', 'day', 'week', 'month')),
          total_requests BIGINT NOT NULL DEFAULT 0,
          blocked_requests BIGINT NOT NULL DEFAULT 0,
          unique_ips INTEGER NOT NULL DEFAULT 0,
          top_threat_types JSONB,
          top_countries JSONB,
          avg_threat_score DECIMAL(5,2),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

    } finally {
      client.release();
    }
  }

  private async createIndexes(): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      // Security events indexes
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_timestamp ON security_events (timestamp)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_ip ON security_events (ip)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_threat_type ON security_events (threat_type)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_blocked ON security_events (blocked)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_security_events_node_id ON security_events (node_id)');

      // Sessions indexes
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_session_id ON sessions (session_id)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_ip ON sessions (ip)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at)');

      // Rules indexes
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_waf_rules_enabled ON waf_rules (enabled)');
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_waf_rules_priority ON waf_rules (priority)');

      // Analytics indexes
      await client.query('CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_analytics_period ON analytics_aggregates (period_start, period_end, period_type)');

    } finally {
      client.release();
    }
  }

  // Security Events Management
  async logSecurityEvent(event: SecurityEvent): Promise<string> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        INSERT INTO security_events 
        (timestamp, ip, user_agent, method, url, threat_type, threat_score, blocked, rule, node_id, session_id, geo_country, geo_city, geo_region, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING id
      `;
      
      const result = await client.query(query, [
        event.timestamp,
        event.ip,
        event.userAgent,
        event.method,
        event.url,
        event.threatType,
        event.threatScore,
        event.blocked,
        event.rule,
        event.nodeId,
        event.sessionId,
        event.geoLocation?.country,
        event.geoLocation?.city,
        event.geoLocation?.region,
        event.metadata
      ]);

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async getSecurityEvents(
    limit: number = 100,
    offset: number = 0,
    filters?: {
      startTime?: Date;
      endTime?: Date;
      ip?: string;
      threatType?: string;
      blocked?: boolean;
      nodeId?: string;
    }
  ): Promise<SecurityEvent[]> {
    const client = await this.pool.connect();
    
    try {
      let query = 'SELECT * FROM security_events WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (filters) {
        if (filters.startTime) {
          query += ` AND timestamp >= $${paramIndex++}`;
          params.push(filters.startTime);
        }
        if (filters.endTime) {
          query += ` AND timestamp <= $${paramIndex++}`;
          params.push(filters.endTime);
        }
        if (filters.ip) {
          query += ` AND ip = $${paramIndex++}`;
          params.push(filters.ip);
        }
        if (filters.threatType) {
          query += ` AND threat_type = $${paramIndex++}`;
          params.push(filters.threatType);
        }
        if (filters.blocked !== undefined) {
          query += ` AND blocked = $${paramIndex++}`;
          params.push(filters.blocked);
        }
        if (filters.nodeId) {
          query += ` AND node_id = $${paramIndex++}`;
          params.push(filters.nodeId);
        }
      }

      query += ` ORDER BY timestamp DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
      params.push(limit, offset);

      const result = await client.query(query, params);
      
      return result.rows.map(row => ({
        id: row.id,
        timestamp: row.timestamp,
        ip: row.ip,
        userAgent: row.user_agent,
        method: row.method,
        url: row.url,
        threatType: row.threat_type,
        threatScore: row.threat_score,
        blocked: row.blocked,
        rule: row.rule,
        nodeId: row.node_id,
        sessionId: row.session_id,
        geoLocation: row.geo_country ? {
          country: row.geo_country,
          city: row.geo_city,
          region: row.geo_region
        } : undefined,
        metadata: row.metadata
      }));
    } finally {
      client.release();
    }
  }

  // Threat Patterns Management
  async createThreatPattern(pattern: ThreatPattern): Promise<string> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        INSERT INTO threat_patterns 
        (name, pattern, type, severity, enabled, created_by, description, false_positive_rate)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `;
      
      const result = await client.query(query, [
        pattern.name,
        pattern.pattern,
        pattern.type,
        pattern.severity,
        pattern.enabled,
        pattern.createdBy,
        pattern.description,
        pattern.falsePositiveRate
      ]);

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async getThreatPatterns(enabled?: boolean): Promise<ThreatPattern[]> {
    const client = await this.pool.connect();
    
    try {
      let query = 'SELECT * FROM threat_patterns';
      const params: any[] = [];
      
      if (enabled !== undefined) {
        query += ' WHERE enabled = $1';
        params.push(enabled);
      }
      
      query += ' ORDER BY created_at DESC';
      
      const result = await client.query(query, params);
      
      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        pattern: row.pattern,
        type: row.type,
        severity: row.severity,
        enabled: row.enabled,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        createdBy: row.created_by,
        description: row.description,
        falsePositiveRate: row.false_positive_rate
      }));
    } finally {
      client.release();
    }
  }

  // WAF Rules Management
  async createWafRule(rule: WafRule): Promise<string> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        INSERT INTO waf_rules 
        (name, condition, action, priority, enabled, created_by, description, tags)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `;
      
      const result = await client.query(query, [
        rule.name,
        rule.condition,
        rule.action,
        rule.priority,
        rule.enabled,
        rule.createdBy,
        rule.description,
        rule.tags
      ]);

      return result.rows[0].id;
    } finally {
      client.release();
    }
  }

  async getWafRules(enabled?: boolean): Promise<WafRule[]> {
    const client = await this.pool.connect();
    
    try {
      let query = 'SELECT * FROM waf_rules';
      const params: any[] = [];
      
      if (enabled !== undefined) {
        query += ' WHERE enabled = $1';
        params.push(enabled);
      }
      
      query += ' ORDER BY priority ASC, created_at DESC';
      
      const result = await client.query(query, params);
      
      return result.rows.map(row => ({
        id: row.id,
        name: row.name,
        condition: row.condition,
        action: row.action,
        priority: row.priority,
        enabled: row.enabled,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        createdBy: row.created_by,
        description: row.description,
        tags: row.tags
      }));
    } finally {
      client.release();
    }
  }

  // Analytics and Reporting
  async getThreatStatistics(startTime: Date, endTime: Date): Promise<any> {
    const client = await this.pool.connect();
    
    try {
      const query = `
        SELECT 
          COUNT(*) as total_events,
          COUNT(*) FILTER (WHERE blocked = true) as blocked_events,
          COUNT(DISTINCT ip) as unique_ips,
          AVG(threat_score) as avg_threat_score,
          threat_type,
          COUNT(*) as count
        FROM security_events 
        WHERE timestamp BETWEEN $1 AND $2
        GROUP BY threat_type
        ORDER BY count DESC
      `;
      
      const result = await client.query(query, [startTime, endTime]);
      
      return {
        summary: {
          totalEvents: parseInt(result.rows[0]?.total_events || '0'),
          blockedEvents: parseInt(result.rows[0]?.blocked_events || '0'),
          uniqueIps: parseInt(result.rows[0]?.unique_ips || '0'),
          avgThreatScore: parseFloat(result.rows[0]?.avg_threat_score || '0')
        },
        threatTypes: result.rows.map(row => ({
          type: row.threat_type,
          count: parseInt(row.count)
        }))
      };
    } finally {
      client.release();
    }
  }

  // Health Check
  async healthCheck(): Promise<boolean> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
      return true;
    } catch (error) {
      this.logger.error('PostgreSQL health check failed:', error);
      return false;
    }
  }

  // Connection cleanup
  async close(): Promise<void> {
    await this.pool.end();
    this.logger.info('PostgreSQL pool closed');
  }
}