import express, { Express, Request, Response, NextFunction } from 'express';
import { createServer, Server } from 'http';
import compression from 'compression';
import helmet from 'helmet';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import { Logger } from 'winston';
import { RedisClusterManager } from './redis-cluster';
import { PostgreSQLManager } from './postgresql-manager';

export interface LoadBalancerConfig {
  port: number;
  healthCheckPath: string;
  upstreamNodes: Array<{
    id: string;
    host: string;
    port: number;
    weight: number;
    maxConnections?: number;
  }>;
  algorithm: 'round-robin' | 'least-connections' | 'weighted-round-robin' | 'ip-hash';
  healthCheck: {
    interval: number;
    timeout: number;
    retries: number;
  };
  stickySession?: boolean;
}

export interface NodeHealth {
  id: string;
  isHealthy: boolean;
  responseTime: number;
  activeConnections: number;
  lastCheck: number;
  consecutiveFailures: number;
}

export interface RequestMetrics {
  totalRequests: number;
  activeConnections: number;
  avgResponseTime: number;
  errorRate: number;
}

export class LoadBalancer {
  private app: Express;
  private server: Server;
  private config: LoadBalancerConfig;
  private logger: Logger;
  private redis: RedisClusterManager;
  private db: PostgreSQLManager;
  
  private nodeHealth: Map<string, NodeHealth> = new Map();
  private roundRobinIndex: number = 0;
  private healthCheckInterval?: NodeJS.Timeout;
  private metrics: RequestMetrics = {
    totalRequests: 0,
    activeConnections: 0,
    avgResponseTime: 0,
    errorRate: 0
  };

  constructor(
    config: LoadBalancerConfig,
    logger: Logger,
    redis: RedisClusterManager,
    db: PostgreSQLManager
  ) {
    this.config = config;
    this.logger = logger;
    this.redis = redis;
    this.db = db;
    
    this.app = express();
    this.server = createServer(this.app);
    
    this.setupMiddleware();
    this.setupRoutes();
    this.initializeNodeHealth();
  }

