import { useState } from 'react';
import { Search, Filter, Download, RefreshCw, Calendar } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const mockLogs = [
  {
    id: 1,
    timestamp: '2024-01-15 14:32:15',
    ip: '192.168.1.100',
    attackType: 'SQL Injection',
    ruleTriggered: 'SQLi_Basic_001',
    status: 'Blocked',
    payload: "'; DROP TABLE users; --",
    severity: 'High',
  },
  {
    id: 2,
    timestamp: '2024-01-15 14:28:43',
    ip: '10.0.0.45',
    attackType: 'XSS',
    ruleTriggered: 'XSS_Script_002',
    status: 'Blocked',
    payload: '<script>alert("xss")</script>',
    severity: 'Medium',
  },
  {
    id: 3,
    timestamp: '2024-01-15 14:25:12',
    ip: '172.16.0.23',
    attackType: 'Path Traversal',
    ruleTriggered: 'PathTraversal_003',
    status: 'Blocked',
    payload: '../../../etc/passwd',
    severity: 'High',
  },
  {
    id: 4,
    timestamp: '2024-01-15 14:20:55',
    ip: '203.0.113.15',
    attackType: 'Brute Force',
    ruleTriggered: 'BruteForce_004',
    status: 'Allowed',
    payload: 'admin:password123',
    severity: 'Low',
  },
  {
    id: 5,
    timestamp: '2024-01-15 14:15:33',
    ip: '198.51.100.42',
    attackType: 'SQL Injection',
    ruleTriggered: 'SQLi_Union_005',
    status: 'Blocked',
    payload: "' UNION SELECT * FROM admin --",
    severity: 'High',
  },
];

export function Logs() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const getStatusColor = (status: string) => {
    return status === 'Blocked' 
      ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'
      : 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400';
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

  const getSeverityColor = (severity: string) => {
    const colors = {
      'High': 'bg-red-500',
      'Medium': 'bg-orange-500',
      'Low': 'bg-yellow-500',
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-500';
  };

  const filteredLogs = mockLogs.filter(log => {
    const matchesSearch = searchQuery === '' || 
      log.ip.includes(searchQuery) ||
      log.attackType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.ruleTriggered.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = filterType === 'all' || log.attackType === filterType;
    const matchesStatus = filterStatus === 'all' || log.status.toLowerCase() === filterStatus.toLowerCase();
    
    return matchesSearch && matchesType && matchesStatus;
  });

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
          <Button variant="outline" className="bg-white/10 dark:bg-black/10 backdrop-blur-sm border-white/20 dark:border-gray-800/50">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg">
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
              <SelectItem value="blocked">Blocked</SelectItem>
              <SelectItem value="allowed">Allowed</SelectItem>
            </SelectContent>
          </Select>

          {/* Date Range */}
          <Button variant="outline" className="bg-white/10 dark:bg-black/10 backdrop-blur-sm border-white/20 dark:border-gray-800/50">
            <Calendar className="h-4 w-4 mr-2" />
            Date Range
          </Button>
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/20 dark:border-gray-800/50">
                <TableHead className="text-gray-700 dark:text-gray-300">Timestamp</TableHead>
                <TableHead className="text-gray-700 dark:text-gray-300">IP Address</TableHead>
                <TableHead className="text-gray-700 dark:text-gray-300">Attack Type</TableHead>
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
        </div>
        
        {filteredLogs.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">No logs found matching your criteria.</p>
          </div>
        )}
      </Card>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-r from-red-500/20 to-pink-500/20 backdrop-blur-xl border-red-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {filteredLogs.filter(log => log.status === 'Blocked').length}
            </p>
            <p className="text-sm text-red-600/80 dark:text-red-400/80">Blocked</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-xl border-green-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {filteredLogs.filter(log => log.status === 'Allowed').length}
            </p>
            <p className="text-sm text-green-600/80 dark:text-green-400/80">Allowed</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-xl border-blue-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {filteredLogs.length}
            </p>
            <p className="text-sm text-blue-600/80 dark:text-blue-400/80">Total Events</p>
          </div>
        </Card>
      </div>
    </div>
  );
}