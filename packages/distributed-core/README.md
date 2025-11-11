# AppShield Distributed Core

Enterprise-grade distributed architecture components for AppShield WAF, enabling horizontal scaling, high availability, and centralized management across multiple nodes.

## Features

### 🔄 Redis Cluster Management
- **Session Synchronization**: Shared session state across all WAF nodes
- **Rate Limiting**: Distributed rate limiting with Redis counters
- **Threat Intelligence**: Real-time threat sharing between nodes
- **Configuration Cache**: Centralized configuration with pub/sub updates
- **Health Monitoring**: Node health tracking and status reporting

### 🗄️ PostgreSQL Enterprise Database
- **Event Logging**: Centralized security event storage and analytics
- **Rule Management**: Persistent storage for WAF rules and threat patterns
- **Session Tracking**: Enhanced session management with geo-location
- **Analytics Data**: Aggregated statistics and reporting data
- **Performance Optimization**: Indexes and connection pooling

### ⚖️ Intelligent Load Balancer
- **Multiple Algorithms**: Round-robin, least-connections, weighted, IP-hash
- **Health Checks**: Automatic node failure detection and recovery
- **Sticky Sessions**: Session affinity for stateful applications
- **Real-time Metrics**: Request tracking, response times, error rates
- **Graceful Failover**: Automatic backup node selection

### 🔧 Distributed Configuration
- **Real-time Updates**: Configuration changes propagated instantly
- **Version Control**: Config versioning with conflict resolution
- **Node Discovery**: Automatic node registration and capability detection
- **Heartbeat Monitoring**: Continuous health monitoring
- **Event-driven**: Reactive configuration management

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   WAF Node 1    │    │   WAF Node 2    │
│   Port: 8080    │────│   Port: 3000    │    │   Port: 3001    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
         ┌─────────────────┐     │     ┌─────────────────┐
         │  Redis Cluster  │─────┼─────│   PostgreSQL    │
         │   Port: 6379    │     │     │   Port: 5432    │
         └─────────────────┘     │     └─────────────────┘
                                 │
         ┌─────────────────┐     │     ┌─────────────────┐
         │  Web Dashboard  │─────┘     │  Config Manager │
         │   Port: 3001    │           │  (Background)   │
         └─────────────────┘           └─────────────────┘
```

## Quick Start

### 1. Install Dependencies

```bash
cd packages/distributed-core
npm install
```

### 2. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit configuration
nano .env
```

### 3. Build the Package

```bash
npm run build
```

### 4. Start Services

```bash
# Start Redis cluster (requires Redis installation)
redis-server --port 6379 --cluster-enabled yes

# Start PostgreSQL (requires PostgreSQL installation)
systemctl start postgresql

# Start the distributed system
npm start
```

## Configuration

### Environment Variables

```bash
# Node Configuration
NODE_ID=waf-node-1
NODE_TYPE=waf
NODE_HOST=localhost
NODE_PORT=3000
APP_VERSION=1.0.0

# Redis Cluster
REDIS_NODES=localhost:6379,localhost:6380,localhost:6381
REDIS_PASSWORD=your_redis_password

# PostgreSQL
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=appshield
POSTGRES_USER=appshield
POSTGRES_PASSWORD=your_db_password

# Load Balancer
LB_PORT=8080
LB_ALGORITHM=round-robin
LB_HEALTH_CHECK_INTERVAL=5000

# Features
ML_ENABLED=true
GEO_BLOCKING=true
BOT_DETECTION=true
```

### Redis Cluster Setup

For production deployment, set up a Redis cluster:

```bash
# Create cluster nodes
redis-server --port 7000 --cluster-enabled yes --cluster-config-file nodes-7000.conf
redis-server --port 7001 --cluster-enabled yes --cluster-config-file nodes-7001.conf
redis-server --port 7002 --cluster-enabled yes --cluster-config-file nodes-7002.conf

# Initialize cluster
redis-cli --cluster create 127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002
```

### PostgreSQL Setup

