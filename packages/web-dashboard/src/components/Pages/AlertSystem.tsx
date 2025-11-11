import { useState, useEffect, useRef } from 'react';
import { Bell, AlertTriangle, Info, CheckCircle, XCircle, Settings, Filter, RefreshCw, TrendingUp, Download, Trash2, Search } from 'lucide-react';
import { wafApiService, WafEvent } from '../../services/waf-api-service';

interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  source: string;
  acknowledged: boolean;
  metadata?: Record<string, any>;
}

interface AlertRule {
  id: string;
  name: string;
  enabled: boolean;
  type: 'threshold' | 'anomaly' | 'pattern';
  condition: string;
  severity: 'critical' | 'warning' | 'info';
  threshold?: number;
  cooldown: number; // minutes
}

export default function AlertSystem() {
  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: '1',
      type: 'critical',
      title: 'High Request Rate Detected',
      message: 'Request rate exceeded 1000 req/s from IP 192.168.1.100',
      timestamp: new Date(Date.now() - 5 * 60000),
      source: 'Rate Limiter',
      acknowledged: false,
      metadata: { ip: '192.168.1.100', rate: 1250 }
    },
    {
      id: '2',
      type: 'warning',
      title: 'SQL Injection Attempt',
      message: 'Potential SQL injection detected in request path',
      timestamp: new Date(Date.now() - 15 * 60000),
      source: 'WAF Engine',
      acknowledged: false,
      metadata: { pattern: 'sqli-basic-001', path: '/api/users?id=1 OR 1=1' }
    },
    {
      id: '3',
      type: 'info',
      title: 'Rule Updated',
      message: 'WAF rule "xss-basic-001" has been updated',
      timestamp: new Date(Date.now() - 30 * 60000),
      source: 'Rule Manager',
      acknowledged: true,
      metadata: { rule: 'xss-basic-001', version: '2.1' }
    },
    {
      id: '4',
      type: 'success',
      title: 'Database Backup Complete',
      message: 'Scheduled database backup completed successfully',
      timestamp: new Date(Date.now() - 60 * 60000),
      source: 'Backup Service',
      acknowledged: true,
      metadata: { size: '45.2 MB', duration: '3.2s' }
    }
  ]);

  const [alertRules, setAlertRules] = useState<AlertRule[]>([
    {
      id: 'r1',
      name: 'High CPU Usage',
      enabled: true,
      type: 'threshold',
      condition: 'cpu > 80%',
      severity: 'warning',
      threshold: 80,
      cooldown: 5
    },
    {
      id: 'r2',
      name: 'Memory Spike',
      enabled: true,
      type: 'anomaly',
      condition: 'memory increase > 50% in 1min',
      severity: 'critical',
      cooldown: 10
    },
    {
      id: 'r3',
      name: 'Failed Login Attempts',
      enabled: true,
      type: 'pattern',
      condition: 'failed_logins > 5 in 5min',
      severity: 'warning',
      threshold: 5,
      cooldown: 15
    },
    {
      id: 'r4',
      name: 'WAF Rule Triggered',
      enabled: true,
      type: 'pattern',
      condition: 'waf_blocks > 10 in 1min',
      severity: 'info',
      threshold: 10,
      cooldown: 5
    }
  ]);

  const [selectedFilter, setSelectedFilter] = useState<'all' | Alert['type']>('all');
  const [showSettings, setShowSettings] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [searchTerm, setSearchTerm] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  // Statistics - Real-time counts from ALL alerts (not filtered by acknowledged)
  const criticalCount = alerts.filter(a => a.type === 'critical').length;
  const warningCount = alerts.filter(a => a.type === 'warning').length;
  const infoCount = alerts.filter(a => a.type === 'info').length;

  // Fetch real-time alerts from WAF events
  useEffect(() => {
    const fetchAlerts = async () => {
      setIsRefreshing(true);
      try {
        // Fetch ALL events to show complete picture (increased to 500)
        const events = await wafApiService.getEvents(500);
        
        // Get acknowledged IDs from localStorage to preserve state
        const acknowledgedIds = JSON.parse(localStorage.getItem('waf-acknowledged-alerts') || '[]');
        
        // Convert WAF events to alerts
        const newAlerts: Alert[] = events.map((event: WafEvent, index: number) => {
          // Determine severity based on action and matched rules
          const ruleName = event.matched_rules.toLowerCase();
          let alertType: Alert['type'] = 'info';
          
          // Determine severity based on action type
          if (event.action === 'block') {
            // Blocked actions are critical/high severity
            if (ruleName.includes('sql') || ruleName.includes('xss') || ruleName.includes('rce') || ruleName.includes('command')) {
              alertType = 'critical';
            } else if (ruleName.includes('lfi') || ruleName.includes('traversal') || ruleName.includes('path') || ruleName.includes('brute')) {
              alertType = 'critical';
            } else {
              alertType = 'critical';
            }
          } else if (event.action === 'sanitize') {
            // Sanitized actions are medium/warning severity
            alertType = 'warning';
          } else {
            // Log only actions are low/info severity
            alertType = 'info';
          }
          
          const alertId = `waf-${event.id || index}`;
          
          return {
            id: alertId,
            type: alertType,
            title: `${event.action === 'block' ? 'Blocked' : event.action === 'sanitize' ? 'Sanitized' : 'Detected'} ${event.matched_rules.split(',')[0] || 'Attack'}`,
            message: `${event.action} request from ${event.src_ip} to ${event.path}`,
            timestamp: new Date(event.ts),
            source: 'WAF Engine',
            acknowledged: acknowledgedIds.includes(alertId), // Preserve acknowledged state
            metadata: {
              ip: event.src_ip,
              path: event.path,
              rule: event.matched_rules,
              method: event.method,
              action: event.action
            }
          };
        });

        // Check for new critical alerts to play sound
        setAlerts(prevAlerts => {
          const newCriticalAlerts = newAlerts.filter(a => 
            a.type === 'critical' && 
            !prevAlerts.some(existing => existing.id === a.id)
          );

          if (newCriticalAlerts.length > 0 && audioRef.current) {
            audioRef.current.play().catch(e => console.log('Audio play failed:', e));
          }

          return newAlerts;
        });

        console.log('🔔 Alerts Page: Loaded', newAlerts.length, 'alerts from WAF events');
      } catch (error) {
        console.error('❌ Alerts Page: Failed to load alerts', error);
      } finally {
        setIsRefreshing(false);
      }
    };

    fetchAlerts();

    // Poll for new alerts every 5 seconds for true real-time updates
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []); // Empty dependency array to prevent infinite loop

  // Update current time every second like a live clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getAlertIcon = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
  };

  const getAlertBorderColor = (type: Alert['type']) => {
    switch (type) {
      case 'critical':
        return 'border-l-4 border-red-500';
      case 'warning':
        return 'border-l-4 border-yellow-500';
      case 'info':
        return 'border-l-4 border-blue-500';
      case 'success':
        return 'border-l-4 border-green-500';
    }
  };

  const acknowledgeAlert = (id: string) => {
    console.log('🔔 Acknowledging alert:', id);
    
    // Update alerts state immediately
    setAlerts(prevAlerts => 
      prevAlerts.map(alert => 
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
    
    // Persist acknowledgment to localStorage
    const acknowledgedIds = JSON.parse(localStorage.getItem('waf-acknowledged-alerts') || '[]');
    if (!acknowledgedIds.includes(id)) {
      acknowledgedIds.push(id);
      localStorage.setItem('waf-acknowledged-alerts', JSON.stringify(acknowledgedIds));
    }
    console.log('✅ Alert acknowledged successfully:', id);
  };

  const acknowledgeAll = () => {
    console.log('🔔 Acknowledging all alerts...');
    
    // Update all alerts to acknowledged
    setAlerts(prevAlerts => 
      prevAlerts.map(alert => ({ ...alert, acknowledged: true }))
    );
    
    // Persist all acknowledgments to localStorage
    const allAlertIds = alerts.map(a => a.id);
    localStorage.setItem('waf-acknowledged-alerts', JSON.stringify(allAlertIds));
    console.log('✅ All', alerts.length, 'alerts acknowledged successfully');
  };

  const exportAsJSON = () => {
    const dataStr = JSON.stringify(alerts, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waf-alerts-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    console.log('📥 Alerts exported as JSON');
  };

  const exportAsCSV = () => {
    const headers = ['ID', 'Type', 'Title', 'Message', 'Source', 'Timestamp', 'Acknowledged', 'Metadata'];
    const rows = alerts.map(alert => [
      alert.id,
      alert.type,
      alert.title,
      alert.message,
      alert.source,
      alert.timestamp.toISOString(),
      alert.acknowledged ? 'Yes' : 'No',
      JSON.stringify(alert.metadata || {})
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const dataBlob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waf-alerts-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    console.log('📥 Alerts exported as CSV');
  };

  const exportAsPDF = () => {
    // Generate HTML content for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>WAF Alerts Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #2563eb; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #2563eb; color: white; }
            .critical { background-color: #fee; }
            .warning { background-color: #ffc; }
            .info { background-color: #eff; }
            .success { background-color: #efe; }
          </style>
        </head>
        <body>
          <h1>AppShield WAF Alerts Report</h1>
          <p>Generated: ${new Date().toLocaleString()}</p>
          <p>Total Alerts: ${alerts.length}</p>
          <p>Unacknowledged: ${alerts.filter(a => !a.acknowledged).length}</p>
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>Message</th>
                <th>Source</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${alerts.map(alert => `
                <tr class="${alert.type}">
                  <td>${alert.type.toUpperCase()}</td>
                  <td>${alert.title}</td>
                  <td>${alert.message}</td>
                  <td>${alert.source}</td>
                  <td>${alert.timestamp.toLocaleString()}</td>
                  <td>${alert.acknowledged ? 'Acknowledged' : 'Pending'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    
    const dataBlob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waf-alerts-report-${new Date().toISOString().split('T')[0]}.html`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    console.log('📥 Alerts exported as HTML (can be printed to PDF)');
  };

  const exportAsText = () => {
    const textContent = [
      '='.repeat(80),
      'AppShield WAF Alerts Report',
      '='.repeat(80),
      `Generated: ${new Date().toLocaleString()}`,
      `Total Alerts: ${alerts.length}`,
      `Unacknowledged: ${alerts.filter(a => !a.acknowledged).length}`,
      '',
      ...alerts.map(alert => [
        '-'.repeat(80),
        `[${alert.type.toUpperCase()}] ${alert.title}`,
        `Message: ${alert.message}`,
        `Source: ${alert.source}`,
        `Time: ${alert.timestamp.toLocaleString()}`,
        `Status: ${alert.acknowledged ? 'Acknowledged' : 'Pending'}`,
        alert.metadata ? `Metadata: ${JSON.stringify(alert.metadata, null, 2)}` : '',
        ''
      ].join('\n'))
    ].join('\n');
    
    const dataBlob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waf-alerts-${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
    console.log('📥 Alerts exported as TXT');
  };

  const clearAcknowledged = () => {
    const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged);
    setAlerts(unacknowledgedAlerts);
    
    // Also remove from localStorage
    const remainingIds = unacknowledgedAlerts.map(a => a.id);
    localStorage.setItem('waf-acknowledged-alerts', JSON.stringify(remainingIds));
    console.log('🗑️ Cleared', alerts.length - unacknowledgedAlerts.length, 'acknowledged alerts');
  };

  const toggleRule = (id: string) => {
    const updatedRules = alertRules.map(rule => 
      rule.id === id ? { ...rule, enabled: !rule.enabled } : rule
    );
    setAlertRules(updatedRules);
    
    // Persist to localStorage
    localStorage.setItem('waf-alert-rules', JSON.stringify(updatedRules));
    console.log('✅ Alert Rule toggled:', id);
  };

  // Load alert rules from localStorage on mount
  useEffect(() => {
    const savedRules = localStorage.getItem('waf-alert-rules');
    if (savedRules) {
      try {
        const parsed = JSON.parse(savedRules);
        setAlertRules(parsed);
        console.log('📋 Loaded saved alert rules from localStorage');
      } catch (e) {
        console.error('Failed to parse saved alert rules:', e);
      }
    }
  }, []);

  // Close export menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };

    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showExportMenu]);

  const filteredAlerts = alerts
    .filter(alert => selectedFilter === 'all' || alert.type === selectedFilter)
    .filter(alert => {
      if (!searchTerm) return true;
      const searchLower = searchTerm.toLowerCase();
      return (
        alert.title.toLowerCase().includes(searchLower) ||
        alert.message.toLowerCase().includes(searchLower) ||
        alert.source.toLowerCase().includes(searchLower) ||
        JSON.stringify(alert.metadata || {}).toLowerCase().includes(searchLower)
      );
    });

  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;

  return (
    <div className="space-y-6">
      {/* Hidden audio element for critical alert sound */}
      <audio ref={audioRef} src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiDYIF2m98OScTQwPUKjk77RiHAU3ktjyx3orBSR3x/DdkEAKFF7z9eun" />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Alert System
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2">
            Monitor and manage system alerts
            <span className="text-xs px-2 py-1 bg-green-500/20 text-green-600 dark:text-green-400 rounded-full flex items-center gap-1">
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              Live • Updated {currentTime.toLocaleTimeString()}
            </span>
          </p>
        </div>
        <div className="flex gap-3">
          {/* Export Dropdown Menu */}
          <div className="relative" ref={exportMenuRef}>
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-600 dark:text-green-400 rounded-lg transition-all duration-200 flex items-center gap-2"
              title="Export alerts"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
            
            {showExportMenu && (
              <div className="absolute top-full right-0 mt-2 w-52 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden">
                <button
                  onClick={exportAsJSON}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <div>
                    <div className="font-medium">JSON Format</div>
                    <div className="text-xs text-gray-500">Structured data</div>
                  </div>
                </button>
                
                <button
                  onClick={exportAsCSV}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <div>
                    <div className="font-medium">CSV Format</div>
                    <div className="text-xs text-gray-500">Excel compatible</div>
                  </div>
                </button>
                
                <button
                  onClick={exportAsPDF}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <div>
                    <div className="font-medium">PDF/HTML Report</div>
                    <div className="text-xs text-gray-500">Printable format</div>
                  </div>
                </button>
                
                <button
                  onClick={exportAsText}
                  className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  <div>
                    <div className="font-medium">Text Format</div>
                    <div className="text-xs text-gray-500">Plain text file</div>
                  </div>
                </button>
              </div>
            )}
          </div>
          
          {alerts.filter(a => a.acknowledged).length > 0 && (
            <button
              onClick={clearAcknowledged}
              className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-600 dark:text-red-400 rounded-lg transition-all duration-200 flex items-center gap-2"
              title="Clear acknowledged alerts"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </button>
          )}
          
          {unacknowledgedCount > 0 && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                acknowledgeAll();
              }}
              className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-600 dark:text-blue-400 rounded-lg transition-all duration-200 flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
              title={`Acknowledge all ${unacknowledgedCount} unacknowledged alerts`}
            >
              <CheckCircle className="h-4 w-4" />
              Acknowledge All ({unacknowledgedCount})
            </button>
          )}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 ${
              showSettings 
                ? 'bg-purple-500/20 text-purple-600 dark:text-purple-400'
                : 'bg-white/10 hover:bg-white/20 text-gray-700 dark:text-gray-300'
            }`}
          >
            <Settings className="h-4 w-4" />
            Alert Rules
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-red-500/20 to-red-600/20 backdrop-blur-xl rounded-2xl p-6 border border-red-500/30">
          <div className="flex items-center justify-between mb-2">
            <XCircle className="h-8 w-8 text-red-500" />
            <span className={`text-2xl font-bold text-red-600 dark:text-red-400 ${criticalCount > 0 ? 'animate-pulse' : ''}`}>
              {criticalCount}
            </span>
          </div>
          <h3 className="text-sm font-medium text-red-700 dark:text-red-300">High</h3>
          <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-1">Requires immediate attention</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 backdrop-blur-xl rounded-2xl p-6 border border-yellow-500/30">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle className="h-8 w-8 text-yellow-500" />
            <span className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {warningCount}
            </span>
          </div>
          <h3 className="text-sm font-medium text-yellow-700 dark:text-yellow-300">Medium</h3>
          <p className="text-xs text-yellow-600/80 dark:text-yellow-400/80 mt-1">Potential security issues</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/20 backdrop-blur-xl rounded-2xl p-6 border border-blue-500/30">
          <div className="flex items-center justify-between mb-2">
            <Info className="h-8 w-8 text-blue-500" />
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {infoCount}
            </span>
          </div>
          <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300">Low</h3>
          <p className="text-xs text-blue-600/80 dark:text-blue-400/80 mt-1">Informational alerts</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 backdrop-blur-xl rounded-2xl p-6 border border-purple-500/30">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="h-8 w-8 text-purple-500" />
            <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {alerts.length}
            </span>
          </div>
          <h3 className="text-sm font-medium text-purple-700 dark:text-purple-300">Total Alerts</h3>
          <p className="text-xs text-purple-600/80 dark:text-purple-400/80 mt-1">Last 50 events</p>
        </div>
      </div>

      {/* Alert Rules Panel */}
      {showSettings && (
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-800/50">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Alert Rules Configuration
          </h2>
          
          <div className="space-y-3">
            {alertRules.map(rule => (
              <div
                key={rule.id}
                className="bg-white/5 dark:bg-black/5 backdrop-blur-sm rounded-xl p-4 flex items-center justify-between"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleRule(rule.id)}
                      className={`w-12 h-6 rounded-full transition-all duration-200 ${
                        rule.enabled 
                          ? 'bg-green-500' 
                          : 'bg-gray-400 dark:bg-gray-600'
                      }`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full shadow-md transition-all duration-200 ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-0.5'
                      }`} />
                    </button>
                    <div>
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {rule.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {rule.condition}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm">
                  <span className={`px-3 py-1 rounded-full ${
                    rule.severity === 'critical' 
                      ? 'bg-red-500/20 text-red-600 dark:text-red-400'
                      : rule.severity === 'warning'
                      ? 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400'
                      : 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                  }`}>
                    {rule.severity}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    Cooldown: {rule.cooldown}m
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs and Search */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-600 dark:text-gray-400" />
          <div className="flex gap-2">
            {(['all', 'critical', 'warning', 'info', 'success'] as const).map(filter => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-2 rounded-lg transition-all duration-200 capitalize ${
                  selectedFilter === filter
                    ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400'
                    : 'bg-white/10 hover:bg-white/20 text-gray-700 dark:text-gray-300'
                }`}
              >
                {filter}
                {filter === 'all' && ` (${alerts.length})`}
                {filter !== 'all' && ` (${alerts.filter(a => a.type === filter).length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Search Box */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search alerts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 bg-white/10 dark:bg-black/10 border border-white/20 dark:border-gray-800/50 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 w-64"
          />
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-12 border border-white/20 dark:border-gray-800/50 text-center">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No alerts to display</p>
          </div>
        ) : (
          filteredAlerts.map(alert => (
            <div
              key={alert.id}
              className={`bg-white/10 dark:bg-black/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-gray-800/50 ${
                getAlertBorderColor(alert.type)
              } ${alert.acknowledged ? 'opacity-60' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  <div className="mt-1">
                    {getAlertIcon(alert.type)}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {alert.title}
                      </h3>
                      {alert.acknowledged && (
                        <span className="px-2 py-1 text-xs bg-green-500/20 text-green-600 dark:text-green-400 rounded-full">
                          Acknowledged
                        </span>
                      )}
                    </div>
                    
                    <p className="text-gray-700 dark:text-gray-300 mb-3">
                      {alert.message}
                    </p>
                    
                    <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400">
                      <span className="flex items-center gap-2">
                        <span className="font-medium">Source:</span>
                        {alert.source}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-medium">Time:</span>
                        {alert.timestamp.toLocaleString()}
                      </span>
                    </div>
                    
                    {alert.metadata && Object.keys(alert.metadata).length > 0 && (
                      <div className="mt-3 p-3 bg-white/5 dark:bg-black/5 rounded-lg">
                        <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                          Details:
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(alert.metadata).map(([key, value]) => (
                            <div key={key} className="text-sm">
                              <span className="text-gray-600 dark:text-gray-400">{key}:</span>{' '}
                              <span className="text-gray-900 dark:text-white font-mono">
                                {String(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                {!alert.acknowledged && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      acknowledgeAlert(alert.id);
                    }}
                    className="ml-4 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-600 dark:text-blue-400 rounded-lg transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-2"
                    title="Mark this alert as acknowledged"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Acknowledge
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
