import { useState, useEffect } from 'react';
import { Activity, Server, Database, Cpu, HardDrive, Wifi, CheckCircle, AlertCircle, XCircle, Shield } from 'lucide-react';
import { wafApiService } from '../../services/waf-api-service';

interface SystemStatus {
  service: string;
  status: 'healthy' | 'degraded' | 'down';
  uptime: number;
  lastCheck: string;
  responseTime: number;
}

interface ResourceMetrics {
  cpu: number;
  memory: number;
  disk: number;
  network: number;
}

interface SystemEvent {
  time: string;
  event: string;
  type: 'success' | 'warning' | 'info' | 'attack';
  attackType?: string;
}

export default function Status() {
  const [systemStatus, setSystemStatus] = useState<SystemStatus[]>([
    {
      service: 'WAF Proxy',
      status: 'healthy',
      uptime: 99.99,
      lastCheck: new Date().toISOString(),
      responseTime: 12
    },
    {
      service: 'Database',
      status: 'healthy',
      uptime: 99.95,
      lastCheck: new Date().toISOString(),
      responseTime: 8
    },
    {
      service: 'Rule Engine',
      status: 'healthy',
      uptime: 99.98,
      lastCheck: new Date().toISOString(),
      responseTime: 5
    },
    {
      service: 'Dashboard API',
      status: 'healthy',
      uptime: 99.97,
      lastCheck: new Date().toISOString(),
      responseTime: 15
    }
  ]);

  const [resources, setResources] = useState<ResourceMetrics>({
    cpu: 45,
    memory: 62,
    disk: 38,
    network: 25
  });

  const [recentEvents, setRecentEvents] = useState<SystemEvent[]>([
    { time: '2 mins ago', event: 'WAF Proxy - Health check passed', type: 'success' },
    { time: '5 mins ago', event: 'Database - Backup completed', type: 'success' },
    { time: '12 mins ago', event: 'Rule Engine - Configuration updated', type: 'info' },
    { time: '25 mins ago', event: 'Dashboard API - Rate limit reached', type: 'warning' },
    { time: '1 hour ago', event: 'System - All services started', type: 'success' }
  ]);

  const [lastAttackTime, setLastAttackTime] = useState<Date | null>(null);

  useEffect(() => {
    // Fetch real-time system health from WAF API
    const fetchHealth = async () => {
      try {
        const health = await wafApiService.getHealth();
        
        if (health) {
          setSystemStatus([
            {
              service: 'WAF Proxy',
              status: health.status === 'healthy' ? 'healthy' : 'degraded',
              uptime: 99.99,
              lastCheck: new Date().toISOString(),
              responseTime: 12
            },
            {
              service: 'Database',
              status: 'healthy',
              uptime: 99.95,
              lastCheck: new Date().toISOString(),
              responseTime: 8
            },
            {
              service: 'Rule Engine',
              status: 'healthy',
              uptime: 99.98,
              lastCheck: new Date().toISOString(),
              responseTime: 5
            },
            {
              service: 'Dashboard API',
              status: 'healthy',
              uptime: 99.97,
              lastCheck: new Date().toISOString(),
              responseTime: 15
            }
          ]);

          console.log('🏥 Status Page: Health check updated', health);
        }
      } catch (error) {
        console.error('❌ Status Page: Health check failed', error);
        setSystemStatus(prev => prev.map(s => ({ ...s, status: 'down' as const })));
      }
    };

    fetchHealth();

    // Poll for updates every 5 seconds
    const healthInterval = setInterval(fetchHealth, 5000);

    // Monitor WAF events for real-time attack detection
    const monitorAttacks = async () => {
      try {
        const events = await wafApiService.getEvents(5); // Get last 5 events
        
        if (events && events.length > 0) {
          const recentAttacks = events.filter(e => e.action === 'block');
          
          if (recentAttacks.length > 0) {
            const latestAttack = recentAttacks[0];
            const attackTime = new Date(latestAttack.ts);
            const now = new Date();
            const timeDiff = now.getTime() - attackTime.getTime();
            
            // If attack happened in last 10 seconds, show as degraded
            if (timeDiff < 10000) {
              setLastAttackTime(attackTime);
              
              // Update WAF Proxy status to degraded temporarily
              setSystemStatus(prev => prev.map(s => 
                s.service === 'WAF Proxy' 
                  ? { ...s, status: 'degraded' as const, lastCheck: new Date().toISOString() }
                  : s
              ));
              
              // Add attack event to recent events
              const attackType = latestAttack.matched_rules.includes('sql') ? 'SQL Injection' :
                                latestAttack.matched_rules.includes('xss') ? 'XSS' :
                                latestAttack.matched_rules.includes('traversal') ? 'Path Traversal' :
                                'Unknown Attack';
              
              const newEvent: SystemEvent = {
                time: 'Just now',
                event: `WAF Proxy - Blocked ${attackType} from ${latestAttack.src_ip}`,
                type: 'attack',
                attackType
              };
              
              setRecentEvents(prev => {
                // Check if this event already exists
                const eventExists = prev.some(e => 
                  e.event.includes(latestAttack.src_ip) && e.type === 'attack'
                );
                
                if (!eventExists) {
                  return [newEvent, ...prev].slice(0, 10); // Keep last 10 events
                }
                return prev;
              });
            } else if (timeDiff > 15000) {
              // After 15 seconds, restore to healthy
              setSystemStatus(prev => prev.map(s => 
                s.service === 'WAF Proxy' && s.status === 'degraded'
                  ? { ...s, status: 'healthy' as const, lastCheck: new Date().toISOString() }
                  : s
              ));
            }
          }
        }
      } catch (error) {
        console.error('❌ Status Page: Failed to monitor attacks', error);
      }
    };

    monitorAttacks();
    const attackInterval = setInterval(monitorAttacks, 2000); // Check every 2 seconds for real-time feel

    // Simulate real-time resource updates
    const resourceInterval = setInterval(() => {
      setResources({
        cpu: Math.random() * 100,
        memory: 60 + Math.random() * 20,
        disk: 35 + Math.random() * 10,
        network: 20 + Math.random() * 30
      });
    }, 3000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(attackInterval);
      clearInterval(resourceInterval);
    };
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-6 h-6 text-green-400" />;
      case 'degraded':
        return <AlertCircle className="w-6 h-6 text-yellow-400" />;
      case 'down':
        return <XCircle className="w-6 h-6 text-red-400" />;
      default:
        return <Activity className="w-6 h-6 text-gray-600 dark:text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'degraded':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'down':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getResourceColor = (value: number) => {
    if (value < 50) return 'bg-green-500';
    if (value < 80) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  // Calculate overall system status
  const hasAnyDegraded = systemStatus.some(s => s.status === 'degraded');
  const hasAnyDown = systemStatus.some(s => s.status === 'down');
  const overallStatus = hasAnyDown ? 'down' : hasAnyDegraded ? 'degraded' : 'healthy';

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">System Status</h1>
          <p className="text-gray-600 dark:text-gray-400">Real-time monitoring and health checks</p>
        </div>
        <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg border ${
          overallStatus === 'healthy' ? 'bg-green-500/20 border-green-500/30' :
          overallStatus === 'degraded' ? 'bg-yellow-500/20 border-yellow-500/30' :
          'bg-red-500/20 border-red-500/30'
        }`}>
          <div className={`w-2 h-2 rounded-full animate-pulse ${
            overallStatus === 'healthy' ? 'bg-green-400' :
            overallStatus === 'degraded' ? 'bg-yellow-400' :
            'bg-red-400'
          }`}></div>
          <span className={`font-medium ${
            overallStatus === 'healthy' ? 'text-green-400' :
            overallStatus === 'degraded' ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {overallStatus === 'healthy' ? 'All Systems Operational' :
             overallStatus === 'degraded' ? 'Detecting Security Threats' :
             'System Issues Detected'}
          </span>
        </div>
      </div>

      {/* Service Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {systemStatus.map((service) => (
          <div
            key={service.service}
            className="bg-white/60 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 shadow-lg rounded-xl p-6 hover:bg-white/10 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              {getStatusIcon(service.status)}
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(service.status)}`}>
                {service.status.toUpperCase()}
              </span>
            </div>
            <h3 className="text-gray-900 dark:text-white font-semibold text-lg mb-2">{service.service}</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Uptime:</span>
                <span className="text-green-400 font-medium">{service.uptime}%</span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-400">
                <span>Response:</span>
                <span className="text-blue-400 font-medium">{service.responseTime}ms</span>
              </div>
              <div className="text-gray-500 text-xs mt-2">
                Last checked: {new Date(service.lastCheck).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Resource Monitoring */}
      <div className="bg-white/60 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 shadow-lg rounded-xl p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
          <Server className="w-6 h-6 mr-2" />
          Resource Usage
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* CPU */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Cpu className="w-5 h-5 text-blue-400" />
                <span className="text-gray-900 dark:text-white font-medium">CPU</span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{resources.cpu.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full ${getResourceColor(resources.cpu)} transition-all duration-500`}
                style={{ width: `${resources.cpu}%` }}
              ></div>
            </div>
          </div>

          {/* Memory */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Database className="w-5 h-5 text-purple-400" />
                <span className="text-gray-900 dark:text-white font-medium">Memory</span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{resources.memory.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full ${getResourceColor(resources.memory)} transition-all duration-500`}
                style={{ width: `${resources.memory}%` }}
              ></div>
            </div>
          </div>

          {/* Disk */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <HardDrive className="w-5 h-5 text-green-400" />
                <span className="text-gray-900 dark:text-white font-medium">Disk</span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{resources.disk.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full ${getResourceColor(resources.disk)} transition-all duration-500`}
                style={{ width: `${resources.disk}%` }}
              ></div>
            </div>
          </div>

          {/* Network */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Wifi className="w-5 h-5 text-yellow-400" />
                <span className="text-gray-900 dark:text-white font-medium">Network</span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">{resources.network.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className={`h-full ${getResourceColor(resources.network)} transition-all duration-500`}
                style={{ width: `${resources.network}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Events */}
      <div className="bg-white/60 dark:bg-white/5 backdrop-blur-xl border border-gray-200 dark:border-white/10 shadow-lg rounded-xl p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
          <Activity className="w-6 h-6 mr-2" />
          Recent Events
          {lastAttackTime && (
            <span className="ml-3 px-2 py-1 text-xs bg-red-500/20 text-red-400 rounded-full animate-pulse">
              Live Attack Detection
            </span>
          )}
        </h2>
        <div className="space-y-3">
          {recentEvents.map((event, idx) => (
            <div
              key={idx}
              className={`flex items-center justify-between p-4 rounded-lg transition-all ${
                event.type === 'attack' 
                  ? 'bg-red-500/10 border border-red-500/30 hover:bg-red-500/20' 
                  : 'bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10'
              }`}
            >
              <div className="flex items-center space-x-3">
                {event.type === 'success' && <CheckCircle className="w-5 h-5 text-green-400" />}
                {event.type === 'warning' && <AlertCircle className="w-5 h-5 text-yellow-400" />}
                {event.type === 'info' && <Activity className="w-5 h-5 text-blue-400" />}
                {event.type === 'attack' && (
                  <Shield className="w-5 h-5 text-red-400 animate-pulse" />
                )}
                <div className="flex flex-col">
                  <span className={`${event.type === 'attack' ? 'text-red-400 font-semibold' : 'text-gray-900 dark:text-white'}`}>
                    {event.event}
                  </span>
                  {event.type === 'attack' && event.attackType && (
                    <span className="text-xs text-red-400/70 mt-1">
                      Attack Type: {event.attackType}
                    </span>
                  )}
                </div>
              </div>
              <span className={`text-sm ${event.type === 'attack' ? 'text-red-400' : 'text-gray-600 dark:text-gray-400'}`}>
                {event.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


