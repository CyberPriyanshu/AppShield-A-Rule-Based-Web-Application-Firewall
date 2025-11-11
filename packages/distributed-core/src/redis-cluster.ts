import Redis, { Cluster } from 'ioredis';
import { EventEmitter } from 'events';
import { Logger } from 'winston';

export interface RedisClusterConfig {
  nodes: Array<{
    host: string;
    port: number;
  }>;
  options?: {
    password?: string;
    retryDelayOnFailover?: number;
    maxRetriesPerRequest?: number;
    lazyConnect?: boolean;
    keyPrefix?: string;
  };
}

export interface SessionData {
  id: string;
  ip: string;
  userAgent: string;
  requestCount: number;
  threatScore: number;
  isBlocked: boolean;
  firstSeen: number;
  lastSeen: number;
  geoLocation?: {
    country: string;
    city: string;
  };
}

export interface RateLimitData {
  count: number;
  windowStart: number;
  blocked: boolean;
}

export class RedisClusterManager extends EventEmitter {
  private cluster: Cluster;
  private logger: Logger;
  private isConnected: boolean = false;

  constructor(config: RedisClusterConfig, logger: Logger) {
    super();
    this.logger = logger;
    
    const clusterOptions = {
      ...config.options,
      enableOfflineQueue: false,
      retryDelayOnFailover: config.options?.retryDelayOnFailover || 100,
      maxRetriesPerRequest: config.options?.maxRetriesPerRequest || 3,
      lazyConnect: config.options?.lazyConnect || true,
    };

    this.cluster = new Redis.Cluster(config.nodes, clusterOptions);
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.cluster.on('connect', () => {
      this.isConnected = true;
      this.logger.info('Redis cluster connected');
      this.emit('connected');
    });

    this.cluster.on('error', (error: Error) => {
      this.logger.error('Redis cluster error:', error);
      this.emit('error', error);
    });

    this.cluster.on('close', () => {
      this.isConnected = false;
      this.logger.warn('Redis cluster connection closed');
      this.emit('disconnected');
    });

    this.cluster.on('reconnecting', () => {
      this.logger.info('Redis cluster reconnecting...');
      this.emit('reconnecting');
    });
  }