```sql
-- Create database
CREATE DATABASE appshield;

-- Create user
CREATE USER appshield WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE appshield TO appshield;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

## Usage Examples

### Basic Setup

```typescript
import { 
  RedisClusterManager, 
  PostgreSQLManager, 
  LoadBalancer,
  DistributedConfigManager 
} from '@appshield/distributed-core';

// Initialize Redis cluster
const redis = new RedisClusterManager({
  nodes: [
    { host: 'localhost', port: 6379 },
    { host: 'localhost', port: 6380 },
    { host: 'localhost', port: 6381 }
  ]
}, logger);

// Initialize PostgreSQL
const db = new PostgreSQLManager({
  host: 'localhost',
  port: 5432,
  database: 'appshield',
  user: 'appshield',
  password: 'password'
}, logger);

// Initialize distributed config
const config = new DistributedConfigManager(redis, db, logger, 'node-1');

// Start services
await redis.connect();
await db.initialize();
await config.initialize();
```

### Load Balancer Configuration

```typescript
const loadBalancer = new LoadBalancer({
  port: 8080,
  healthCheckPath: '/health',
  upstreamNodes: [
    { id: 'waf-1', host: 'localhost', port: 3000, weight: 1 },
    { id: 'waf-2', host: 'localhost', port: 3001, weight: 1 },
    { id: 'waf-3', host: 'localhost', port: 3002, weight: 2 }
  ],
  algorithm: 'weighted-round-robin',
  healthCheck: {
    interval: 5000,
    timeout: 3000,
    retries: 3
  },
  stickySession: true
}, logger, redis, db);

await loadBalancer.start();
```

### Session Management

```typescript
// Create session
await redis.setSession('session-123', {
  id: 'session-123',
  ip: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
  requestCount: 1,
  threatScore: 0,
  isBlocked: false,
  firstSeen: Date.now(),
  lastSeen: Date.now()
});

// Check rate limit
const rateLimit = await redis.checkRateLimit(
  'user-192.168.1.100',
  60000, // 1 minute window
  100    // 100 requests max
);

if (rateLimit.blocked) {
  // Handle rate limit exceeded
}
```

### Configuration Updates

```typescript
// Update WAF rule across all nodes
await config.updateWafRule('rule-123', {
  enabled: false,
  priority: 5
});

// Update security settings
await config.updateSecuritySettings({
  maxRequestSize: '10MB',
  enableMLDetection: true,
  geoBlockCountries: ['CN', 'RU']
});

// Listen for config changes
config.on('configUpdated', (update) => {
  console.log(`Config updated: ${update.key} v${update.version}`);
});
```

### Threat Intelligence Sharing

```typescript
// Share threat intelligence
await redis.shareThreats([
  { ip: '192.168.1.100', score: 85, reason: 'SQL injection attempt' },
  { ip: '10.0.0.50', score: 70, reason: 'Suspicious bot behavior' }
]);

// Get threat intel for IP
const threat = await redis.getThreatIntelligence('192.168.1.100');
if (threat && threat.score > 80) {
  // Handle high-threat IP
}
```

### Analytics and Monitoring

```typescript
// Log security event
await db.logSecurityEvent({
  timestamp: new Date(),
  ip: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
  method: 'POST',
  url: '/api/login',
  threatType: 'brute_force',
  threatScore: 75,
  blocked: true,
  rule: 'rate_limit_exceeded',
  nodeId: 'waf-node-1'
});

// Get threat statistics
const stats = await db.getThreatStatistics(
  new Date(Date.now() - 86400000), // Last 24 hours
  new Date()
);
```

## Monitoring and Metrics

### Health Check Endpoints

- **Load Balancer**: `GET /health`
- **Individual Nodes**: `GET /health`
- **Metrics**: `GET /metrics`

### Prometheus Integration

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'appshield-loadbalancer'
    static_configs:
      - targets: ['localhost:8080']
    metrics_path: /metrics
    
  - job_name: 'appshield-waf-nodes'
    static_configs:
      - targets: ['localhost:3000', 'localhost:3001', 'localhost:3002']
    metrics_path: /metrics
```

### Key Metrics

