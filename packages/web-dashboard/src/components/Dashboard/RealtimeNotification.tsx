/**
 * @file RealtimeNotification.tsx
 * @description Toast notification component for real-time security alerts
 * 
 * Shows animated notifications when new security events are detected
 */

import { useEffect, useState } from 'react';
import { AlertTriangle, X, Shield } from 'lucide-react';
import { SecurityEvent } from '../../services/realtime-service';

interface NotificationProps {
  event: SecurityEvent;
  onDismiss: () => void;
}

export function RealtimeNotification({ event, onDismiss }: NotificationProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Animate in
    setIsVisible(true);

    // Auto-dismiss after 5 seconds
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onDismiss, 300); // Wait for fade out animation
    }, 5000);

    return () => clearTimeout(timer);
  }, [onDismiss]);

  const getSeverityStyles = () => {
    switch (event.severity) {
      case 'critical':
        return 'border-red-500/50 bg-red-500/10';
      case 'high':
        return 'border-orange-500/50 bg-orange-500/10';
      case 'medium':
        return 'border-yellow-500/50 bg-yellow-500/10';
      case 'low':
        return 'border-blue-500/50 bg-blue-500/10';
      default:
        return 'border-gray-500/50 bg-gray-500/10';
    }
  };

  const getSeverityIcon = () => {
    if (event.blocked) {
      return <Shield className="h-5 w-5 text-green-500" />;
    }
    return <AlertTriangle className="h-5 w-5 text-red-500" />;
  };

  return (
    <div
      className={`
        fixed top-24 right-4 z-50 max-w-sm w-full
        transform transition-all duration-300 ease-in-out
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}
      `}
    >
      <div
        className={`
          ${getSeverityStyles()}
          backdrop-blur-xl border rounded-xl p-4 shadow-2xl
          flex items-start space-x-3
        `}
      >
        <div className="flex-shrink-0 mt-0.5">
          {getSeverityIcon()}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {event.blocked ? 'Attack Blocked' : 'Attack Detected'}
            </p>
            <span className={`
              text-xs px-2 py-0.5 rounded-full font-medium
              ${event.severity === 'critical' ? 'bg-red-500/20 text-red-600 dark:text-red-400' : ''}
              ${event.severity === 'high' ? 'bg-orange-500/20 text-orange-600 dark:text-orange-400' : ''}
              ${event.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400' : ''}
              ${event.severity === 'low' ? 'bg-blue-500/20 text-blue-600 dark:text-blue-400' : ''}
            `}>
              {event.severity.toUpperCase()}
            </span>
          </div>
          
          <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
            {event.type}
          </p>
          
          <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>IP Address:</span>
              <span className="font-mono">{event.ip}</span>
            </div>
            {event.ruleId && (
              <div className="flex items-center justify-between">
                <span>Rule:</span>
                <span className="font-mono text-xs">{event.ruleId}</span>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            setIsVisible(false);
            setTimeout(onDismiss, 300);
          }}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * Notification Container - Manages multiple notifications
 */
interface NotificationContainerProps {
  events: SecurityEvent[];
}

export function NotificationContainer({ events }: NotificationContainerProps) {
  const [activeNotifications, setActiveNotifications] = useState<SecurityEvent[]>([]);

  useEffect(() => {
    // Add new events to active notifications (show only last 3)
    if (events.length > 0) {
      const latestEvent = events[0];
      setActiveNotifications(prev => {
        // Check if this event is already showing
        if (prev.some(e => e.id === latestEvent.id)) {
          return prev;
        }
        // Add new event and keep only last 3
        return [latestEvent, ...prev].slice(0, 3);
      });
    }
  }, [events]);

  const dismissNotification = (id: string) => {
    setActiveNotifications(prev => prev.filter(e => e.id !== id));
  };

  return (
    <>
      {activeNotifications.map((event, index) => (
        <div
          key={event.id}
          style={{ top: `${6 + index * 7}rem` }}
          className="fixed right-4 z-50"
        >
          <RealtimeNotification
            event={event}
            onDismiss={() => dismissNotification(event.id)}
          />
        </div>
      ))}
    </>
  );
}
