import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ArrowLeft, Shield, AlertTriangle, Activity, Clock, CheckCircle, X, Search, Filter } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface Notification {
  id: string;
  type: 'security' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  details?: string;
}

export function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      type: 'security',
      title: 'High Risk Attack Detected',
      message: 'SQL injection attempt blocked from IP 192.168.1.100',
      timestamp: '2 minutes ago',
      isRead: false,
      details: 'A SQL injection attack was detected and automatically blocked by the WAF. The request attempted to inject malicious SQL code into the user authentication form. Security score: 95/100 threat level.'
    },
    {
      id: '2',
      type: 'warning',
      title: 'Rate Limit Exceeded',
      message: 'Multiple failed login attempts detected',
      timestamp: '5 minutes ago',
      isRead: false,
      details: 'User account "admin@example.com" has exceeded the maximum number of failed login attempts (5) within a 15-minute window. Account has been temporarily locked for security.'
    },
    {
      id: '3',
      type: 'info',
      title: 'System Update Available',
      message: 'WAF rules updated to version 2.1.4',
      timestamp: '1 hour ago',
      isRead: false,
      details: 'New WAF rules package available with enhanced protection against zero-day vulnerabilities. Update includes 47 new signatures and improved machine learning models.'
    },
    {
      id: '4',
      type: 'success',
      title: 'Backup Completed Successfully',
      message: 'Daily backup completed at 02:00 AM',
      timestamp: '6 hours ago',
      isRead: true,
      details: 'Automated backup of all system configurations, rules, and logs completed successfully. Backup size: 2.4 GB. Stored in secure cloud storage with encryption.'
    },
    {
      id: '5',
      type: 'security',
      title: 'Suspicious Traffic Detected',
      message: 'Unusual traffic pattern from multiple IPs',
      timestamp: '8 hours ago',
      isRead: true,
      details: 'Coordinated attack detected from 15 different IP addresses. Pattern suggests botnet activity. All requests were blocked and IPs added to blacklist automatically.'
    },
    {
      id: '6',
      type: 'warning',
      title: 'SSL Certificate Expiring Soon',
      message: 'Certificate expires in 7 days',
      timestamp: '1 day ago',
      isRead: true,
      details: 'SSL certificate for domain "api.appshield.com" expires on September 30, 2025. Please renew the certificate to avoid service disruption.'
    }
  ]);

  const [filter, setFilter] = useState<'all' | 'unread' | 'security' | 'warning' | 'info' | 'success'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'security':
        return <Shield className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'info':
        return <Activity className="h-5 w-5 text-blue-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    const matchesFilter = filter === 'all' || 
                         (filter === 'unread' && !notification.isRead) ||
                         notification.type === filter;
    
    const matchesSearch = notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.message.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900 dark:to-purple-900" data-testid="notifications-page">
      {/* Glassmorphism Background */}
      <div className="fixed inset-0 bg-white/20 dark:bg-black/20 backdrop-blur-3xl -z-10" />
      
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-200 mr-4"
              aria-label="Back to dashboard"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Back to Dashboard
            </button>
          </div>
          
          <div className="flex items-center space-x-4">
            {unreadCount > 0 && (
              <Button
                onClick={markAllAsRead}
                variant="outline"
                size="sm"
                className="bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 backdrop-blur-sm hover:bg-white/30 dark:hover:bg-gray-800/40"
              >
                Mark All Read ({unreadCount})
              </Button>
            )}
          </div>
        </div>

        {/* Title and Stats */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl p-8 shadow-2xl mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mr-4">
                <Bell className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  Notifications
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Stay updated with your security alerts and system updates
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {notifications.length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Total Notifications
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl p-6 shadow-2xl mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search notifications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 backdrop-blur-sm focus:bg-white/30 dark:focus:bg-gray-800/40 transition-all duration-200"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All', icon: Filter },
                { key: 'unread', label: 'Unread', icon: Bell },
                { key: 'security', label: 'Security', icon: Shield },
                { key: 'warning', label: 'Warnings', icon: AlertTriangle },
                { key: 'info', label: 'Info', icon: Activity },
                { key: 'success', label: 'Success', icon: CheckCircle }
              ].map(({ key, label, icon: Icon }) => (
                <Button
                  key={key}
                  onClick={() => setFilter(key as any)}
                  variant={filter === key ? "default" : "outline"}
                  size="sm"
                  className={`${
                    filter === key
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-white/20 dark:bg-gray-800/30 border-white/30 dark:border-gray-700/50 backdrop-blur-sm hover:bg-white/30 dark:hover:bg-gray-800/40'
                  } transition-all duration-200`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {label}
                  {key === 'unread' && unreadCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white text-xs rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-4">
          {filteredNotifications.length === 0 ? (
            <div className="bg-white/10 dark:bg-black/10 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl p-12 shadow-2xl text-center">
              <Bell className="h-12 w-12 mx-auto mb-4 text-gray-400 opacity-50" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No notifications found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {searchTerm || filter !== 'all' 
                  ? 'Try adjusting your search or filter criteria.' 
                  : 'You\'re all caught up! New notifications will appear here.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-white/10 dark:bg-black/10 backdrop-blur-xl border border-white/20 dark:border-gray-800/50 rounded-2xl p-6 shadow-2xl transition-all duration-200 ${
                  notification.isRead 
                    ? 'opacity-75' 
                    : 'bg-blue-50/10 dark:bg-blue-900/10 border-blue-200/30 dark:border-blue-800/30'
                } hover:bg-white/20 dark:hover:bg-black/20`}
              >
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className={`text-lg font-semibold ${
                            notification.isRead 
                              ? 'text-gray-700 dark:text-gray-300' 
                              : 'text-gray-900 dark:text-white'
                          }`}>
                            {notification.title}
                          </h3>
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                        
                        <p className="text-gray-600 dark:text-gray-400 mb-2">
                          {notification.message}
                        </p>
                        
                        {notification.details && (
                          <p className="text-sm text-gray-500 dark:text-gray-500 mb-3 leading-relaxed">
                            {notification.details}
                          </p>
                        )}
                        
                        <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                          <Clock className="h-4 w-4 mr-1" />
                          {notification.timestamp}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        {!notification.isRead && (
                          <Button
                            onClick={() => markAsRead(notification.id)}
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                          >
                            Mark Read
                          </Button>
                        )}
                        
                        <Button
                          onClick={() => deleteNotification(notification.id)}
                          variant="ghost"
                          size="sm"
                          className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}