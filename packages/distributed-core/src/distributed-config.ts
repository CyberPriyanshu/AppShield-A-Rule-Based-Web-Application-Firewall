import { EventEmitter } from 'events';
import { Logger } from 'winston';
import { RedisClusterManager } from './redis-cluster';
import { PostgreSQLManager } from './postgresql-manager';

export interface ConfigUpdate {
  key: string;
  value: any;
  timestamp: number;
  nodeId: string;
  version: number;
}

export interface NodeConfig {
  wafRules: any[];
  threatPatterns: any[];
  rateLimits: any[];
  securitySettings: any;
  version: number;
  lastUpdated: number;
}

export interface NodeRegistration {
  nodeId: string;
  type: 'waf' | 'load-balancer' | 'dashboard';
  version: string;
  capabilities: string[];
  endpoint: string;
  metadata: Record<string, any>;
}

export class DistributedConfigManager extends EventEmitter {
  private redis: RedisClusterManager;
  private db: PostgreSQLManager;
  private logger: Logger;
  private nodeId: string;
  private configVersion: number = 0;
  private localConfig: NodeConfig;
  private syncInterval?: NodeJS.Timeout;
  private registeredNodes: Map<string, NodeRegistration> = new Map();

  constructor(
    redis: RedisClusterManager,
    db: PostgreSQLManager,
    logger: Logger,
    nodeId: string
  ) {
    super();
    this.redis = redis;
    this.db = db;
    this.logger = logger;
    this.nodeId = nodeId;
    
    this.localConfig = {
      wafRules: [],
      threatPatterns: [],
      rateLimits: [],
      securitySettings: {},
      version: 0,
      lastUpdated: Date.now()
    };

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    // Listen for configuration updates from other nodes
    this.redis.subscribe('config_updates', (message: string) => {
      try {
        const update: ConfigUpdate = JSON.parse(message);
        if (update.nodeId !== this.nodeId) {
          this.handleConfigUpdate(update);
        }
      } catch (error) {
        this.logger.error('Failed to parse config update:', error);
      }
    });

    // Listen for node registrations
    this.redis.subscribe('node_registration', (message: string) => {
      try {
        const registration: NodeRegistration = JSON.parse(message);
        this.handleNodeRegistration(registration);
      } catch (error) {
        this.logger.error('Failed to parse node registration:', error);
      }
    });
  }

  async initialize(): Promise<void> {
    try {
      // Load initial configuration from database
      await this.loadConfigFromDatabase();
      
      // Start periodic sync
      this.startPeriodicSync();
      
      // Register this node
      await this.registerNode();
      
      this.logger.info(`Distributed config manager initialized for node ${this.nodeId}`);
    } catch (error) {
      this.logger.error('Failed to initialize distributed config manager:', error);
      throw error;
    }
  }

  private async loadConfigFromDatabase(): Promise<void> {
    try {
      // Load WAF rules
      const wafRules = await this.db.getWafRules(true);
      
      // Load threat patterns
      const threatPatterns = await this.db.getThreatPatterns(true);
      
      // Load cached config version
      const versionData = await this.redis.getConfig('global_config_version');
      const version = versionData ? parseInt(versionData) : 0;
      
      this.localConfig = {
        wafRules,
        threatPatterns,
        rateLimits: [], // TODO: Implement rate limit config
        securitySettings: {}, // TODO: Implement security settings
        version,
        lastUpdated: Date.now()
      };
      
      this.configVersion = version;
      this.logger.info(`Loaded configuration version ${version}`);
      
    } catch (error) {
      this.logger.error('Failed to load config from database:', error);
      throw error;
    }
  }

  private async handleConfigUpdate(update: ConfigUpdate): Promise<void> {
    try {
      if (update.version > this.configVersion) {
        this.logger.info(`Received config update v${update.version} from node ${update.nodeId}`);
        
        // Update local configuration
        await this.applyConfigUpdate(update);
        
        // Emit event for local listeners
        this.emit('configUpdated', {
          key: update.key,
          value: update.value,
          version: update.version
        });
        
        this.configVersion = update.version;
        this.localConfig.version = update.version;
        this.localConfig.lastUpdated = Date.now();
      }
    } catch (error) {
      this.logger.error('Failed to handle config update:', error);
    }
  }

