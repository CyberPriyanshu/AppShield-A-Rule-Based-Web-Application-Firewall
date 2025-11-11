import { Shield, AlertTriangle, Clock, Zap, TrendingUp } from 'lucide-react';
import { StatsCard } from '../Dashboard/StatsCard';
import { Card } from '../ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const attackData = [
  { time: '00:00', attacks: 12 },
  { time: '04:00', attacks: 8 },
  { time: '08:00', attacks: 25 },
  { time: '12:00', attacks: 18 },
  { time: '16:00', attacks: 32 },
  { time: '20:00', attacks: 15 },
];

const attackTypes = [
  { name: 'SQL Injection', value: 45, color: '#ef4444' },
  { name: 'XSS', value: 30, color: '#f97316' },
  { name: 'Path Traversal', value: 25, color: '#3b82f6' },
];

const recentAlerts = [
  { id: 1, type: 'SQL Injection', ip: '192.168.1.100', time: '2 min ago', severity: 'high' },
  { id: 2, type: 'XSS Attack', ip: '10.0.0.45', time: '5 min ago', severity: 'medium' },
  { id: 3, type: 'Path Traversal', ip: '172.16.0.23', time: '8 min ago', severity: 'high' },
  { id: 4, type: 'Brute Force', ip: '203.0.113.15', time: '12 min ago', severity: 'low' },
];

export function Dashboard() {
  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      {/* Hero Section */}
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl mb-4 shadow-2xl">
          <Shield className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
          Welcome to AppShield
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          Protecting Applications from SQLi, XSS & Path Traversal attacks with advanced machine learning and real-time monitoring
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Blocked Requests Today"
          value={1247}
          change={12}
          icon={<Shield className="h-6 w-6 text-white" />}
          gradient="from-red-500 to-pink-600"
        />
        <StatsCard
          title="Total Attacks Prevented"
          value="89.2K"
          change={8}
          icon={<AlertTriangle className="h-6 w-6 text-white" />}
          gradient="from-orange-500 to-red-600"
        />
        <StatsCard
          title="Active Rules"
          value={156}
          change={-2}
          icon={<Zap className="h-6 w-6 text-white" />}
          gradient="from-blue-500 to-purple-600"
        />
        <StatsCard
          title="Average Latency"
          value="2.3ms"
          change={-15}
          icon={<Clock className="h-6 w-6 text-white" />}
          gradient="from-green-500 to-teal-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attacks Over Time */}
        <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
          <div className="flex items-center space-x-2 mb-6">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            <h3 className="text-lg font-semibold">Attacks Over Time</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={attackData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
              <XAxis dataKey="time" stroke="#6B7280" />
              <YAxis stroke="#6B7280" />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '12px',
                }}
              />
              <Line 
                type="monotone" 
                dataKey="attacks" 
                stroke="url(#gradient)" 
                strokeWidth={3}
                dot={{ fill: '#3B82F6', strokeWidth: 2, r: 6 }}
                activeDot={{ r: 8, fill: '#1D4ED8' }}
              />
              <defs>
                <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.2}/>
                </linearGradient>
              </defs>
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Attack Types Distribution */}
        <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
          <div className="flex items-center space-x-2 mb-6">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            <h3 className="text-lg font-semibold">Attack Types Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={attackTypes}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {attackTypes.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {attackTypes.map((type, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: type.color }} />
                  <span className="text-sm text-gray-600 dark:text-gray-400">{type.name}</span>
                </div>
                <span className="text-sm font-medium">{type.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Alerts */}
      <Card className="bg-white/20 dark:bg-black/20 backdrop-blur-xl border-white/30 dark:border-gray-800/50 p-6">
        <h3 className="text-lg font-semibold mb-6 flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <span>Recent Security Alerts</span>
        </h3>
        <div className="space-y-4">
          {recentAlerts.map((alert) => (
            <div key={alert.id} className="flex items-center justify-between p-4 bg-white/10 dark:bg-black/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-gray-800/30 hover:bg-white/20 dark:hover:bg-black/20 transition-all duration-200">
              <div className="flex items-center space-x-4">
                <div className={`w-3 h-3 rounded-full ${
                  alert.severity === 'high' ? 'bg-red-500' :
                  alert.severity === 'medium' ? 'bg-orange-500' : 'bg-yellow-500'
                } animate-pulse`} />
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{alert.type}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">From {alert.ip}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-400">{alert.time}</p>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  alert.severity === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400' :
                  alert.severity === 'medium' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400' :
                  'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400'
                }`}>
                  {alert.severity}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}