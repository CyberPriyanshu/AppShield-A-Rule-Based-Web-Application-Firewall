import { Save, Shield, Database, FileText, Globe, Lock, Bell, AlertCircle } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Separator } from '../ui/separator';

interface SettingsProps {
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
}

export function Settings({ isDarkMode, setIsDarkMode }: SettingsProps) {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Settings
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Configure your Web Application Firewall settings
          </p>
        </div>
        
        <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg">
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 bg-white/20 dark:bg-black/20 backdrop-blur-xl border border-white/20 dark:border-gray-800/50">
          <TabsTrigger 
            value="general" 
            className="data-[state=active]:bg-white/30 dark:data-[state=active]:bg-black/30 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400"
          >
            General
          </TabsTrigger>
          <TabsTrigger 
            value="security"
            className="data-[state=active]:bg-white/30 dark:data-[state=active]:bg-black/30 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400"
          >
            Security
          </TabsTrigger>
          <TabsTrigger 
            value="logging"
            className="data-[state=active]:bg-white/30 dark:data-[state=active]:bg-black/30 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400"
          >
            Logging
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-6">
          <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                <Globe className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">General Configuration</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Basic WAF settings and preferences</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* WAF Status */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Web Application Firewall</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Enable or disable the WAF protection
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              {/* Dark Mode */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Dark Mode</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Switch between light and dark themes
                  </p>
                </div>
                <Switch checked={isDarkMode} onCheckedChange={setIsDarkMode} />
              </div>

              <Separator className="bg-white/20 dark:bg-gray-800/50" />

              {/* WAF Name */}
              <div className="space-y-2">
                <Label htmlFor="waf-name">WAF Instance Name</Label>
                <Input 
                  id="waf-name" 
                  defaultValue="AppShield Production WAF" 
                  className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                />
              </div>

              {/* Admin Email */}
              <div className="space-y-2">
                <Label htmlFor="admin-email">Administrator Email</Label>
                <Input 
                  id="admin-email" 
                  type="email"
                  defaultValue="admin@appshield.com" 
                  className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                />
              </div>

              {/* Time Zone */}
              <div className="space-y-2">
                <Label htmlFor="timezone">Time Zone</Label>
                <Select defaultValue="utc">
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="utc">UTC (Coordinated Universal Time)</SelectItem>
                    <SelectItem value="est">EST (Eastern Standard Time)</SelectItem>
                    <SelectItem value="pst">PST (Pacific Standard Time)</SelectItem>
                    <SelectItem value="gmt">GMT (Greenwich Mean Time)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Security Settings */}
        <TabsContent value="security" className="space-y-6">
          <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-red-500 to-pink-600 rounded-lg">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Security Configuration</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Configure security policies and protection levels</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Security Mode */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-500/10 to-pink-500/10 backdrop-blur-sm rounded-xl border border-red-500/20">
                <div className="space-y-1">
                  <Label className="font-medium flex items-center space-x-2">
                    <Lock className="h-4 w-4 text-red-500" />
                    <span>Strict Security Mode</span>
                  </Label>
                  <p className="text-sm text-red-600/80 dark:text-red-400/80">
                    Enhanced protection with stricter rule enforcement
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              {/* Block Suspicious IPs */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Auto-block Suspicious IPs</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Automatically block IPs with multiple failed attempts
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              {/* Real-time Monitoring */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Real-time Monitoring</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Enable continuous monitoring and alerting
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              <Separator className="bg-white/20 dark:bg-gray-800/50" />

              {/* Rate Limiting */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rate-limit">Rate Limit (requests/minute)</Label>
                  <Input 
                    id="rate-limit" 
                    type="number"
                    defaultValue="100" 
                    className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="block-duration">Block Duration (minutes)</Label>
                  <Input 
                    id="block-duration" 
                    type="number"
                    defaultValue="15" 
                    className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50"
                  />
                </div>
              </div>

              {/* Allowed IP Ranges */}
              <div className="space-y-2">
                <Label htmlFor="allowed-ips">Allowed IP Ranges (Whitelist)</Label>
                <Textarea 
                  id="allowed-ips" 
                  placeholder="192.168.1.0/24&#10;10.0.0.0/8&#10;172.16.0.0/12"
                  className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 h-24"
                />
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Enter IP addresses or CIDR blocks, one per line
                </p>
              </div>

              {/* Blocked Countries */}
              <div className="space-y-2">
                <Label htmlFor="blocked-countries">Blocked Countries</Label>
                <Select>
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue placeholder="Select countries to block" />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="none">No countries blocked</SelectItem>
                    <SelectItem value="high-risk">Block high-risk countries</SelectItem>
                    <SelectItem value="custom">Custom country list</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Security Alerts */}
          <Card className="bg-gradient-to-r from-orange-500/10 to-red-500/10 backdrop-blur-xl border-orange-500/20 p-6">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-orange-600 dark:text-orange-400">Security Notice</h4>
                <p className="text-sm text-orange-600/80 dark:text-orange-400/80 mt-1">
                  Changes to security settings may affect application performance. Test changes in a staging environment before applying to production.
                </p>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Logging Settings */}
        <TabsContent value="logging" className="space-y-6">
          <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2 bg-gradient-to-r from-green-500 to-teal-600 rounded-lg">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Logging Configuration</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Configure logging and audit settings</p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Verbose Logging */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Verbose Logging</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Log detailed information about requests and responses
                  </p>
                </div>
                <Switch />
              </div>

              {/* Log Blocked Requests */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Log Blocked Requests</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Record all blocked security events
                  </p>
                </div>
                <Switch defaultChecked />
              </div>

              {/* Log Allowed Requests */}
              <div className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30">
                <div className="space-y-1">
                  <Label className="font-medium">Log Allowed Requests</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Record legitimate requests for analysis
                  </p>
                </div>
                <Switch />
              </div>

              <Separator className="bg-white/20 dark:bg-gray-800/50" />

              {/* Log Storage */}
              <div className="space-y-2">
                <Label htmlFor="log-storage">Log Storage Method</Label>
                <Select defaultValue="database">
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="file">File System</SelectItem>
                    <SelectItem value="database">Database</SelectItem>
                    <SelectItem value="syslog">Syslog Server</SelectItem>
                    <SelectItem value="cloud">Cloud Storage</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Log Retention */}
              <div className="space-y-2">
                <Label htmlFor="log-retention">Log Retention Period</Label>
                <Select defaultValue="30">
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                    <SelectItem value="365">1 year</SelectItem>
                    <SelectItem value="forever">Forever</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Log Level */}
              <div className="space-y-2">
                <Label htmlFor="log-level">Log Level</Label>
                <Select defaultValue="info">
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="debug">Debug</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warn">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Log Format */}
              <div className="space-y-2">
                <Label htmlFor="log-format">Log Format</Label>
                <Select defaultValue="json">
                  <SelectTrigger className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl">
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="csv">CSV</SelectItem>
                    <SelectItem value="xml">XML</SelectItem>
                    <SelectItem value="text">Plain Text</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Storage Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-xl border-blue-500/30 p-4">
              <div className="flex items-center space-x-3">
                <Database className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-sm text-blue-600/80 dark:text-blue-400/80">Storage Used</p>
                  <p className="text-xl font-bold text-blue-600 dark:text-blue-400">2.4 GB</p>
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-xl border-green-500/30 p-4">
              <div className="flex items-center space-x-3">
                <FileText className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-sm text-green-600/80 dark:text-green-400/80">Log Entries</p>
                  <p className="text-xl font-bold text-green-600 dark:text-green-400">1.2M</p>
                </div>
              </div>
            </Card>

            <Card className="bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-xl border-orange-500/30 p-4">
              <div className="flex items-center space-x-3">
                <Bell className="h-8 w-8 text-orange-500" />
                <div>
                  <p className="text-sm text-orange-600/80 dark:text-orange-400/80">Alerts Today</p>
                  <p className="text-xl font-bold text-orange-600 dark:text-orange-400">47</p>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}