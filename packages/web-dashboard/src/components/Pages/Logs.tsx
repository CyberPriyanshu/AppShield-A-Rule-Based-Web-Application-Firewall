import { useState, useEffect } from 'react';
import { Search, Download, RefreshCw, Calendar } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { wafApiService } from '../../services/waf-api-service';

interface LogEntry {
  id: number;
  timestamp: string;
  ip: string;
  attackType: string;
  attackCategory: string;
  ruleTriggered: string;
  status: string;
  payload: string;
  severity: string;
}

export function Logs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Fetch real logs from WAF API
  useEffect(() => {
    const fetchLogs = async () => {
      setIsLoading(true);
      const events = await wafApiService.getEvents(500);
      
      // Convert WAF events to log entries
      const logEntries: LogEntry[] = events.map((event, index) => {
        // Determine severity based on action and rule
        let severity = 'Low';
        if (event.action === 'block') {
          severity = 'High';
        } else if (event.action === 'sanitize') {
          severity = 'Medium';
        } else if (event.action === 'allow' && event.matched_rules === 'false-positive-test') {
          severity = 'Info'; // False Positive Testing
        } else {
          severity = 'Low';
        }

        const payload = `${event.method} ${event.path}`;

        return {
          id: index + 1,
          timestamp: new Date(event.ts).toLocaleString(),
          ip: event.src_ip,
          attackType: determineAttackType(event.matched_rules),
          attackCategory: determineAttackCategory(payload, event.matched_rules),
          ruleTriggered: event.matched_rules,
          status: event.action === 'allow' && event.matched_rules === 'false-positive-test' ? 'allowed' : event.action, // Show as 'allowed' for false positive tests
          payload: payload,
          severity: severity,
        };
      });
      
      setLogs(logEntries);
      setIsLoading(false);
    };

    fetchLogs();
    
    // Refresh every 5 seconds for real-time updates
    const interval = setInterval(fetchLogs, 5000);
    
    return () => clearInterval(interval);
  }, []);

  // Determine attack type from rule name
  const determineAttackType = (ruleName: string): string => {
    const rule = ruleName.toLowerCase();
    if (rule.includes('sql') || rule.includes('sqli')) return 'SQL Injection';
    if (rule.includes('xss')) return 'XSS';
    if (rule.includes('path') || rule.includes('traversal')) return 'Path Traversal';
    if (rule.includes('command')) return 'Command Injection';
    if (rule.includes('ldap')) return 'LDAP Injection';
    if (rule.includes('brute')) return 'Brute Force';
    return 'Other';
  };

  // Determine attack category based on payload patterns
  const determineAttackCategory = (payload: string, ruleName: string): string => {
    const path = payload.toLowerCase();
    const rule = ruleName.toLowerCase();
    
    // Check for bypass testing patterns
    if (path.includes('%252e') || path.includes('%255c')) {
      return 'Bypass Testing';
    }
    if (path.match(/[a-z][A-Z]/) && (rule.includes('sql') || rule.includes('xss'))) {
      // Mixed case in SQL or XSS (e.g., sElEcT, uNiOn, <ScRiPt>)
      return 'Bypass Testing';
    }
    
    // Check for false positive testing patterns
    if (path.includes('hello') || path.includes('javascript') || path.includes('johndoe')) {
      return 'False Positive Testing';
    }
    
    // Standard attack categories based on rule type
    if (rule.includes('sql') || rule.includes('sqli')) return 'SQLi';
    if (rule.includes('xss')) return 'XSS';
    if (rule.includes('path') || rule.includes('traversal')) return 'Path Traversal';
    if (rule.includes('command')) return 'Command Injection';
    if (rule.includes('brute')) return 'Brute Force';
    if (rule.includes('ldap')) return 'LDAP Injection';
    if (rule.includes('xml')) return 'XML Injection';
    if (rule.includes('template') || rule.includes('ssti')) return 'SSTI';
    
    return 'Other';
  };

  const getStatusColor = (status: string) => {
    if (status === 'block') {
      return 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400';
    } else if (status === 'sanitize') {
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400';
    } else if (status === 'allowed') {
      // False Positive Testing - legitimate traffic allowed
      return 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
    } else {
      // log or log only
      return 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400';
    }
  };

  const getAttackTypeColor = (type: string) => {
    const colors = {
      'SQL Injection': 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      'XSS': 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      'Path Traversal': 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      'Brute Force': 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400';
  };

  const getAttackCategoryColor = (category: string) => {
    const colors = {
      'SQLi': 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      'XSS': 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      'Path Traversal': 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      'Command Injection': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400',
      'Brute Force': 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      'Bypass Testing': 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
      'False Positive Testing': 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
      'LDAP Injection': 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
      'XML Injection': 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
      'SSTI': 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400';
  };

  const getSeverityColor = (severity: string) => {
    const colors = {
      'High': 'bg-red-500',
      'Medium': 'bg-orange-500',
      'Low': 'bg-yellow-500',
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-500';
  };

  const filteredLogs = logs.filter((log: LogEntry) => {
    const matchesSearch = searchQuery === '' || 
      log.ip.includes(searchQuery) ||
      log.attackType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ruleTriggered.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = filterType === 'all' || log.attackType === filterType;
    const matchesStatus = filterStatus === 'all' || log.status.toLowerCase() === filterStatus.toLowerCase();
    
    // Date range filtering
    let matchesDateRange = true;
    if (startDate || endDate) {
      const logDate = new Date(log.timestamp);
      if (startDate) {
        const start = new Date(startDate);
        matchesDateRange = matchesDateRange && logDate >= start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include the entire end date
        matchesDateRange = matchesDateRange && logDate <= end;
      }
    }
    
    return matchesSearch && matchesType && matchesStatus && matchesDateRange;
  });

  const handleRefresh = async () => {
    setIsLoading(true);
    const events = await wafApiService.getEvents(500);
    const logEntries: LogEntry[] = events.map((event, index) => {
      // Determine severity based on action and rule
      let severity = 'Low';
      if (event.action === 'block') {
        severity = 'High';
      } else if (event.action === 'sanitize') {
        severity = 'Medium';
      } else {
        severity = 'Low';
      }

      const payload = `${event.method} ${event.path}`;

      return {
        id: index + 1,
        timestamp: new Date(event.ts).toLocaleString(),
        ip: event.src_ip,
        attackType: determineAttackType(event.matched_rules),
        attackCategory: determineAttackCategory(payload, event.matched_rules),
        ruleTriggered: event.matched_rules,
        status: event.action, // Use actual action: 'block', 'sanitize', or 'log'
        payload: payload,
        severity: severity,
      };
    });
    setLogs(logEntries);
    setIsLoading(false);
  };

  // Export logs to CSV
  const handleExportCSV = () => {
    // Prepare CSV content
    const headers = ['Timestamp', 'IP Address', 'Attack Type', 'Attack Category', 'Rule Triggered', 'Status', 'Severity', 'Payload'];
    const csvRows = [
      headers.join(','),
      ...filteredLogs.map(log => [
        log.timestamp,
        log.ip,
        log.attackType,
        log.attackCategory,
        log.ruleTriggered,
        log.status,
        log.severity,
        `"${log.payload.replace(/"/g, '""')}"` // Escape quotes in payload
      ].join(','))
    ];
    
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `security-logs-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle date picker
  const handleDateRangeClick = () => {
    setShowDatePicker(!showDatePicker);
  };

  // Apply date range filter
  const handleApplyDateRange = () => {
    setShowDatePicker(false);
    // Date filtering is already handled in filteredLogs
  };

  // Clear date range
  const handleClearDateRange = () => {
    setStartDate('');
    setEndDate('');
    setShowDatePicker(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Security Logs
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Monitor and analyze security events in real-time
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button 
            variant="outline" 
            className="bg-white/10 dark:bg-black/10 backdrop-blur-sm border-white/20 dark:border-gray-800/50"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button 
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg"
            onClick={handleExportCSV}
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
            />
          </div>

          {/* Attack Type Filter */}
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
              <SelectValue placeholder="Attack Type" />
            </SelectTrigger>
            <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="SQL Injection">SQL Injection</SelectItem>
              <SelectItem value="XSS">XSS</SelectItem>
              <SelectItem value="Path Traversal">Path Traversal</SelectItem>
              <SelectItem value="Brute Force">Brute Force</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="block">Blocked</SelectItem>
              <SelectItem value="sanitize">Sanitized</SelectItem>
              <SelectItem value="log">Log Only</SelectItem>
            </SelectContent>
          </Select>

          {/* Date Range */}
          <div className="relative">
            <Button 
              variant="outline" 
              className="w-full bg-white/10 dark:bg-black/10 backdrop-blur-sm border-white/20 dark:border-gray-800/50"
              onClick={handleDateRangeClick}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Date Range
            </Button>
            
            {/* Date Range Picker Dropdown - Opens ABOVE the button */}
            {showDatePicker && (
              <div className="absolute bottom-full mb-2 right-0 z-50 bg-white dark:bg-gray-900 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 min-w-[300px]">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-gray-50 dark:bg-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      End Date
                    </label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-gray-50 dark:bg-gray-800"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      onClick={handleApplyDateRange}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Apply
                    </Button>
                    <Button 
                      onClick={handleClearDateRange}
                      variant="outline"
                      className="flex-1"
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 overflow-hidden">
        <div className="overflow-x-auto">
          {isLoading && logs.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
                <p className="text-gray-600 dark:text-gray-400">Loading attack logs from WAF...</p>
              </div>
            </div>
          ) : logs.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <p className="text-gray-600 dark:text-gray-400">No attack logs found. WAF is currently protecting your application.</p>
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">Logs will appear here when attacks are detected and blocked.</p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-white/20 dark:border-gray-800/50">
                  <TableHead className="text-gray-700 dark:text-gray-300">Timestamp</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">IP Address</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Attack Type</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Attack Category</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Rule Triggered</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Status</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Severity</TableHead>
                  <TableHead className="text-gray-700 dark:text-gray-300">Payload</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow 
                    key={log.id} 
                    className="border-white/10 dark:border-gray-800/30 hover:bg-white/10 dark:hover:bg-black/10 transition-colors duration-200"
                  >
                    <TableCell className="font-mono text-sm">{log.timestamp}</TableCell>
                    <TableCell className="font-mono">{log.ip}</TableCell>
                    <TableCell>
                      <Badge className={getAttackTypeColor(log.attackType)}>
                        {log.attackType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getAttackCategoryColor(log.attackCategory)}>
                        {log.attackCategory}
                      </Badge>
                    </TableCell>
                  <TableCell className="font-mono text-sm">{log.ruleTriggered}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(log.status)}>
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${getSeverityColor(log.severity)}`} />
                      <span className="text-sm">{log.severity}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-xs max-w-xs truncate block">
                      {log.payload}
                    </code>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </div>
      </Card>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-red-500/20 to-pink-500/20 backdrop-blur-xl border-red-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {filteredLogs.filter(log => log.status === 'block').length}
            </p>
            <p className="text-sm text-red-600/80 dark:text-red-400/80">Blocked</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-xl border-yellow-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {filteredLogs.filter(log => log.status === 'sanitize').length}
            </p>
            <p className="text-sm text-yellow-600/80 dark:text-yellow-400/80">Sanitized</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 backdrop-blur-xl border-blue-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {filteredLogs.filter(log => log.status === 'log' || (log.status !== 'block' && log.status !== 'sanitize')).length}
            </p>
            <p className="text-sm text-blue-600/80 dark:text-blue-400/80">Log Only</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-xl border-purple-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {filteredLogs.length}
            </p>
            <p className="text-sm text-purple-600/80 dark:text-purple-400/80">Total Events</p>
          </div>
        </Card>
      </div>
    </div>
  );
}