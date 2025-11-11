import { useState } from 'react';
import { Plus, Search, Edit, Trash2, Shield, AlertCircle, CheckCircle } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const mockRules = [
  {
    id: 1,
    name: 'SQL Injection Basic Protection',
    description: 'Blocks common SQL injection patterns including UNION, DROP, and comment attacks',
    pattern: "(?i)(union|drop|select|insert|update|delete|exec|script)",
    enabled: true,
    severity: 'High',
    category: 'SQL Injection',
    lastModified: '2024-01-15',
    triggeredCount: 1247,
  },
  {
    id: 2,
    name: 'XSS Script Tag Detection',
    description: 'Detects and blocks script tag injections and other XSS attempts',
    pattern: "<script[^>]*>.*?</script>|javascript:|on\\w+\\s*=",
    enabled: true,
    severity: 'High',
    category: 'XSS',
    lastModified: '2024-01-14',
    triggeredCount: 892,
  },
  {
    id: 3,
    name: 'Path Traversal Protection',
    description: 'Prevents directory traversal attacks using ../ patterns',
    pattern: "\\.\\.[\\/\\\\]|\\.\\.%2f|\\.\\.%5c",
    enabled: true,
    severity: 'Medium',
    category: 'Path Traversal',
    lastModified: '2024-01-13',
    triggeredCount: 543,
  },
  {
    id: 4,
    name: 'Command Injection Block',
    description: 'Blocks command injection attempts with common shell commands',
    pattern: "(;|\\||&|`|\\$\\(|\\${).*?(cat|ls|ps|id|whoami|pwd)",
    enabled: false,
    severity: 'High',
    category: 'Command Injection',
    lastModified: '2024-01-12',
    triggeredCount: 234,
  },
  {
    id: 5,
    name: 'Brute Force Rate Limiting',
    description: 'Limits login attempts to prevent brute force attacks',
    pattern: "rate_limit:login:5/minute",
    enabled: true,
    severity: 'Medium',
    category: 'Brute Force',
    lastModified: '2024-01-11',
    triggeredCount: 156,
  },
];

export function Rules() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [isAddRuleOpen, setIsAddRuleOpen] = useState(false);
  const [rules, setRules] = useState(mockRules);

  const getSeverityColor = (severity: string) => {
    const colors = {
      'High': 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      'Medium': 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      'Low': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400',
    };
    return colors[severity as keyof typeof colors] || 'bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400';
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      'SQL Injection': 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
      'XSS': 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
      'Path Traversal': 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
      'Command Injection': 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
      'Brute Force': 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 dark:bg-gray-900/30 text-gray-600 dark:text-gray-400';
  };

  const toggleRule = (id: number) => {
    setRules(rules.map(rule => 
      rule.id === id ? { ...rule, enabled: !rule.enabled } : rule
    ));
  };

  const filteredRules = rules.filter(rule => {
    const matchesSearch = searchQuery === '' || 
      rule.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = filterCategory === 'all' || rule.category === filterCategory;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Security Rules
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage and configure Web Application Firewall rules
          </p>
        </div>
        
        <Dialog open={isAddRuleOpen} onOpenChange={setIsAddRuleOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg">
              <Plus className="h-4 w-4 mr-2" />
              Add New Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-white/20 dark:border-gray-800/50 sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Add New Security Rule</DialogTitle>
              <DialogDescription>
                Create a new rule to protect against security threats.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="rule-name">Rule Name</Label>
                <Input id="rule-name" placeholder="Enter rule name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rule-description">Description</Label>
                <Textarea id="rule-description" placeholder="Describe what this rule protects against" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rule-category">Category</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sql">SQL Injection</SelectItem>
                      <SelectItem value="xss">XSS</SelectItem>
                      <SelectItem value="path">Path Traversal</SelectItem>
                      <SelectItem value="command">Command Injection</SelectItem>
                      <SelectItem value="brute">Brute Force</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rule-severity">Severity</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select severity" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rule-pattern">Pattern/Regex</Label>
                <Textarea id="rule-pattern" placeholder="Enter regex pattern or rule logic" />
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsAddRuleOpen(false)}>
                Cancel
              </Button>
              <Button className="bg-gradient-to-r from-blue-500 to-purple-600">
                Create Rule
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Search rules..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
            />
          </div>

          {/* Category Filter */}
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="SQL Injection">SQL Injection</SelectItem>
              <SelectItem value="XSS">XSS</SelectItem>
              <SelectItem value="Path Traversal">Path Traversal</SelectItem>
              <SelectItem value="Command Injection">Command Injection</SelectItem>
              <SelectItem value="Brute Force">Brute Force</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredRules.map((rule) => (
          <Card key={rule.id} className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6 hover:shadow-2xl transition-all duration-300 group">
            {/* Rule Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <div className={`p-2 rounded-lg ${rule.enabled ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-100 dark:bg-gray-800/30'}`}>
                    {rule.enabled ? (
                      <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-gray-500" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {rule.name}
                    </h3>
                    <div className="flex items-center space-x-2 mt-1">
                      <Badge className={getCategoryColor(rule.category)}>
                        {rule.category}
                      </Badge>
                      <Badge className={getSeverityColor(rule.severity)}>
                        {rule.severity}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Switch 
                  checked={rule.enabled}
                  onCheckedChange={() => toggleRule(rule.id)}
                />
              </div>
            </div>

            {/* Rule Content */}
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {rule.description}
              </p>
              
              <div className="bg-gray-100 dark:bg-gray-800/50 rounded-lg p-3">
                <Label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Pattern/Regex
                </Label>
                <code className="block text-xs font-mono text-gray-800 dark:text-gray-200 mt-1 break-all">
                  {rule.pattern}
                </code>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {rule.triggeredCount.toLocaleString()} triggers
                    </span>
                  </div>
                  <span className="text-gray-500">
                    Updated {rule.lastModified}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" size="sm" className="hover:bg-white/20 dark:hover:bg-gray-800/50">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" className="hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredRules.length === 0 && (
        <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-12">
          <div className="text-center">
            <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400 text-lg">No rules found matching your criteria.</p>
          </div>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-xl border-blue-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {rules.length}
            </p>
            <p className="text-sm text-blue-600/80 dark:text-blue-400/80">Total Rules</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-xl border-green-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {rules.filter(r => r.enabled).length}
            </p>
            <p className="text-sm text-green-600/80 dark:text-green-400/80">Active</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-red-500/20 to-pink-500/20 backdrop-blur-xl border-red-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {rules.filter(r => r.severity === 'High').length}
            </p>
            <p className="text-sm text-red-600/80 dark:text-red-400/80">High Priority</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-orange-500/20 to-yellow-500/20 backdrop-blur-xl border-orange-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {rules.reduce((sum, r) => sum + r.triggeredCount, 0).toLocaleString()}
            </p>
            <p className="text-sm text-orange-600/80 dark:text-orange-400/80">Total Triggers</p>
          </div>
        </Card>
      </div>
    </div>
  );
}