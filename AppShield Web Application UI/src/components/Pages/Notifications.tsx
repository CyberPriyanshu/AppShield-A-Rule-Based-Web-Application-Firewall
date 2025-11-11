import { useState } from 'react';

export default function Notifications() {
  const [filter, setFilter] = useState('All');

  const notifications = [
    {
      id: 1,
      type: 'security',
      title: 'High Risk Attack Detected',
      description: 'SQL injection attempt blocked from IP 192.168.1.100',
      details: 'A SQL injection attack was detected and automatically blocked by the WAF. The request attempted to inject malicious SQL code into the user authentication form. Security score: 95/100 threat level.',
      time: '2 minutes ago',
      severity: 'high',
      icon: '🔴',
      read: false
    },
    {
      id: 2,
      type: 'warning',
      title: 'Rate Limit Exceeded',
      description: 'Multiple failed login attempts detected',
      details: 'User account "admin@example.com" has exceeded the maximum number of failed login attempts (5) within a 15-minute window. Account has been temporarily locked for security.',
      time: '5 minutes ago',
      severity: 'medium',
      icon: '⚠️',
      read: false
    },
    {
      id: 3,
      type: 'info',
      title: 'System Update Available',
      description: 'WAF rules updated to version 2.1.4',
      details: 'New WAF rules package available with enhanced protection against zero-day vulnerabilities. Update includes 47 new signatures and improved machine learning models.',
      time: '1 hour ago',
      severity: 'info',
      icon: '⚡',
      read: false
    },
    {
      id: 4,
      type: 'success',
      title: 'Backup Completed Successfully',
      description: 'Daily backup completed at 02:00 AM',
      details: 'Automated backup of all system configurations, rules, and logs completed successfully. Backup size: 2.4 GB. Stored in secure cloud storage with encryption.',
      time: '6 hours ago',
      severity: 'success',
      icon: '✅',
      read: true
    },
    {
      id: 5,
      type: 'security',
      title: 'Suspicious Traffic Detected',
      description: 'Unusual traffic pattern from multiple IPs',
      details: 'Coordinated attack detected from 15 different IP addresses. Pattern suggests botnet activity. All requests were blocked and IPs added to blacklist automatically.',
      time: '8 hours ago',
      severity: 'high',
      icon: '🔴',
      read: true
    },
    {
      id: 6,
      type: 'warning',
      title: 'SSL Certificate Expiring Soon',
      description: 'Certificate expires in 7 days',
      details: 'SSL certificate for domain "api.appshield.com" expires on September 30, 2025. Please renew the certificate to avoid service disruption.',
      time: '1 day ago',
      severity: 'medium',
      icon: '⚠️',
      read: true
    }
  ];

  const filteredNotifications = filter === 'All' 
    ? notifications 
    : filter === 'Unread' 
      ? notifications.filter(n => !n.read)
      : filter === 'Security'
        ? notifications.filter(n => n.type === 'security')
        : filter === 'Warnings'
          ? notifications.filter(n => n.type === 'warning')
          : filter === 'Success'
            ? notifications.filter(n => n.type === 'success')
            : notifications.filter(n => n.type === 'info');

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Back to Dashboard */}
      <div className="flex items-center justify-between">
        <button className="flex items-center text-blue-300 hover:text-white transition-colors">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Dashboard
        </button>
        <button className="text-blue-300 hover:text-white transition-colors">
          Mark All Read ({unreadCount})
        </button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center">
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-blue-600 rounded-xl flex items-center justify-center text-white text-xl mr-4">
              🔔
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Notifications</h1>
              <p className="text-blue-300">Stay updated with your security alerts and system updates</p>
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-white">6</div>
          <div className="text-blue-300">Total Notifications</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <svg className="absolute left-3 top-3 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search notifications..."
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>
        <div className="flex space-x-2">
          {['All', 'Unread', 'Security', 'Warnings', 'Info', 'Success'].map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === filterOption
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/5 text-blue-300 hover:bg-white/10'
              }`}
            >
              {filterOption}
              {filterOption === 'Unread' && unreadCount > 0 && (
                <span className="ml-1 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.map((notification) => (
          <div
            key={notification.id}
            className={`bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-colors ${
              !notification.read ? 'ring-2 ring-blue-500/20' : ''
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                <div className="text-2xl">{notification.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <h3 className="font-semibold text-white">{notification.title}</h3>
                    {!notification.read && (
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    )}
                  </div>
                  <p className="text-blue-300 mb-2">{notification.description}</p>
                  <p className="text-gray-400 text-sm mb-3">{notification.details}</p>
                  <div className="flex items-center space-x-4 text-sm">
                    <span className="text-blue-400">⏰ {notification.time}</span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      notification.severity === 'high' ? 'bg-red-500/20 text-red-400' :
                      notification.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                      notification.severity === 'success' ? 'bg-green-500/20 text-green-400' :
                      'bg-blue-500/20 text-blue-400'
                    }`}>
                      {notification.severity === 'high' ? 'High Priority' :
                       notification.severity === 'medium' ? 'Medium Priority' :
                       notification.severity === 'success' ? 'Success' : 'Info'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <button className="text-blue-300 hover:text-white transition-colors">
                  Mark Read
                </button>
                <button className="text-red-400 hover:text-red-300 transition-colors">
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* View All Link */}
      <div className="text-center">
        <button className="text-blue-400 hover:text-blue-300 transition-colors">
          View All Notifications
        </button>
      </div>
    </div>
  );
}