  private setupMiddleware(): void {
    // Security and performance middleware
    this.app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false
    }));
    
    this.app.use(compression());
    this.app.use(cors());
    this.app.use(express.json({ limit: '10mb' }));
    
    // Request tracking middleware
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now();
      this.metrics.totalRequests++;
      this.metrics.activeConnections++;
      
      res.on('finish', () => {
        this.metrics.activeConnections--;
        const responseTime = Date.now() - startTime;
        this.updateResponseTimeMetrics(responseTime);
        
        if (res.statusCode >= 400) {
          this.metrics.errorRate = (this.metrics.errorRate + 1) / this.metrics.totalRequests;
        }
      });
      
      next();
    });
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get(this.config.healthCheckPath, (req: Request, res: Response) => {
      res.json({
        status: 'healthy',
        timestamp: Date.now(),
        uptime: process.uptime(),
        metrics: this.metrics,
        activeNodes: this.getHealthyNodes().length,
        totalNodes: this.config.upstreamNodes.length
      });
    });

    // Metrics endpoint
    this.app.get('/metrics', async (req: Request, res: Response) => {
      try {
        const clusterInfo = await this.redis.getClusterInfo();
        const dbHealth = await this.db.healthCheck();
        
        res.json({
          loadBalancer: this.metrics,
          nodes: Array.from(this.nodeHealth.values()),
          redis: clusterInfo,
          database: { healthy: dbHealth },
          timestamp: Date.now()
        });
      } catch (error) {
        this.logger.error('Failed to get metrics:', error);
        res.status(500).json({ error: 'Failed to get metrics' });
      }
    });

    // Main proxy handler
    this.app.use('*', async (req: Request, res: Response) => {
      try {
        await this.handleRequest(req, res);
      } catch (error) {
        this.logger.error('Request handling error:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    });
  }

  private async handleRequest(req: Request, res: Response): Promise<void> {
    const requestId = uuidv4();
    const startTime = Date.now();
    
    // Get client IP and session info
    const clientIp = this.getClientIp(req);
    const sessionId = await this.getOrCreateSession(req, clientIp);
    
    // Select upstream node
    const node = await this.selectUpstreamNode(req, sessionId);
    if (!node) {
      res.status(503).json({ error: 'No healthy upstream nodes available' });
      return;
    }

    try {
      // Forward request to selected node
      const response = await this.forwardRequest(req, node, requestId);
      
      // Update node connection count
      this.incrementNodeConnections(node.id);
      
      // Send response back to client
      res.status(response.status);
      if (response.headers) {
        Object.entries(response.headers).forEach(([key, value]) => {
          res.setHeader(key, value as string);
        });
      }
      res.send(response.data);
      
      // Log successful request
      await this.logRequest(requestId, req, node, startTime, false);
      
    } catch (error) {
      this.logger.error(`Request forwarding failed for node ${node.id}:`, error);
      
      // Mark node as potentially unhealthy
      this.handleNodeError(node.id);
      
      // Try with another node if available
      const backupNode = await this.selectUpstreamNode(req, sessionId, node.id);
      if (backupNode) {
        try {
          const response = await this.forwardRequest(req, backupNode, requestId);
          res.status(response.status).send(response.data);
          await this.logRequest(requestId, req, backupNode, startTime, false);
          return;
        } catch (backupError) {
          this.logger.error(`Backup node ${backupNode.id} also failed:`, backupError);
        }
      }
      
      // All nodes failed
      res.status(502).json({ error: 'Bad Gateway - All upstream nodes failed' });
      await this.logRequest(requestId, req, node, startTime, true);
      
    } finally {
      this.decrementNodeConnections(node.id);
    }
  }

  private async selectUpstreamNode(
    req: Request, 
    sessionId: string, 
    excludeNodeId?: string
  ): Promise<typeof this.config.upstreamNodes[0] | null> {
    const healthyNodes = this.getHealthyNodes().filter(node => 
      node.id !== excludeNodeId
    );
    
    if (healthyNodes.length === 0) {
      return null;
    }

    switch (this.config.algorithm) {
      case 'round-robin':
        return this.selectRoundRobin(healthyNodes);
        
      case 'least-connections':
        return this.selectLeastConnections(healthyNodes);
        
      case 'weighted-round-robin':
        return this.selectWeightedRoundRobin(healthyNodes);
        
      case 'ip-hash':
        return this.selectIpHash(req, healthyNodes);
        
      default:
        return this.selectRoundRobin(healthyNodes);
    }
  }

  private selectRoundRobin(nodes: typeof this.config.upstreamNodes): typeof nodes[0] {
    const node = nodes[this.roundRobinIndex % nodes.length];
    this.roundRobinIndex++;
    return node;
  }

  private selectLeastConnections(nodes: typeof this.config.upstreamNodes): typeof nodes[0] {
    return nodes.reduce((leastBusy, current) => {
      const currentConnections = this.nodeHealth.get(current.id)?.activeConnections || 0;
      const leastConnections = this.nodeHealth.get(leastBusy.id)?.activeConnections || 0;
      return currentConnections < leastConnections ? current : leastBusy;
    });
  }

  private selectWeightedRoundRobin(nodes: typeof this.config.upstreamNodes): typeof nodes[0] {
    const totalWeight = nodes.reduce((sum, node) => sum + node.weight, 0);
    let randomWeight = Math.random() * totalWeight;
    
    for (const node of nodes) {
      randomWeight -= node.weight;
      if (randomWeight <= 0) {
        return node;
      }
    }
    
    return nodes[0]; // Fallback
  }

  private selectIpHash(req: Request, nodes: typeof this.config.upstreamNodes): typeof nodes[0] {
    const clientIp = this.getClientIp(req);
    const hash = this.hashString(clientIp);
    const index = hash % nodes.length;
    return nodes[index];
  }

  private async forwardRequest(
    req: Request, 
    node: typeof this.config.upstreamNodes[0], 
    requestId: string
  ): Promise<any> {
    const fetch = (await import('node-fetch')).default;
    
    const url = `http://${node.host}:${node.port}${req.originalUrl}`;
    const headers = { ...req.headers };
    headers['x-request-id'] = requestId;
    headers['x-forwarded-for'] = this.getClientIp(req);
    headers['x-forwarded-proto'] = req.protocol;
    headers['x-forwarded-host'] = req.get('host') || '';
    
    const options: any = {
      method: req.method,
      headers,
      timeout: 30000,
    };
    
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      options.body = JSON.stringify(req.body);
    }
    
    const response = await fetch(url, options);
    const data = await response.text();
    
    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      data
    };
  }

  private async getOrCreateSession(req: Request, clientIp: string): Promise<string> {
    const sessionHeader = req.headers['x-session-id'] as string;
    
    if (sessionHeader) {
      const session = await this.redis.getSession(sessionHeader);
      if (session) {
        return sessionHeader;
      }
    }
    
    // Create new session
    const sessionId = uuidv4();
    await this.redis.setSession(sessionId, {
      id: sessionId,
      ip: clientIp,
      userAgent: req.headers['user-agent'] || '',
      requestCount: 0,
      threatScore: 0,
      isBlocked: false,
      firstSeen: Date.now(),
      lastSeen: Date.now()
    });
    
    return sessionId;
  }

  private getClientIp(req: Request): string {
    return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           '127.0.0.1';
  }

  private getHealthyNodes(): typeof this.config.upstreamNodes {
    return this.config.upstreamNodes.filter(node => {
      const health = this.nodeHealth.get(node.id);
      return health?.isHealthy !== false;
    });
  }

  private initializeNodeHealth(): void {
    for (const node of this.config.upstreamNodes) {
      this.nodeHealth.set(node.id, {
        id: node.id,
        isHealthy: true,
        responseTime: 0,
        activeConnections: 0,
        lastCheck: Date.now(),
        consecutiveFailures: 0
      });
    }
  }

  private incrementNodeConnections(nodeId: string): void {
    const health = this.nodeHealth.get(nodeId);
    if (health) {
      health.activeConnections++;
    }
  }

  private decrementNodeConnections(nodeId: string): void {
    const health = this.nodeHealth.get(nodeId);
    if (health && health.activeConnections > 0) {
      health.activeConnections--;
    }
  }

  private handleNodeError(nodeId: string): void {
    const health = this.nodeHealth.get(nodeId);
    if (health) {
      health.consecutiveFailures++;
      if (health.consecutiveFailures >= this.config.healthCheck.retries) {
        health.isHealthy = false;
        this.logger.warn(`Node ${nodeId} marked as unhealthy`);
      }
    }
  }

  private async performHealthCheck(): Promise<void> {
    const promises = this.config.upstreamNodes.map(async (node) => {
      try {
        const startTime = Date.now();
        const fetch = (await import('node-fetch')).default;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.healthCheck.timeout);
        
        const response = await fetch(
          `http://${node.host}:${node.port}${this.config.healthCheckPath}`,
          { signal: controller.signal }
        );
        
        clearTimeout(timeoutId);
        
        const responseTime = Date.now() - startTime;
        const health = this.nodeHealth.get(node.id)!;
        
        if (response.ok) {
          health.isHealthy = true;
          health.responseTime = responseTime;
          health.consecutiveFailures = 0;
          health.lastCheck = Date.now();
        } else {
          this.handleNodeError(node.id);
        }
        
      } catch (error) {
        this.logger.error(`Health check failed for node ${node.id}:`, error);
        this.handleNodeError(node.id);
      }
    });
    
    await Promise.all(promises);
  }

  private startHealthChecks(): void {
    this.healthCheckInterval = setInterval(
      () => this.performHealthCheck(),
      this.config.healthCheck.interval
    );
  }

  private stopHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
  }

  private async logRequest(
    requestId: string,
    req: Request,
    node: typeof this.config.upstreamNodes[0],
    startTime: number,
    failed: boolean
  ): Promise<void> {
    try {
      await this.db.logSecurityEvent({
        timestamp: new Date(),
        ip: this.getClientIp(req),
        userAgent: req.headers['user-agent'] || '',
        method: req.method,
        url: req.originalUrl,
        threatType: 'load_balancer',
        threatScore: failed ? 10 : 0,
        blocked: failed,
        rule: `forwarded_to_${node.id}`,
        nodeId: process.env.NODE_ID || 'load_balancer',
        metadata: {
          requestId,
          responseTime: Date.now() - startTime,
          upstreamNode: node.id,
          failed
        }
      });
    } catch (error) {
      this.logger.error('Failed to log request:', error);
    }
  }

  private updateResponseTimeMetrics(responseTime: number): void {
    this.metrics.avgResponseTime = (
      (this.metrics.avgResponseTime * (this.metrics.totalRequests - 1)) + responseTime
    ) / this.metrics.totalRequests;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Public methods
  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server.listen(this.config.port, () => {
        this.logger.info(`Load balancer started on port ${this.config.port}`);
        this.startHealthChecks();
        resolve();
      });
      
      this.server.on('error', (error) => {
        this.logger.error('Load balancer startup error:', error);
        reject(error);
      });
    });
  }

  async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.stopHealthChecks();
      this.server.close(() => {
        this.logger.info('Load balancer stopped');
        resolve();
      });
    });
  }

  getMetrics(): RequestMetrics {
    return { ...this.metrics };
  }

  getNodeHealth(): NodeHealth[] {
    return Array.from(this.nodeHealth.values());
  }
}