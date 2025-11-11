import express, { Express } from 'express';
import { createServer, Server } from 'http';
import { WebSocketServer } from 'ws';
import winston from 'winston';
import dotenv from 'dotenv';
import {
  RedisClusterManager,
  PostgreSQLManager,
  LoadBalancer,
  DistributedConfigManager
} from './index';

// Load environment variables
dotenv.config();

export interface AppShieldServerConfig {
  nodeId: string;
  nodeType: 'waf' | 'load-balancer' | 'dashboard';
  port: number;
  redis: {
    nodes: Array<{ host: string; port: number; }>;
    password?: string;
  };
  database: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  };
  loadBalancer?: {
    upstreamNodes: Array<{
      id: string;
      host: string;
      port: number;
      weight: number;
    }>;
    algorithm: 'round-robin' | 'least-connections' | 'weighted-round-robin' | 'ip-hash';
  };
  features: {
    mlEnabled: boolean;
    geoBlocking: boolean;
    botDetection: boolean;
  };
}

export class AppShieldDistributedServer {
  private config: AppShieldServerConfig;
  private logger!: winston.Logger;
  private app: Express;
  private server: Server;
  private wsServer?: WebSocketServer;
  
  // Core components
  private redis: RedisClusterManager;
  private database: PostgreSQLManager;
  private configManager: DistributedConfigManager;
  private loadBalancer?: LoadBalancer;
  
  private isRunning: boolean = false;

  constructor(config: AppShieldServerConfig) {
    this.config = config;
    this.setupLogger();
    this.app = express();
    this.server = createServer(this.app);
    
    // Initialize core components
    this.redis = new RedisClusterManager({
      nodes: config.redis.nodes,
      options: {
        password: config.redis.password,
        keyPrefix: 'appshield:',
        lazyConnect: true,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3
      }
    }, this.logger);

    this.database = new PostgreSQLManager({
      host: config.database.host,
      port: config.database.port,
      database: config.database.database,
      user: config.database.user,
      password: config.database.password,
      poolSize: 20,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 10000
    }, this.logger);

    this.configManager = new DistributedConfigManager(
      this.redis,
      this.database,
      this.logger,
      config.nodeId
    );

    this.setupMiddleware();
    this.setupRoutes();
    this.setupEventHandlers();
  }