- **Request Rate**: Requests per second across all nodes
- **Response Time**: Average response time by node
- **Error Rate**: 4xx/5xx response percentage
- **Threat Detection**: Threats detected per minute
- **Node Health**: Active/inactive node status
- **Cache Hit Rate**: Redis cache performance
- **Database Performance**: Query response times

## Performance Tuning

### Redis Optimization

```bash
# redis.conf optimizations
maxmemory 2gb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
```

### PostgreSQL Optimization

```sql
-- postgresql.conf optimizations
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 16MB
maintenance_work_mem = 64MB
max_connections = 200
```

### Load Balancer Tuning

```typescript
// Connection pooling
const loadBalancerConfig = {
  upstreamNodes: nodes.map(node => ({
    ...node,
    maxConnections: 100 // Limit per-node connections
  })),
  healthCheck: {
    interval: 3000,  // More frequent health checks
    timeout: 1000,   // Faster timeout detection
    retries: 2       // Quick failover
  }
};
```

## Security Considerations

### Network Security
- Use TLS/SSL for all inter-node communication
- Implement Redis AUTH with strong passwords
- Configure PostgreSQL with SSL and certificate authentication
- Restrict network access with firewalls and VPNs

### Data Protection
- Encrypt sensitive data at rest and in transit
- Implement proper access controls and authentication
- Regular security audits and penetration testing
- Monitor for suspicious database/cache access patterns

### High Availability
- Deploy Redis cluster with multiple masters
- Use PostgreSQL streaming replication
- Implement geographic distribution for disaster recovery
- Automated backup and restore procedures

## Troubleshooting

### Common Issues

#### Redis Connection Issues
```bash
# Check Redis cluster status
redis-cli cluster info
redis-cli cluster nodes

# Test connectivity
redis-cli -h localhost -p 6379 ping
```

#### PostgreSQL Connection Issues
```bash
# Check PostgreSQL status
systemctl status postgresql

# Test connection
psql -h localhost -U appshield -d appshield
```

#### Load Balancer Issues
```bash
# Check node health
curl http://localhost:8080/health
curl http://localhost:8080/metrics

# Test upstream connectivity
curl http://localhost:3000/health
```

### Debugging

Enable debug logging:

```bash
export DEBUG=appshield:*
export LOG_LEVEL=debug
```

Monitor logs:

```bash
# Real-time log monitoring
tail -f logs/appshield-distributed.log

# Log analysis
grep "ERROR" logs/appshield-distributed.log
grep "health check failed" logs/appshield-distributed.log
```

## Production Deployment

### Docker Compose

```yaml
version: '3.8'
services:
  redis-1:
    image: redis:7-alpine
    command: redis-server --cluster-enabled yes --port 6379
    ports:
      - "6379:6379"
    
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: appshield
      POSTGRES_USER: appshield
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  load-balancer:
    build: .
    environment:
      NODE_TYPE: load-balancer
      LB_PORT: 8080
    ports:
      - "8080:8080"
    depends_on:
      - redis-1
      - postgres
  
  waf-node-1:
    build: .
    environment:
      NODE_TYPE: waf
      NODE_ID: waf-node-1
      NODE_PORT: 3000
    ports:
      - "3000:3000"
    depends_on:
      - redis-1
      - postgres
      
volumes:
  postgres_data:
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: appshield-load-balancer
spec:
  replicas: 2
  selector:
    matchLabels:
      app: appshield-lb
  template:
    metadata:
      labels:
        app: appshield-lb
    spec:
      containers:
      - name: load-balancer
        image: appshield/distributed-core:latest
        env:
        - name: NODE_TYPE
          value: "load-balancer"
        - name: LB_PORT
          value: "8080"
        ports:
        - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: appshield-lb-service
spec:
  selector:
    app: appshield-lb
  ports:
  - port: 80
    targetPort: 8080
  type: LoadBalancer
```

## Support

For issues, questions, or contributions:

- **Documentation**: [AppShield Docs](https://docs.appshield.dev)
- **GitHub Issues**: [Report Issues](https://github.com/appshield/issues)
- **Community**: [Discord Server](https://discord.gg/appshield)
- **Enterprise Support**: enterprise@appshield.dev

## License

MIT License - see [LICENSE](LICENSE) file for details.