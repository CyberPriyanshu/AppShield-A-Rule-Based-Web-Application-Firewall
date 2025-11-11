// NOTE: Notifications dropdown mounted via portal to avoid being hidden by dashboard content

import { Search, Bell, Moon, Sun, Menu, X, AlertTriangle, Shield, Activity, Clock } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { UserMenu } from './UserMenu';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactDOM from 'react-dom';

interface TopNavProps {
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  toggleSidebar: () => void;
}

interface Notification {
  id: string;
  type: 'security' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export function TopNav({ isDarkMode, setIsDarkMode, toggleSidebar }: TopNavProps) {
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'security',
      title: 'High Risk Attack Detected',
      message: 'SQL injection attempt blocked from IP 192.168.1.100',
      timestamp: '2 minutes ago',
      isRead: false
    },
    {
      id: '2',
      type: 'warning',
      title: 'Rate Limit Exceeded',
      message: 'Multiple failed login attempts detected',
      timestamp: '5 minutes ago',
      isRead: false
    },
    {
      id: '3',
      type: 'info',
      title: 'System Update Available',
      message: 'WAF rules updated to version 2.1.4',
      timestamp: '1 hour ago',
      isRead: false
    }
  ]);

  // Search data
  const searchData = [
    { type: 'page', title: 'Dashboard', description: 'Main overview and analytics', path: '/dashboard', category: 'Navigation' },
    { type: 'page', title: 'Logs', description: 'View security logs and events', path: '/logs', category: 'Navigation' },
    { type: 'page', title: 'Rules', description: 'Manage WAF rules and policies', path: '/rules', category: 'Navigation' },
    { type: 'page', title: 'Settings', description: 'System configuration and preferences', path: '/settings', category: 'Navigation' },
    { type: 'page', title: 'Help', description: 'Documentation and support', path: '/help', category: 'Navigation' },
    { type: 'page', title: 'Profile', description: 'User profile and account settings', path: '/profile', category: 'Navigation' },
    { type: 'page', title: 'Notifications', description: 'View all notifications and alerts', path: '/notifications', category: 'Navigation' },
    { type: 'feature', title: 'SQL Injection Protection', description: 'Advanced SQL injection detection and blocking', path: '/rules', category: 'Security' },
    { type: 'feature', title: 'XSS Protection', description: 'Cross-site scripting attack prevention', path: '/rules', category: 'Security' },
    { type: 'feature', title: 'Rate Limiting', description: 'Configure request rate limits', path: '/settings', category: 'Security' },
    { type: 'feature', title: 'IP Blocking', description: 'Manage blocked IP addresses', path: '/rules', category: 'Security' },
    { type: 'feature', title: 'Attack Monitoring', description: 'Real-time attack detection and alerts', path: '/dashboard', category: 'Monitoring' },
    { type: 'feature', title: 'System Status', description: 'Monitor system health and performance', path: '/dashboard', category: 'Monitoring' },
    { type: 'setting', title: 'Dark Mode', description: 'Toggle between light and dark themes', path: '/settings', category: 'Appearance' },
    { type: 'setting', title: 'Notification Preferences', description: 'Configure notification settings', path: '/settings', category: 'Notifications' },
    { type: 'setting', title: 'Security Policies', description: 'Manage security rule configurations', path: '/settings', category: 'Security' },
    { type: 'log', title: 'Security Events', description: 'View recent security incidents', path: '/logs', category: 'Logs' },
    { type: 'log', title: 'System Logs', description: 'View system operation logs', path: '/logs', category: 'Logs' },
    { type: 'log', title: 'Error Logs', description: 'View application error logs', path: '/logs', category: 'Logs' }
  ];

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Search functionality
  const filteredSearchResults = searchData.filter(item =>
    searchTerm.trim() !== '' && (
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())
    )
  ).slice(0, 8); // Limit to 8 results

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    setShowSearchResults(value.trim() !== '');
  };

  const handleSearchResultClick = (path: string) => {
    navigate(path);
    setSearchTerm('');
    setShowSearchResults(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchTerm('');
      setShowSearchResults(false);
    } else if (e.key === 'Enter' && filteredSearchResults.length > 0) {
      handleSearchResultClick(filteredSearchResults[0].path);
    }
  };

  const getSearchIcon = (type: string) => {
    switch (type) {
      case 'page': return '📄';
      case 'feature': return '⚡';
      case 'setting': return '⚙️';
      case 'log': return '📝';
      default: return '🔍';
    }
  };

  // Close notifications and search when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };

    if (showNotifications || showSearchResults) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications, showSearchResults]);

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
  };

  const handleViewAllNotifications = () => {
    setShowNotifications(false); // Close the dropdown
    navigate('/notifications'); // Navigate to dedicated notifications page
  };

  const getNotificationsPanelPosition = () => {
    if (!bellButtonRef.current) return { top: 0, right: 0 };
    
    const rect = bellButtonRef.current.getBoundingClientRect();
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    
    return {
      top: rect.bottom + scrollY + 8, // 8px gap below button
      right: window.innerWidth - rect.right, // Align right edge with button
    };
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'security':
        return <Shield className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case 'info':
        return <Activity className="h-4 w-4 text-blue-500" />;
      case 'success':
        return <Shield className="h-4 w-4 text-green-500" />;
    }
  };
  return (
    <header className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border-b border-white/20 dark:border-gray-800/50 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Menu Toggle */}
        <Button
          variant="ghost" 
          size="sm"
          onClick={toggleSidebar}
          className="lg:hidden bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 backdrop-blur-sm hover:bg-white/30 dark:hover:bg-gray-800/40 mr-4"
        >
          <Menu className="h-4 w-4" />
        </Button>

        {/* Search */}
        <div className="flex-1 max-w-md relative" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            type="text"
            placeholder="Search logs, rules, settings..."
            value={searchTerm}
            onChange={handleSearchChange}
            onKeyDown={handleSearchKeyDown}
            className="pl-10 bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 backdrop-blur-sm focus:bg-white/30 dark:focus:bg-gray-800/40 transition-all duration-200"
          />
          
          {/* Search Results Dropdown */}
          {showSearchResults && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border border-white/30 dark:border-gray-700/50 rounded-xl shadow-2xl z-50 max-h-96 overflow-y-auto">
              {filteredSearchResults.length > 0 ? (
                <>
                  <div className="p-3 border-b border-gray-200/50 dark:border-gray-700/50">
                    <div className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                      Search Results ({filteredSearchResults.length})
                    </div>
                  </div>
                  <div className="py-2">
                    {filteredSearchResults.map((result, index) => (
                      <button
                        key={`${result.type}-${result.title}-${index}`}
                        onClick={() => handleSearchResultClick(result.path)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-100/50 dark:hover:bg-gray-700/50 transition-colors duration-150 flex items-start space-x-3 group"
                      >
                        <span className="text-lg mt-0.5 group-hover:scale-110 transition-transform duration-150">
                          {getSearchIcon(result.type)}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-150">
                            {result.title}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 line-clamp-1">
                            {result.description}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-500 mt-1 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full inline-block">
                            {result.category}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-6 text-center">
                  <Search className="h-8 w-8 mx-auto mb-3 text-gray-400 opacity-50" />
                  <div className="text-gray-600 dark:text-gray-400 font-medium mb-1">
                    No results found
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-500">
                    Try different keywords or check spelling
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-4">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="hover:bg-white/20 dark:hover:bg-gray-800/50 rounded-full p-2 text-gray-300"
          >
            {isDarkMode ? (
              <Sun className="h-5 w-5 text-yellow-500" />
            ) : (
              <Moon className="h-5 w-5 text-blue-400" />
            )}
          </Button>

          {/* Notifications */}
          <div className="relative">
            <Button
              ref={bellButtonRef}
              variant="ghost"
              size="sm"
              onClick={handleNotificationClick}
              className="hover:bg-white/20 dark:hover:bg-gray-800/50 rounded-full p-2 relative"
            >
              <Bell className="h-5 w-5 text-gray-300" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-500 text-white text-xs min-w-5 h-5 flex items-center justify-center rounded-full border-2 border-gray-800">
                  {unreadCount}
                </Badge>
              )}
            </Button>

            {/* Notifications Panel */}
            {showNotifications && typeof document !== 'undefined' && ReactDOM.createPortal(
              (() => {
                const position = getNotificationsPanelPosition();
                return (
                  <div 
                    ref={notificationRef}
                    className="fixed w-96 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-xl shadow-2xl z-[9999]"
                    style={{
                      top: `${position.top}px`,
                      right: `${position.right}px`,
                    }}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-white/20 dark:border-gray-800/50">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Notifications
                      </h3>
                      <div className="flex items-center space-x-2">
                        {unreadCount > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={markAllAsRead}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                          >
                            Mark all read
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowNotifications(false)}
                          className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Notifications List */}
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                          <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                          <p>No notifications</p>
                        </div>
                      ) : (
                        <div className="p-2">
                          {notifications.map((notification) => (
                            <div
                              key={notification.id}
                              onClick={() => markAsRead(notification.id)}
                              className={`p-3 rounded-lg mb-2 cursor-pointer transition-all duration-200 ${
                                notification.isRead
                                  ? 'bg-gray-50/50 dark:bg-gray-800/30'
                                  : 'bg-blue-50/70 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-800/50'
                              } hover:bg-white/70 dark:hover:bg-gray-800/50`}
                            >
                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 mt-1">
                                  {getNotificationIcon(notification.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between">
                                    <p className={`text-sm font-medium ${
                                      notification.isRead 
                                        ? 'text-gray-700 dark:text-gray-300' 
                                        : 'text-gray-900 dark:text-white'
                                    }`}>
                                      {notification.title}
                                    </p>
                                    {!notification.isRead && (
                                      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 ml-2 mt-1"></div>
                                    )}
                                  </div>
                                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                    {notification.message}
                                  </p>
                                  <div className="flex items-center mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    <Clock className="h-3 w-3 mr-1" />
                                    {notification.timestamp}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="p-3 border-t border-white/20 dark:border-gray-800/50">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleViewAllNotifications}
                        className="w-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                      >
                        View All Notifications
                      </Button>
                    </div>
                  </div>
                );
              })(),
              document.body
            )}
          </div>

          {/* User Menu */}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}