  private setupLogger(): void {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
      ),
      defaultMeta: { 
        service: 'appshield-distributed',
        nodeId: this.config.nodeId,
        nodeType: this.config.nodeType
      },
      transports: [
        new winston.transports.File({ 
          filename: 'logs/error.log', 
          level: 'error' 
        }),
        new winston.transports.File({ 
          filename: 'logs/combined.log' 
        }),
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        })
      ]
    });
  }

  private setupMiddleware(): void {
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    
    // Request logging
    this.app.use((req, res, next) => {
      const startTime = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - startTime;
        this.logger.info('Request processed', {
          method: req.method,
          url: req.url,
          statusCode: res.statusCode,
          duration,
          ip: req.ip,
          userAgent: req.get('User-Agent')
        });
      });
      next();
    });
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get('/health', async (req, res) => {
      try {
        const health = {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          nodeId: this.config.nodeId,
          nodeType: this.config.nodeType,
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          services: {
            redis: await this.redis.healthCheck(),
            database: await this.database.healthCheck()
          }
        };

        res.json(health);
      } catch (error) {
        this.logger.error('Health check failed:', error);
        res.status(503).json({
          status: 'unhealthy',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Metrics endpoint
    this.app.get('/metrics', async (req, res) => {
      try {
        const metrics: any = {
          node: {
            id: this.config.nodeId,
            type: this.config.nodeType,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            cpu: process.cpuUsage()
          },
          redis: await this.redis.getClusterInfo(),
          config: {
            version: this.configManager.getConfigVersion(),
            lastUpdated: this.configManager.getLocalConfig().lastUpdated
          }
        };

        if (this.loadBalancer) {
          metrics.loadBalancer = {
            metrics: this.loadBalancer.getMetrics(),
            nodeHealth: this.loadBalancer.getNodeHealth()
          };
        }

        res.json(metrics);
      } catch (error) {
        this.logger.error('Failed to get metrics:', error);
        res.status(500).json({ error: 'Failed to get metrics' });
      }
    });

    // Configuration management endpoints
    this.app.get('/config', (req, res) => {
      const config = this.configManager.getLocalConfig();
      res.json(config);
    });

    this.app.post('/config/waf-rules/:ruleId', async (req, res) => {
      try {
        await this.configManager.updateWafRule(req.params.ruleId, req.body);
        res.json({ success: true });
      } catch (error) {
        this.logger.error('Failed to update WAF rule:', error);
        res.status(500).json({ error: 'Failed to update WAF rule' });
      }
    });

    this.app.post('/config/threat-patterns/:patternId', async (req, res) => {
      try {
        await this.configManager.updateThreatPattern(req.params.patternId, req.body);
        res.json({ success: true });
      } catch (error) {
        this.logger.error('Failed to update threat pattern:', error);
        res.status(500).json({ error: 'Failed to update threat pattern' });
      }
    });

    this.app.post('/config/security-settings', async (req, res) => {
      try {
        await this.configManager.updateSecuritySettings(req.body);
        res.json({ success: true });
      } catch (error) {
        this.logger.error('Failed to update security settings:', error);
        res.status(500).json({ error: 'Failed to update security settings' });
      }
    });

    // Node management endpoints
    this.app.get('/nodes', async (req, res) => {
      try {
        const nodes = this.configManager.getRegisteredNodes();
        res.json(nodes);
      } catch (error) {
        this.logger.error('Failed to get nodes:', error);
        res.status(500).json({ error: 'Failed to get nodes' });
      }
    });

    this.app.get('/nodes/health', async (req, res) => {
      try {
        const health = await this.configManager.getNodeHealth();
        res.json(health);
      } catch (error) {
        this.logger.error('Failed to get node health:', error);
        res.status(500).json({ error: 'Failed to get node health' });
      }
    });
  }

  private setupEventHandlers(): void {
    // Configuration update events
    this.configManager.on('configUpdated', (update) => {
      this.logger.info('Configuration updated', update);
      this.broadcastConfigUpdate(update);
    });

    this.configManager.on('nodeRegistered', (node) => {
      this.logger.info('New node registered', node);
      this.broadcastNodeUpdate(node);
    });

    // Redis events
    this.redis.on('connected', () => {
      this.logger.info('Redis cluster connected');
    });

    this.redis.on('error', (error) => {
      this.logger.error('Redis cluster error:', error);
    });

    this.redis.on('disconnected', () => {
      this.logger.warn('Redis cluster disconnected');
    });

    // Process events
    process.on('SIGTERM', () => this.gracefulShutdown());
    process.on('SIGINT', () => this.gracefulShutdown());
    process.on('uncaughtException', (error) => {
      this.logger.error('Uncaught exception:', error);
      this.gracefulShutdown();
    });
  }

  private setupWebSocket(): void {
    this.wsServer = new WebSocketServer({ server: this.server });
    
    this.wsServer.on('connection', (ws, req) => {
      this.logger.info('WebSocket connection established', {
        ip: req.socket.remoteAddress,
        userAgent: req.headers['user-agent']
      });

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleWebSocketMessage(ws, data);
        } catch (error) {
          this.logger.error('Invalid WebSocket message:', error);
        }
      });

      ws.on('close', () => {
        this.logger.info('WebSocket connection closed');
      });

      // Send initial config
      ws.send(JSON.stringify({
        type: 'config',
        data: this.configManager.getLocalConfig()
      }));
    });
  }

  private handleWebSocketMessage(ws: any, message: any): void {
    switch (message.type) {
      case 'subscribe':
        // Handle subscription to specific events
        break;
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
        break;
      default:
        this.logger.warn('Unknown WebSocket message type:', message.type);
    }
  }

  private broadcastConfigUpdate(update: any): void {
    if (this.wsServer) {
      const message = JSON.stringify({
        type: 'configUpdate',
        data: update
      });
      
      this.wsServer.clients.forEach((client) => {
        if (client.readyState === 1) { // WebSocket.OPEN
          client.send(message);
        }
      });
    }
  }

  private broadcastNodeUpdate(node: any): void {
    if (this.wsServer) {
      const message = JSON.stringify({
        type: 'nodeUpdate',
        data: node
      });
      
      this.wsServer.clients.forEach((client) => {
        if (client.readyState === 1) { // WebSocket.OPEN
          client.send(message);
        }
      });
    }
  }

  async start(): Promise<void> {
    try {
      this.logger.info('Starting AppShield Distributed Server...', {
        nodeId: this.config.nodeId,
        nodeType: this.config.nodeType,
        port: this.config.port
      });

      // Initialize Redis connection
      await this.redis.connect();
      this.logger.info('Redis cluster connected');

      // Initialize database
      await this.database.initialize();
      this.logger.info('Database initialized');

      // Initialize configuration manager
      await this.configManager.initialize();
      this.logger.info('Configuration manager initialized');

      // Setup load balancer if this is a load balancer node
      if (this.config.nodeType === 'load-balancer' && this.config.loadBalancer) {
        this.loadBalancer = new LoadBalancer({
          port: this.config.port,
          healthCheckPath: '/health',
          upstreamNodes: this.config.loadBalancer.upstreamNodes,
          algorithm: this.config.loadBalancer.algorithm,
          healthCheck: {
            interval: 5000,
            timeout: 3000,
            retries: 3
          }
        }, this.logger, this.redis, this.database);

        await this.loadBalancer.start();
        this.logger.info('Load balancer started');
      } else {
        // Setup WebSocket for other node types
        this.setupWebSocket();

        // Start HTTP server
        await new Promise<void>((resolve) => {
          this.server.listen(this.config.port, () => {
            this.logger.info(`Server started on port ${this.config.port}`);
            resolve();
          });
        });
      }

      this.isRunning = true;
      this.logger.info('AppShield Distributed Server started successfully');

    } catch (error) {
      this.logger.error('Failed to start server:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.logger.info('Stopping AppShield Distributed Server...');

    try {
      // Stop load balancer if running
      if (this.loadBalancer) {
        await this.loadBalancer.stop();
      }

      // Close WebSocket server
      if (this.wsServer) {
        this.wsServer.close();
      }

      // Shutdown configuration manager
      await this.configManager.shutdown();

      // Close database connection
      await this.database.close();

      // Disconnect from Redis
      await this.redis.disconnect();

      // Close HTTP server
      await new Promise<void>((resolve) => {
        this.server.close(() => {
          this.logger.info('HTTP server closed');
          resolve();
        });
      });

      this.isRunning = false;
      this.logger.info('AppShield Distributed Server stopped');

    } catch (error) {
      this.logger.error('Error during shutdown:', error);
      throw error;
    }
  }

  private async gracefulShutdown(): Promise<void> {
    this.logger.info('Received shutdown signal, starting graceful shutdown...');
    
    try {
      await this.stop();
      process.exit(0);
    } catch (error) {
      this.logger.error('Error during graceful shutdown:', error);
      process.exit(1);
    }
  }

  // Getters for testing and monitoring
  getRedis(): RedisClusterManager {
    return this.redis;
  }

  getDatabase(): PostgreSQLManager {
    return this.database;
  }

  getConfigManager(): DistributedConfigManager {
    return this.configManager;
  }

  getLoadBalancer(): LoadBalancer | undefined {
    return this.loadBalancer;
  }

  isHealthy(): boolean {
    return this.isRunning;
  }
}

// Factory function to create server from environment variables
export function createAppShieldServer(): AppShieldDistributedServer {
  const config: AppShieldServerConfig = {
    nodeId: process.env.NODE_ID || `node-${Date.now()}`,
    nodeType: (process.env.NODE_TYPE as any) || 'waf',
    port: parseInt(process.env.NODE_PORT || '3000'),
    redis: {
      nodes: (process.env.REDIS_NODES || 'localhost:6379')
        .split(',')
        .map(node => {
          const [host, port] = node.split(':');
          return { host, port: parseInt(port) };
        }),
      password: process.env.REDIS_PASSWORD
    },
    database: {
      host: process.env.POSTGRES_HOST || 'localhost',
      port: parseInt(process.env.POSTGRES_PORT || '5432'),
      database: process.env.POSTGRES_DB || 'appshield',
      user: process.env.POSTGRES_USER || 'appshield',
      password: process.env.POSTGRES_PASSWORD || 'appshield123'
    },
    loadBalancer: process.env.NODE_TYPE === 'load-balancer' ? {
      upstreamNodes: JSON.parse(process.env.LB_UPSTREAM_NODES || '[]'),
      algorithm: (process.env.LB_ALGORITHM as any) || 'round-robin'
    } : undefined,
    features: {
      mlEnabled: process.env.ML_ENABLED === 'true',
      geoBlocking: process.env.GEO_BLOCKING === 'true',
      botDetection: process.env.BOT_DETECTION === 'true'
    }
  };

  return new AppShieldDistributedServer(config);
}