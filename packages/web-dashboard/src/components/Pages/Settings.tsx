import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Shield, Lock, FileText, Clock, Database, Globe, Save, RotateCcw, CheckCircle, X, Plus } from 'lucide-react';
import { Switch } from '../ui/switch';

interface SettingsProps {
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
}

const SETTINGS_STORAGE_KEY = 'appshield_waf_settings';

interface SettingsState {
  wafEnabled: boolean;
  darkMode: boolean;
  strictSecurityMode: boolean;
  autoBlockSuspiciousIPs: boolean;
  realTimeMonitoring: boolean;
  verboseLogging: boolean;
  logBlockedRequests: boolean;
  logAllowedRequests: boolean;
  wafInstanceName: string;
  adminEmail: string;
  timeZone: string;
  rateLimitPerMinute: number;
  blockDurationMinutes: number;
  allowedIPRanges: string[];
  blockedCountries: string[];
  logStorageMethod: string;
  logRetentionDays: number;
  logLevel: string;
  logFormat: string;
}

const defaultSettings: SettingsState = {
  wafEnabled: true,
  darkMode: false,
  strictSecurityMode: true,
  autoBlockSuspiciousIPs: true,
  realTimeMonitoring: true,
  verboseLogging: false,
  logBlockedRequests: true,
  logAllowedRequests: false,
  wafInstanceName: 'AppShield Production WAF',
  adminEmail: 'admin@appshield.com',
  timeZone: 'UTC',
  rateLimitPerMinute: 100,
  blockDurationMinutes: 15,
  allowedIPRanges: ['192.168.1.0/24', '10.0.0.0/8', '172.16.0.0/12'],
  blockedCountries: [],
  logStorageMethod: 'Database',
  logRetentionDays: 30,
  logLevel: 'Info',
  logFormat: 'JSON'
};

