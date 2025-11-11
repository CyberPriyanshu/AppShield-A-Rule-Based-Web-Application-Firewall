import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Shield, AlertCircle, CheckCircle, X } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { wafApiService, WafRule } from '../../services/waf-api-service';

export function Rules() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [rules, setRules] = useState<WafRule[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRule, setEditingRule] = useState<WafRule | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingRuleId, setDeletingRuleId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    description: '',
    target: 'request',
    pattern: '',
    action: 'block',
    priority: 5
  });

  // Fetch real-time rules from WAF API
  useEffect(() => {
    const fetchRules = async () => {
      try {
        const wafRules = await wafApiService.getRules();
        console.log('📋 Rules Page: Loaded', wafRules.length, 'rules from WAF API');
        
        // Show ALL rules (not just 5)
        setRules(wafRules);
        console.log('📋 Showing all', wafRules.length, 'security rules');
        
        // Log important rules (5 main categories)
        const categories = ['sql', 'xss', 'traversal', 'command', 'brute'];
        const importantRules = categories.map(cat => 
          wafRules.find(r => r.id.toLowerCase().includes(cat))
        ).filter(Boolean);
        console.log('⭐ Important rules:', importantRules.map(r => r?.id).join(', '));
      } catch (error) {
        console.error('❌ Rules Page: Failed to load rules', error);
      }
    };

    fetchRules();

    // Poll for updates every 10 seconds
    const interval = setInterval(fetchRules, 10000);
    return () => clearInterval(interval);
  }, []);

  const toggleRule = async (id: string) => {
    // Find the rule to toggle
    const rule = rules.find(r => r.id === id);
    if (!rule) return;
    
    const newEnabledState = !rule.enabled;
    
    try {
      // FIXED: Save toggle state to backend
      const updatedRule = await wafApiService.updateRule(id, {
        enabled: newEnabledState
      });
      
      if (updatedRule) {
        setRules(rules.map(r => 
          r.id === id ? updatedRule : r
        ));
        
        console.log('✅ Rule toggle saved to backend:', id, 'enabled:', newEnabledState);
      }
    } catch (error) {
      console.error('❌ Failed to toggle rule:', error);
    }
  };

  const handleAddRule = () => {
    setFormData({
      description: '',
      target: 'request',
      pattern: '',
      action: 'block',
      priority: 5
    });
    setShowAddModal(true);
  };

  const handleEditRule = (rule: WafRule) => {
    setEditingRule(rule);
    setFormData({
      description: rule.description,
      target: rule.target,
      pattern: rule.pattern,
      action: rule.action,
      priority: rule.priority
    });
    setShowEditModal(true);
  };

  const handleDeleteClick = (ruleId: string) => {
    setDeletingRuleId(ruleId);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingRuleId) return;
    
    try {
      const success = await wafApiService.deleteRule(deletingRuleId);
      if (success) {
        setRules(rules.filter(r => r.id !== deletingRuleId));
        console.log('✅ Rule deleted:', deletingRuleId);
      }
    } catch (error) {
      console.error('❌ Failed to delete rule:', error);
    }
    
    setShowDeleteConfirm(false);
    setDeletingRuleId(null);
  };

  const handleSaveNewRule = async () => {
    try {
      const newRule = await wafApiService.createRule({
        description: formData.description,
        target: formData.target,
        fields: ['*'],
        pattern: formData.pattern,
        action: formData.action,
        priority: formData.priority,
        enabled: true
      });
      
      if (newRule) {
        setRules([...rules, newRule]);
        console.log('✅ New rule created:', newRule.id);
      }
      
      setShowAddModal(false);
    } catch (error) {
      console.error('❌ Failed to create rule:', error);
    }
  };

  const handleSaveEditRule = async () => {
    if (!editingRule) return;
    
    try {
      // FIXED: Actually call the backend API to save changes!
      const updatedRule = await wafApiService.updateRule(editingRule.id, {
        description: formData.description,
        target: formData.target,
        pattern: formData.pattern,
        action: formData.action,
        priority: formData.priority
      });
      
      if (updatedRule) {
        // Update local state with the response from backend
        setRules(rules.map(r => 
          r.id === editingRule.id ? updatedRule : r
        ));
        
        console.log('✅ Rule updated in backend:', editingRule.id, {
          action: updatedRule.action,
          enabled: updatedRule.enabled,
          pattern: updatedRule.pattern
        });
      }
      
      setShowEditModal(false);
      setEditingRule(null);
    } catch (error) {
      console.error('❌ Failed to update rule:', error);
    }
  };

  const filteredRules = rules.filter(rule => {
    const matchesSearch = searchQuery === '' || 
      rule.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Category filtering
    let matchesCategory = filterCategory === 'all';
    if (!matchesCategory) {
      const ruleId = rule.id.toLowerCase();
      const ruleDesc = rule.description?.toLowerCase() || '';
      
      if (filterCategory === 'SQL Injection') {
        matchesCategory = ruleId.includes('sql') || ruleDesc.includes('sql');
      } else if (filterCategory === 'XSS') {
        matchesCategory = ruleId.includes('xss') || ruleDesc.includes('xss');
      } else if (filterCategory === 'Path Traversal') {
        matchesCategory = ruleId.includes('traversal') || ruleDesc.includes('traversal');
      } else if (filterCategory === 'Command Injection') {
        matchesCategory = ruleId.includes('command') || ruleDesc.includes('command');
      } else if (filterCategory === 'Brute Force') {
        matchesCategory = ruleId.includes('brute') || ruleDesc.includes('brute');
      }
    }
    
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
        
        <Button 
          onClick={handleAddRule}
          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add New Rule
        </Button>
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
        {filteredRules.map((rule) => {
          // Check if this is an important rule (one of the 5 main categories)
          const ruleId = rule.id.toLowerCase();
          const isImportant = ruleId.includes('sql-injection-union') || 
                            ruleId.includes('xss-script-tag') || 
                            ruleId.includes('path-traversal-basic') || 
                            ruleId.includes('command-injection') || 
                            ruleId.includes('brute-force-login');
          
          return (
          <Card 
            key={rule.id} 
            className={`bg-white/20 dark:bg-black/20 backdrop-blur-xl p-6 hover:shadow-2xl transition-all duration-300 group ${
              isImportant 
                ? 'border-2 border-yellow-500/50 dark:border-yellow-400/50 shadow-lg shadow-yellow-500/20' 
                : 'border-white/30 dark:border-gray-800/50'
            }`}
          >
            {/* Important Rule Badge */}
            {isImportant && (
              <div className="absolute -top-3 -right-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg flex items-center space-x-1 animate-pulse">
                <span>⭐</span>
                <span>IMPORTANT</span>
              </div>
            )}
            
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
                    <h3 className={`font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors ${
                      isImportant ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-900 dark:text-white'
                    }`}>
                      {rule.id}
                    </h3>
                    <div className="flex items-center space-x-2 mt-1">
                      <Badge className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        {rule.target}
                      </Badge>
                      <Badge className="bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                        {rule.action}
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
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  Pattern/Regex
                </span>
                <code className="block text-xs font-mono text-gray-800 dark:text-gray-200 mt-1 break-all">
                  {rule.pattern}
                </code>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-gray-600 dark:text-gray-400">
                      Priority: {rule.priority}
                    </span>
                  </div>
                  <span className="text-gray-500">
                    Updated {new Date(rule.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleEditRule(rule)}
                    className="hover:bg-white/20 dark:hover:bg-gray-800/50"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleDeleteClick(rule.id)}
                    className="hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
          );
        })}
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
              {rules.filter(r => r.priority >= 5).length}
            </p>
            <p className="text-sm text-red-600/80 dark:text-red-400/80">High Priority</p>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-r from-orange-500/20 to-yellow-500/20 backdrop-blur-xl border-orange-500/30 p-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {rules.filter(r => r.action === 'block').length}
            </p>
            <p className="text-sm text-orange-600/80 dark:text-orange-400/80">Block Rules</p>
          </div>
        </Card>
      </div>

      {/* Add Rule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Security Rule</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g., Block SQL Injection attempts"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Target</label>
                <Select value={formData.target} onValueChange={(value) => setFormData({ ...formData, target: value })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="request">Request</SelectItem>
                    <SelectItem value="headers">Headers</SelectItem>
                    <SelectItem value="body">Body</SelectItem>
                    <SelectItem value="path">Path</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pattern (Regex)</label>
                <Input
                  value={formData.pattern}
                  onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                  placeholder="e.g., (?i)(union|select|insert|delete)"
                  className="w-full font-mono text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Action</label>
                  <Select value={formData.action} onValueChange={(value) => setFormData({ ...formData, action: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="block">Block</SelectItem>
                      <SelectItem value="log">Log Only</SelectItem>
                      <SelectItem value="sanitize">Sanitize</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Priority</label>
                  <Input
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    min="1"
                    max="100"
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveNewRule} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                Create Rule
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Rule Modal */}
      {showEditModal && editingRule && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Rule: {editingRule.id}</h2>
              <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Target</label>
                <Select value={formData.target} onValueChange={(value) => setFormData({ ...formData, target: value })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="request">Request</SelectItem>
                    <SelectItem value="headers">Headers</SelectItem>
                    <SelectItem value="body">Body</SelectItem>
                    <SelectItem value="path">Path</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Pattern (Regex)</label>
                <Input
                  value={formData.pattern}
                  onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                  className="w-full font-mono text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Action</label>
                  <Select value={formData.action} onValueChange={(value) => setFormData({ ...formData, action: value })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="block">Block</SelectItem>
                      <SelectItem value="log">Log Only</SelectItem>
                      <SelectItem value="sanitize">Sanitize</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Priority</label>
                  <Input
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    min="1"
                    max="100"
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEditRule} className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-center mb-4">
                <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
              
              <h2 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">
                Delete Security Rule?
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
                Are you sure you want to delete this rule? This action cannot be undone.
              </p>

              <div className="flex space-x-3">
                <Button 
                  variant="outline" 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleDeleteConfirm}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}