import React, { useState } from 'react';
import { 
  Shield, 
  Activity, 
  AlertTriangle, 
  Settings as SettingsIcon,
  BarChart3,
  Menu,
  X,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '../utils/cn';
import { useIsConnected } from '../stores/dashboard';

interface LayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Activity },
  { name: 'Logs', href: '/logs', icon: AlertTriangle },
  { name: 'Rules', href: '/rules', icon: Shield },
  { name: 'Settings', href: '/settings', icon: SettingsIcon },
  { name: 'Help', href: '/help', icon: BarChart3 },
];

export function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const isConnected = useIsConnected();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900 transition-all duration-700">
      {/* Glassmorphism Background Overlay */}
      <div className="fixed inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-3xl -z-10" />
      
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white/10 dark:bg-black/10 backdrop-blur-xl border-r border-white/20 dark:border-gray-800/50 transition-all duration-300 lg:translate-x-0 lg:static lg:inset-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-white/20 dark:border-gray-800/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">AppShield</span>
              <p className="text-xs text-gray-600 dark:text-gray-400">WAF Protection</p>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden hover:bg-white/20 dark:hover:bg-gray-800/50 rounded-full p-2"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-6 w-6 text-gray-400" />
          </button>
        </div>

        {/* Connection Status */}
        <div className="px-6 py-3 border-b border-white/20 dark:border-gray-800/50">
          <div className={cn(
            "flex items-center space-x-2 text-sm",
            isConnected ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
          )}>
            {isConnected ? (
              <Wifi className="h-4 w-4" />
            ) : (
              <WifiOff className="h-4 w-4" />
            )}
            <span>
              {isConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2">
          <div className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    "w-full flex items-center space-x-3 px-3 py-3 rounded-xl transition-all duration-200 group",
                    isActive
                      ? "bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-600 dark:text-blue-400 shadow-lg backdrop-blur-sm"
                      : "hover:bg-white/10 dark:hover:bg-gray-800/30 text-gray-700 dark:text-gray-300"
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 flex-shrink-0 group-hover:scale-110 transition-transform duration-200",
                      isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-600 dark:text-gray-400"
                    )}
                  />
                  <span className="font-medium">{item.name}</span>
                  
                  {isActive && (
                    <div className="absolute right-0 w-1 h-8 bg-gradient-to-b from-blue-500 to-purple-600 rounded-l-full" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/20 dark:border-gray-800/50">
          <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm rounded-xl p-4 border border-green-500/30">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-green-600 dark:text-green-400">System Status</span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">All systems operational</p>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border-b border-white/20 dark:border-gray-800/50 shadow-lg">
          <div className="flex items-center justify-between h-16 px-6">
            <button
              type="button"
              className="lg:hidden hover:bg-white/20 dark:hover:bg-gray-800/50 rounded-full p-2"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6 text-gray-600 dark:text-gray-400" />
            </button>

            <div className="flex-1 lg:ml-0 ml-10">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {navigation.find(item => item.href === location.pathname)?.name || 'Dashboard'}
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <div className={cn(
                "h-3 w-3 rounded-full animate-pulse",
                isConnected ? "bg-green-400" : "bg-red-400"
              )} />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Real-time {isConnected ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6">
            <div className="transition-all duration-500 ease-out">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}