  private async applyConfigUpdate(update: ConfigUpdate): Promise<void> {
    switch (update.key) {
      case 'waf_rules':
        this.localConfig.wafRules = await this.db.getWafRules(true);
        break;
        
      case 'threat_patterns':
        this.localConfig.threatPatterns = await this.db.getThreatPatterns(true);
        break;
        
      case 'rate_limits':
        // TODO: Implement rate limit config updates
        break;
        
      case 'security_settings':
        this.localConfig.securitySettings = update.value;
        break;
        
      default:
        this.logger.warn(`Unknown config key: ${update.key}`);
    }
  }

  private async handleNodeRegistration(registration: NodeRegistration): Promise<void> {
    try {
      this.registeredNodes.set(registration.nodeId, registration);
      this.logger.info(`Node ${registration.nodeId} registered as ${registration.type}`);
      
      // Send current config to new node if it's a WAF node
      if (registration.type === 'waf') {
        await this.sendConfigToNode(registration.nodeId);
      }
      
      this.emit('nodeRegistered', registration);
    } catch (error) {
      this.logger.error('Failed to handle node registration:', error);
    }
  }

  private async sendConfigToNode(nodeId: string): Promise<void> {
    try {
      const configUpdate: ConfigUpdate = {
        key: 'full_config',
        value: this.localConfig,
        timestamp: Date.now(),
        nodeId: this.nodeId,
        version: this.configVersion
      };
      
      await this.redis.publish(`config_sync_${nodeId}`, JSON.stringify(configUpdate));
      this.logger.info(`Sent full config to node ${nodeId}`);
    } catch (error) {
      this.logger.error(`Failed to send config to node ${nodeId}:`, error);
    }
  }

  async registerNode(): Promise<void> {
    try {
      const registration: NodeRegistration = {
        nodeId: this.nodeId,
        type: this.getNodeType(),
        version: process.env.APP_VERSION || '1.0.0',
        capabilities: this.getNodeCapabilities(),
        endpoint: this.getNodeEndpoint(),
        metadata: {
          startTime: Date.now(),
          pid: process.pid,
          platform: process.platform,
          nodeVersion: process.version
        }
      };
      
      // Store in Redis with TTL
      await this.redis.cacheSet(
        `node_registration_${this.nodeId}`,
        registration,
        60 // 1 minute TTL, refreshed by heartbeat
      );
      
      // Publish registration to other nodes
      await this.redis.publish('node_registration', JSON.stringify(registration));
      
      this.logger.info(`Node ${this.nodeId} registered successfully`);
    } catch (error) {
      this.logger.error('Failed to register node:', error);
      throw error;
    }
  }

  private getNodeType(): 'waf' | 'load-balancer' | 'dashboard' {
    // Determine node type based on environment or configuration
    return (process.env.NODE_TYPE as any) || 'waf';
  }

  private getNodeCapabilities(): string[] {
    const capabilities = ['basic_waf'];
    
    if (process.env.ML_ENABLED === 'true') {
      capabilities.push('ml_detection');
    }
    
    if (process.env.GEO_BLOCKING === 'true') {
      capabilities.push('geo_blocking');
    }
    
    if (process.env.BOT_DETECTION === 'true') {
      capabilities.push('bot_detection');
    }
    
    return capabilities;
  }

  private getNodeEndpoint(): string {
    const host = process.env.NODE_HOST || 'localhost';
    const port = process.env.NODE_PORT || '3000';
    return `http://${host}:${port}`;
  }

  private startPeriodicSync(): void {
    this.syncInterval = setInterval(async () => {
      try {
        await this.syncConfiguration();
        await this.sendHeartbeat();
      } catch (error) {
        this.logger.error('Periodic sync failed:', error);
      }
    }, 30000); // 30 seconds
  }

  private async syncConfiguration(): Promise<void> {
    try {
      // Check if there's a newer configuration version
      const remoteVersion = await this.redis.getConfig('global_config_version');
      const remoteVersionNum = remoteVersion ? parseInt(remoteVersion) : 0;
      
      if (remoteVersionNum > this.configVersion) {
        this.logger.info(`Syncing configuration: local v${this.configVersion} -> remote v${remoteVersionNum}`);
        await this.loadConfigFromDatabase();
      }
    } catch (error) {
      this.logger.error('Failed to sync configuration:', error);
    }
  }

