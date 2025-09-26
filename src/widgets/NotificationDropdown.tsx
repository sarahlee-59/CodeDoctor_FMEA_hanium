import React from 'react';
import { 
  FiBell, 
  FiInfo, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiAlertCircle 
} from 'react-icons/fi';
import { useNotifications, useMarkNotificationAsRead, useMarkAllNotificationsAsRead } from '../shared/hooks/useNotifications';
import { useNotificationStore } from '../shared/stores/notificationStore';
import { useUserStore } from '../shared/stores/userStore';
import { type Notification } from '../shared/api/notifications';

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ isOpen, onClose: _onClose, isClosing = false }) => {
  const { user } = useUserStore();
  const { notifications, isLoading, error } = useNotificationStore();
  const { refetch } = useNotifications(user?.id);
  const { markAsRead } = useMarkNotificationAsRead();
  const { markAllAsRead } = useMarkAllNotificationsAsRead();

  const handleNotificationClick = async (notification: Notification) => {
    try {
      // 알림을 읽음 처리
      if (!notification.isRead) {
        await markAsRead(notification.id);
      }
      
      // 알림 클릭 시 처리 로직
      console.log('Notification clicked:', notification);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'info':
        return <FiInfo className="w-4 h-4 text-blue-500" />;
      case 'warning':
        return <FiAlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'success':
        return <FiCheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <FiAlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div 
      className={`absolute right-0 mt-3 w-80 bg-slate-800 rounded-lg shadow-xl z-50 border border-slate-600 transform origin-top-right ${
        isClosing ? 'animate-fadeOutScale' : ''
      }`}
      style={{
        animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
      }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-600">
        <div className="flex items-center gap-2">
          <FiBell className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Notifications</h3>
        </div>
        <button
          onClick={() => refetch()}
          className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* 알림 목록 */}
      <div className="max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 text-center text-gray-400">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-2 text-sm">Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="p-4 text-center text-red-400">
            <p className="text-sm">Failed to load notifications.</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <FiBell className="w-12 h-12 mx-auto mb-3 text-gray-500" />
            <p className="text-sm">No notifications</p>
          </div>
        ) : (
          <div>
            {notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`p-4 border-b border-slate-600 hover:bg-slate-700 cursor-pointer transition-colors ${
                  !notification.isRead ? 'bg-slate-700' : ''
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${
                      !notification.isRead ? 'text-white' : 'text-gray-300'
                    }`}>
                      {notification.title}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      {formatDate(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.isRead && (
                    <div className="flex-shrink-0">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 푸터 */}
      {notifications.length > 0 && (
        <div className="p-3 border-t border-slate-600">
          <button
            onClick={handleMarkAllAsRead}
            className="w-full text-xs text-blue-400 hover:text-blue-300 text-center transition-colors"
          >
            Mark all as read
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown; 