export function Settings({ isDarkMode, setIsDarkMode }: SettingsProps) {
  const [activeTab, setActiveTab] = useState('General');
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const [newIPRange, setNewIPRange] = useState('');
  const [showAddIP, setShowAddIP] = useState(false);

  const [settings, setSettings] = useState(() => {
    // Load settings from localStorage on mount
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...defaultSettings, ...parsed, darkMode: isDarkMode };
      } catch (e) {
        console.error('Failed to parse saved settings:', e);
        return { ...defaultSettings, darkMode: isDarkMode };
      }
    }
    return { ...defaultSettings, darkMode: isDarkMode };
  });

  const tabs = [
    { id: 'General', name: 'General', icon: SettingsIcon },
    { id: 'Security', name: 'Security', icon: Shield },
    { id: 'Logging', name: 'Logging', icon: FileText }
  ];

  // Sync darkMode prop with settings state
  useEffect(() => {
    if (settings.darkMode !== isDarkMode) {
      setSettings((prev: SettingsState) => ({ ...prev, darkMode: isDarkMode }));
    }
  }, [isDarkMode, settings.darkMode]);

  const handleSettingChange = (key: string, value: any) => {
    setSettings((prev: SettingsState) => ({ ...prev, [key]: value }));
    if (key === 'darkMode') {
      setIsDarkMode(value);
    }
  };

  const handleSaveSettings = () => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 3000);
      console.log('Settings saved successfully:', settings);
    } catch (e) {
      console.error('Failed to save settings:', e);
      alert('Failed to save settings. Please try again.');
    }
  };

  const handleResetSettings = () => {
    if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
      const resetSettings = { ...defaultSettings, darkMode: isDarkMode };
      setSettings(resetSettings);
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(resetSettings));
      setShowSaveSuccess(true);
      setTimeout(() => setShowSaveSuccess(false), 3000);
    }
  };

  const handleAddIPRange = () => {
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/;
    if (newIPRange && ipPattern.test(newIPRange)) {
      if (!settings.allowedIPRanges.includes(newIPRange)) {
        handleSettingChange('allowedIPRanges', [...settings.allowedIPRanges, newIPRange]);
        setNewIPRange('');
        setShowAddIP(false);
      } else {
        alert('This IP range is already in the list.');
      }
    } else {
      alert('Please enter a valid IP address or CIDR block (e.g., 192.168.1.0/24)');
    }
  };

  const handleRemoveIPRange = (index: number) => {
    const updated = settings.allowedIPRanges.filter((_: string, i: number) => i !== index);
    handleSettingChange('allowedIPRanges', updated);
  };

  const renderGeneralTab = () => (
    <div className="space-y-6">
      {/* General Configuration Header */}
      <div className="flex items-center space-x-3 p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
          <Globe className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-900 dark:text-white">General Configuration</h3>
          <p className="text-sm text-gray-600 dark:text-gray-600 dark:text-gray-400">Basic WAF settings and preferences</p>
        </div>
      </div>

      {/* WAF Settings */}
      <div className="space-y-4">
        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-900 dark:text-white">Web Application Firewall</h4>
            <p className="text-xs text-gray-600 dark:text-gray-600 dark:text-gray-400">Enable or disable the WAF protection</p>
          </div>
          <Switch
            checked={settings.wafEnabled}
            onCheckedChange={(checked) => handleSettingChange('wafEnabled', checked)}
          />
        </div>

        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-900 dark:text-white">Dark Mode</h4>
            <p className="text-xs text-gray-600 dark:text-gray-600 dark:text-gray-400">Switch between light and dark themes</p>
          </div>
          <Switch
            checked={settings.darkMode}
            onCheckedChange={(checked) => handleSettingChange('darkMode', checked)}
          />
        </div>
      </div>

      {/* Instance Configuration */}
      <div className="space-y-4">
        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-gray-900 dark:text-white mb-3">
            WAF Instance Name
          </label>
          <input
            type="text"
            value={settings.wafInstanceName}
            onChange={(e) => handleSettingChange('wafInstanceName', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            placeholder="Enter WAF instance name"
          />
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-gray-900 dark:text-white mb-3">
            Administrator Email
          </label>
          <input
            type="email"
            value={settings.adminEmail}
            onChange={(e) => handleSettingChange('adminEmail', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            placeholder="admin@example.com"
          />
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-gray-900 dark:text-white mb-3">
            Time Zone
          </label>
          <select
            value={settings.timeZone}
            onChange={(e) => handleSettingChange('timeZone', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="UTC">UTC (Coordinated Universal Time)</option>
            <option value="America/New_York">Eastern Time (ET)</option>
            <option value="America/Chicago">Central Time (CT)</option>
            <option value="America/Denver">Mountain Time (MT)</option>
            <option value="America/Los_Angeles">Pacific Time (PT)</option>
            <option value="Europe/London">London (GMT)</option>
            <option value="Europe/Paris">Paris (CET)</option>
            <option value="Asia/Tokyo">Tokyo (JST)</option>
            <option value="Asia/Shanghai">Shanghai (CST)</option>
            <option value="Asia/Kolkata">India (IST)</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderSecurityTab = () => (
    <div className="space-y-6">
      {/* Security Configuration Header */}
      <div className="flex items-center space-x-3 p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-red-600 rounded-xl flex items-center justify-center">
          <Shield className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Security Configuration</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Configure security policies and protection levels</p>
        </div>
      </div>

      {/* Security Options */}
      <div className="space-y-4">
        <div className="p-6 bg-red-900/20 backdrop-blur-md rounded-2xl border border-red-800/30">
          <div className="flex items-center space-x-3 mb-4">
            <Lock className="h-5 w-5 text-red-400" />
            <div className="flex-1">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white">Strict Security Mode</h4>
              <p className="text-xs text-red-400">Enhanced protection with stricter rule enforcement</p>
            </div>
            <Switch
              checked={settings.strictSecurityMode}
              onCheckedChange={(checked) => handleSettingChange('strictSecurityMode', checked)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Auto-block Suspicious IPs</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">Automatically block IPs with multiple failed attempts</p>
          </div>
          <Switch
            checked={settings.autoBlockSuspiciousIPs}
            onCheckedChange={(checked) => handleSettingChange('autoBlockSuspiciousIPs', checked)}
          />
        </div>

        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Real-time Monitoring</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">Enable continuous monitoring and alerting</p>
          </div>
          <Switch
            checked={settings.realTimeMonitoring}
            onCheckedChange={(checked) => handleSettingChange('realTimeMonitoring', checked)}
          />
        </div>
      </div>

      {/* Rate Limiting */}
      <div className="grid grid-cols-2 gap-6">
        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Rate Limit (requests/minute)
          </label>
          <input
            type="number"
            value={settings.rateLimitPerMinute}
            onChange={(e) => handleSettingChange('rateLimitPerMinute', parseInt(e.target.value) || 0)}
            min="1"
            max="10000"
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-sm font-medium rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Block Duration (minutes)
          </label>
          <input
            type="number"
            value={settings.blockDurationMinutes}
            onChange={(e) => handleSettingChange('blockDurationMinutes', parseInt(e.target.value) || 0)}
            min="1"
            max="1440"
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-sm font-medium rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>
      </div>

      {/* IP Whitelist */}
      <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <label className="block text-xs font-medium text-white">
            Allowed IP Ranges (Whitelist)
          </label>
          <button
            onClick={() => setShowAddIP(!showAddIP)}
            className="flex items-center space-x-1 px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-xs hover:bg-blue-500/30 transition-all"
          >
            <Plus className="h-3 w-3" />
            <span>Add IP</span>
          </button>
        </div>
        
        {showAddIP && (
          <div className="mb-4 flex items-center space-x-2">
            <input
              type="text"
              value={newIPRange}
              onChange={(e) => setNewIPRange(e.target.value)}
              placeholder="192.168.1.0/24 or 10.0.0.1"
              className="flex-1 bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-2 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleAddIPRange()}
            />
            <button
              onClick={handleAddIPRange}
              className="px-4 py-2 bg-green-500 text-white rounded-lg text-xs hover:bg-green-600 transition-all"
            >
              Add
            </button>
            <button
              onClick={() => { setShowAddIP(false); setNewIPRange(''); }}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg text-xs hover:bg-gray-700 transition-all"
            >
              Cancel
            </button>
          </div>
        )}
        
        <div className="space-y-2">
          {settings.allowedIPRanges.map((ip: string, index: number) => (
            <div key={index} className="flex items-center justify-between bg-gray-700/40 rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 group">
              <div className="text-white text-xs font-mono">{ip}</div>
              <button
                onClick={() => handleRemoveIPRange(index)}
                className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">Enter IP addresses or CIDR blocks (e.g., 192.168.1.0/24)</p>
      </div>

      {/* Blocked Countries */}
      <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        <label className="block text-xs font-medium text-white mb-3">
          Blocked Countries
        </label>
        <div className="bg-gray-700/40 rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30">
          <div className="text-gray-400 text-xs">Select countries to block</div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="p-4 bg-orange-900/20 backdrop-blur-md rounded-2xl border border-orange-800/30">
        <div className="flex items-start space-x-3">
          <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center mt-0.5">
            <span className="text-white text-xs font-bold">!</span>
          </div>
          <div>
            <h4 className="text-orange-400 font-medium text-xs">Security Notice</h4>
            <p className="text-orange-300 text-xs mt-1">
              Changes to security settings may affect application performance. Test changes in a staging environment before applying to production.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderLoggingTab = () => (
    <div className="space-y-6">
      {/* Logging Configuration Header */}
      <div className="flex items-center space-x-3 p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
          <FileText className="h-6 w-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Logging Configuration</h3>
          <p className="text-xs text-gray-600 dark:text-gray-400">Configure logging and audit settings</p>
        </div>
      </div>

      {/* Logging Options */}
      <div className="space-y-4">
        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Verbose Logging</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">Log detailed information about requests and responses</p>
          </div>
          <Switch
            checked={settings.verboseLogging}
            onCheckedChange={(checked) => handleSettingChange('verboseLogging', checked)}
          />
        </div>

        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Log Blocked Requests</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">Record all blocked security events</p>
          </div>
          <Switch
            checked={settings.logBlockedRequests}
            onCheckedChange={(checked) => handleSettingChange('logBlockedRequests', checked)}
          />
        </div>

        <div className="flex items-center justify-between p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Log Allowed Requests</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400">Record legitimate requests for analysis</p>
          </div>
          <Switch
            checked={settings.logAllowedRequests}
            onCheckedChange={(checked) => handleSettingChange('logAllowedRequests', checked)}
          />
        </div>
      </div>

      {/* Log Configuration */}
      <div className="space-y-4">
        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Log Storage Method
          </label>
          <select
            value={settings.logStorageMethod}
            onChange={(e) => handleSettingChange('logStorageMethod', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="Database">Database</option>
            <option value="File System">File System</option>
            <option value="Cloud Storage">Cloud Storage</option>
            <option value="Both">Database + File System</option>
          </select>
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Log Retention Period (days)
          </label>
          <input
            type="number"
            value={settings.logRetentionDays}
            onChange={(e) => handleSettingChange('logRetentionDays', parseInt(e.target.value) || 0)}
            min="1"
            max="365"
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Log Level
          </label>
          <select
            value={settings.logLevel}
            onChange={(e) => handleSettingChange('logLevel', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="Debug">Debug (Most Verbose)</option>
            <option value="Info">Info</option>
            <option value="Warning">Warning</option>
            <option value="Error">Error</option>
            <option value="Critical">Critical (Least Verbose)</option>
          </select>
        </div>

        <div className="p-6 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
          <label className="block text-xs font-medium text-white mb-3">
            Log Format
          </label>
          <select
            value={settings.logFormat}
            onChange={(e) => handleSettingChange('logFormat', e.target.value)}
            className="w-full bg-gray-50 dark:bg-gray-700/40 text-gray-900 dark:text-white text-xs rounded-lg px-4 py-3 border border-gray-300 dark:border-gray-600/30 focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          >
            <option value="JSON">JSON</option>
            <option value="Plain Text">Plain Text</option>
            <option value="XML">XML</option>
            <option value="CSV">CSV</option>
          </select>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-3 gap-6">
        <div className="p-6 bg-gradient-to-br from-blue-500/20 to-blue-600/20 backdrop-blur-md rounded-2xl border border-blue-500/30">
          <div className="flex items-center space-x-3">
            <Database className="h-8 w-8 text-blue-400" />
            <div>
              <div className="text-xl font-bold text-blue-400">2.4 GB</div>
              <div className="text-xs text-blue-300">Storage Used</div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gradient-to-br from-green-500/20 to-green-600/20 backdrop-blur-md rounded-2xl border border-green-500/30">
          <div className="flex items-center space-x-3">
            <FileText className="h-8 w-8 text-green-400" />
            <div>
              <div className="text-xl font-bold text-green-400">1.2M</div>
              <div className="text-xs text-green-300">Log Entries</div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gradient-to-br from-orange-500/20 to-orange-600/20 backdrop-blur-md rounded-2xl border border-orange-500/30">
          <div className="flex items-center space-x-3">
            <Clock className="h-8 w-8 text-orange-400" />
            <div>
              <div className="text-xl font-bold text-orange-400">47</div>
              <div className="text-xs text-orange-300">Alerts Today</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Settings
          </h1>
          <p className="text-gray-400 mt-1">
            Configure your Web Application Firewall settings
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {showSaveSuccess && (
            <div className="flex items-center space-x-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-xl border border-green-500/30">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Settings Saved!</span>
            </div>
          )}
          <button
            onClick={handleResetSettings}
            className="flex items-center space-x-2 px-6 py-3 bg-gray-700/50 text-gray-300 rounded-xl font-medium hover:bg-gray-600/50 transition-all duration-200 shadow-lg"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset to Defaults</span>
          </button>
          <button
            onClick={handleSaveSettings}
            className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg"
          >
            <Save className="h-4 w-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 p-1 bg-white/60 dark:bg-gray-800/30 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-gray-700/30 shadow-lg">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center space-x-2 py-4 px-6 rounded-xl font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                  : 'text-gray-400 hover:bg-gray-700/30 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="text-sm font-medium">{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="min-h-[600px]">
        {activeTab === 'General' && renderGeneralTab()}
        {activeTab === 'Security' && renderSecurityTab()}
        {activeTab === 'Logging' && renderLoggingTab()}
      </div>
    </div>
  );
}