  private async sendHeartbeat(): Promise<void> {
    try {
      const heartbeat = {
        nodeId: this.nodeId,
        timestamp: Date.now(),
        status: 'active',
        configVersion: this.configVersion,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage()
      };
      
      await this.redis.cacheSet(`heartbeat_${this.nodeId}`, heartbeat, 60);
      await this.redis.publish('node_heartbeat', JSON.stringify(heartbeat));
    } catch (error) {
      this.logger.error('Failed to send heartbeat:', error);
    }
  }

  // Public API methods
  async updateWafRule(ruleId: string, updates: any): Promise<void> {
    try {
      // Update in database first
      // TODO: Implement database update method
      
      // Increment global config version
      const newVersion = await this.incrementConfigVersion();
      
      // Broadcast update to all nodes
      const update: ConfigUpdate = {
        key: 'waf_rules',
        value: { ruleId, updates },
        timestamp: Date.now(),
        nodeId: this.nodeId,
        version: newVersion
      };
      
      await this.redis.publish('config_updates', JSON.stringify(update));
      this.logger.info(`WAF rule ${ruleId} updated and broadcasted`);
    } catch (error) {
      this.logger.error('Failed to update WAF rule:', error);
      throw error;
    }
  }

  async updateThreatPattern(patternId: string, updates: any): Promise<void> {
    try {
      // Update in database first
      // TODO: Implement database update method
      
      // Increment global config version
      const newVersion = await this.incrementConfigVersion();
      
      // Broadcast update to all nodes
      const update: ConfigUpdate = {
        key: 'threat_patterns',
        value: { patternId, updates },
        timestamp: Date.now(),
        nodeId: this.nodeId,
        version: newVersion
      };
      
      await this.redis.publish('config_updates', JSON.stringify(update));
      this.logger.info(`Threat pattern ${patternId} updated and broadcasted`);
    } catch (error) {
      this.logger.error('Failed to update threat pattern:', error);
      throw error;
    }
  }

  async updateSecuritySettings(settings: any): Promise<void> {
    try {
      // Store in Redis cache
      await this.redis.setConfig('security_settings', settings);
      
      // Increment global config version
      const newVersion = await this.incrementConfigVersion();
      
      // Broadcast update to all nodes
      const update: ConfigUpdate = {
        key: 'security_settings',
        value: settings,
        timestamp: Date.now(),
        nodeId: this.nodeId,
        version: newVersion
      };
      
      await this.redis.publish('config_updates', JSON.stringify(update));
      this.logger.info('Security settings updated and broadcasted');
    } catch (error) {
      this.logger.error('Failed to update security settings:', error);
      throw error;
    }
  }

  private async incrementConfigVersion(): Promise<number> {
    try {
      // Use Redis atomic increment
      const newVersion = await this.redis.incr('global_config_version');
      this.configVersion = newVersion;
      return newVersion;
    } catch (error) {
      this.logger.error('Failed to increment config version:', error);
      throw error;
    }
  }

  // Getters
  getLocalConfig(): NodeConfig {
    return { ...this.localConfig };
  }

  getConfigVersion(): number {
    return this.configVersion;
  }

  getRegisteredNodes(): NodeRegistration[] {
    return Array.from(this.registeredNodes.values());
  }

  async getNodeHealth(): Promise<any[]> {
    try {
      const keys = await this.redis.keys('heartbeat_*');
      const heartbeats = [];
      
      for (const key of keys) {
        const data = await this.redis.cacheGet(key.replace('cache:', ''));
        if (data) {
          heartbeats.push(data);
        }
      }
      
      return heartbeats;
    } catch (error) {
      this.logger.error('Failed to get node health:', error);
      return [];
    }
  }

  // Cleanup
  async shutdown(): Promise<void> {
    try {
      if (this.syncInterval) {
        clearInterval(this.syncInterval);
      }
      
      // Unregister node
      await this.redis.cacheDelete(`node_registration_${this.nodeId}`);
      await this.redis.cacheDelete(`heartbeat_${this.nodeId}`);
      
      this.logger.info(`Node ${this.nodeId} unregistered`);
    } catch (error) {
      this.logger.error('Failed to shutdown config manager:', error);
    }
  }
}