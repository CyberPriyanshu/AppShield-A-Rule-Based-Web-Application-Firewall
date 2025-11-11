import { Shield, BarChart3, FileText, Settings, HelpCircle, ChevronLeft, ChevronRight, Activity, Bell, Download } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../ui/button';
import { Logo } from '../ui/logo';

interface SidebarProps {
  currentPage: string; // Kept for backward compatibility but unused
  setCurrentPage: (page: string) => void; // Kept for backward compatibility but unused
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, path: '/dashboard' },
  { id: 'logs', label: 'Logs', icon: FileText, path: '/logs' },
  { id: 'rules', label: 'Rules', icon: Shield, path: '/rules' },
  { id: 'status', label: 'Status', icon: Activity, path: '/status' },
  { id: 'alerts', label: 'Alerts', icon: Bell, path: '/alerts' },
  { id: 'reports', label: 'Reports', icon: Download, path: '/reports' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
  { id: 'help', label: 'Help', icon: HelpCircle, path: '/help' },
];

export function Sidebar({ isCollapsed, setIsCollapsed }: Pick<SidebarProps, 'isCollapsed' | 'setIsCollapsed'>) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  return (
    <div className={`fixed left-0 top-0 h-full bg-white/10 dark:bg-black/10 backdrop-blur-xl border-r border-white/20 dark:border-gray-800/50 transition-all duration-300 z-40 ${
      isCollapsed ? 'w-16' : 'w-64'
    } ${isCollapsed ? 'md:block' : 'md:block'} ${isCollapsed ? 'hidden sm:block' : 'block'}`}>
      {/* Header */}
      <div className="p-6 border-b border-white/20 dark:border-gray-800/50">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center space-x-3">
              <Logo size="lg" variant="sidebar" />
              <div>
                <h1 className="font-semibold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  AppShield
                </h1>
                <p className="text-xs text-gray-600 dark:text-gray-400">WAF Protection</p>
              </div>
            </div>
          )}

          {isCollapsed && (
            <div className="mx-auto">
              <Logo size="md" variant="sidebar" />
            </div>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`hover:bg-white/20 dark:hover:bg-gray-800/50 rounded-full ${isCollapsed ? 'absolute top-6 right-2' : ''}`}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.path)}
              className={`w-full flex items-center space-x-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
                isActive
                  ? 'bg-gradient-to-r from-blue-500/20 to-purple-500/20 text-blue-600 dark:text-blue-400 shadow-lg backdrop-blur-sm'
                  : 'hover:bg-white/10 dark:hover:bg-gray-800/30 text-gray-700 dark:text-gray-300'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'} group-hover:scale-110 transition-transform duration-200`} />
              {!isCollapsed && (
                <span className="font-medium">{item.label}</span>
              )}
              
              {isActive && (
                <div className="absolute right-0 w-1 h-8 bg-gradient-to-b from-blue-500 to-purple-600 rounded-l-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      {!isCollapsed && (
        <div className="absolute bottom-4 left-4 right-4">
          <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm rounded-xl p-4 border border-green-500/30">
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-green-600 dark:text-green-400">System Status</span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">All systems operational</p>
          </div>
        </div>
      )}
    </div>
  );
}