  async connect(): Promise<void> {
    try {
      await this.cluster.connect();
      this.logger.info('Successfully connected to Redis cluster');
    } catch (error) {
      this.logger.error('Failed to connect to Redis cluster:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.cluster.quit();
      this.logger.info('Disconnected from Redis cluster');
    } catch (error) {
      this.logger.error('Error disconnecting from Redis cluster:', error);
      throw error;
    }
  }

  // Session Management
  async setSession(sessionId: string, data: SessionData, ttl: number = 3600): Promise<void> {
    const key = `session:${sessionId}`;
    await this.cluster.setex(key, ttl, JSON.stringify(data));
  }

  async getSession(sessionId: string): Promise<SessionData | null> {
    const key = `session:${sessionId}`;
    const data = await this.cluster.get(key);
    return data ? JSON.parse(data) : null;
  }

  async updateSession(sessionId: string, updates: Partial<SessionData>): Promise<void> {
    const existing = await this.getSession(sessionId);
    if (existing) {
      const updated = { ...existing, ...updates };
      await this.setSession(sessionId, updated);
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    const key = `session:${sessionId}`;
    await this.cluster.del(key);
  }

  // Rate Limiting
  async checkRateLimit(
    identifier: string,
    windowSize: number,
    maxRequests: number
  ): Promise<RateLimitData> {
    const key = `ratelimit:${identifier}`;
    const now = Date.now();
    const windowStart = Math.floor(now / windowSize) * windowSize;

    const multi = this.cluster.multi();
    multi.hgetall(key);
    
    const result = await multi.exec();
    const data = result?.[0]?.[1] as Record<string, string> || {};

    const currentCount = parseInt(data.count || '0');
    const currentWindowStart = parseInt(data.windowStart || '0');

    let newCount = currentCount;
    let blocked = false;

    if (currentWindowStart === windowStart) {
      newCount = currentCount + 1;
      if (newCount > maxRequests) {
        blocked = true;
      }
    } else {
      newCount = 1;
    }

    // Update rate limit data
    const updateMulti = this.cluster.multi();
    updateMulti.hmset(key, {
      count: newCount.toString(),
      windowStart: windowStart.toString(),
      blocked: blocked.toString()
    });
    updateMulti.expire(key, Math.ceil(windowSize / 1000) + 1);
    await updateMulti.exec();

    return {
      count: newCount,
      windowStart,
      blocked
    };
  }

  // Threat Intelligence Sharing
  async shareThreats(threats: Array<{ ip: string; score: number; reason: string }>): Promise<void> {
    const pipeline = this.cluster.pipeline();
    
    for (const threat of threats) {
      const key = `threat:${threat.ip}`;
      const data = {
        score: threat.score,
        reason: threat.reason,
        timestamp: Date.now(),
        reportedBy: process.env.NODE_ID || 'unknown'
      };
      
      pipeline.hmset(key, data);
      pipeline.expire(key, 3600); // 1 hour TTL
    }

    await pipeline.exec();
    
    // Publish to other nodes
    await this.cluster.publish('threat_updates', JSON.stringify(threats));
  }

  async getThreatIntelligence(ip: string): Promise<any> {
    const key = `threat:${ip}`;
    const data = await this.cluster.hgetall(key);
    
    if (Object.keys(data).length === 0) {
      return null;
    }

    return {
      ip,
      score: parseFloat(data.score),
      reason: data.reason,
      timestamp: parseInt(data.timestamp),
      reportedBy: data.reportedBy
    };
  }

  // Configuration Management
  async setConfig(key: string, value: any): Promise<void> {
    const configKey = `config:${key}`;
    await this.cluster.set(configKey, JSON.stringify(value));
    
    // Notify other nodes of config change
    await this.cluster.publish('config_updates', JSON.stringify({ key, value }));
  }

  async getConfig(key: string): Promise<any> {
    const configKey = `config:${key}`;
    const data = await this.cluster.get(configKey);
    return data ? JSON.parse(data) : null;
  }

  // Node Health Monitoring
  async registerNode(nodeId: string, nodeInfo: any): Promise<void> {
    const key = `node:${nodeId}`;
    const data = {
      ...nodeInfo,
      lastHeartbeat: Date.now(),
      status: 'active'
    };
    
    await this.cluster.hmset(key, data);
    await this.cluster.expire(key, 30); // 30 second TTL
  }

  async getActiveNodes(): Promise<Array<any>> {
    const keys = await this.cluster.keys('node:*');
    const nodes = [];
    
    for (const key of keys) {
      const data = await this.cluster.hgetall(key);
      if (Object.keys(data).length > 0) {
        nodes.push({
          id: key.replace('node:', ''),
          ...data,
          lastHeartbeat: parseInt(data.lastHeartbeat)
        });
      }
    }
    
    return nodes;
  }

  // Cache Management
  async cacheSet(key: string, value: any, ttl?: number): Promise<void> {
    const cacheKey = `cache:${key}`;
    if (ttl) {
      await this.cluster.setex(cacheKey, ttl, JSON.stringify(value));
    } else {
      await this.cluster.set(cacheKey, JSON.stringify(value));
    }
  }

  async cacheGet(key: string): Promise<any> {
    const cacheKey = `cache:${key}`;
    const data = await this.cluster.get(cacheKey);
    return data ? JSON.parse(data) : null;
  }

  async cacheDelete(key: string): Promise<void> {
    const cacheKey = `cache:${key}`;
    await this.cluster.del(cacheKey);
  }

  // Atomic operations
  async incr(key: string): Promise<number> {
    return await this.cluster.incr(key);
  }

  async keys(pattern: string): Promise<string[]> {
    return await this.cluster.keys(pattern);
  }

  // Pub/Sub for real-time updates
  async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
    const subscriber = this.cluster.duplicate();
    await subscriber.subscribe(channel);
    subscriber.on('message', (receivedChannel: string, message: string) => {
      if (receivedChannel === channel) {
        callback(message);
      }
    });
  }

  async publish(channel: string, message: string): Promise<void> {
    await this.cluster.publish(channel, message);
  }

  // Health Check
  async healthCheck(): Promise<boolean> {
    try {
      await this.cluster.ping();
      return true;
    } catch (error) {
      this.logger.error('Redis cluster health check failed:', error);
      return false;
    }
  }

  // Metrics
  async getClusterInfo(): Promise<any> {
    try {
      const info = await (this.cluster as any).cluster('info');
      const nodes = await (this.cluster as any).cluster('nodes');
      
      return {
        info: this.parseRedisInfo(info as string),
        nodes: this.parseClusterNodes(nodes as string),
        isConnected: this.isConnected
      };
    } catch (error) {
      this.logger.error('Failed to get cluster info:', error);
      return null;
    }
  }

  private parseRedisInfo(info: string): Record<string, any> {
    const parsed: Record<string, any> = {};
    const lines = info.split('\r\n');
    
    for (const line of lines) {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        parsed[key] = value;
      }
    }
    
    return parsed;
  }

  private parseClusterNodes(nodes: string): Array<any> {
    const nodeList = [];
    const lines = nodes.split('\n');
    
    for (const line of lines) {
      if (line.trim()) {
        const parts = line.split(' ');
        nodeList.push({
          id: parts[0],
          address: parts[1],
          flags: parts[2],
          master: parts[3],
          pingSent: parts[4],
          pongReceived: parts[5],
          configEpoch: parts[6],
          linkState: parts[7],
          slots: parts.slice(8)
        });
      }
    }
    
    return nodeList;
  }
}