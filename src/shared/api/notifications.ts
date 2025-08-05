export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  success: boolean;
  data: Notification[];
}

export interface NotificationCountResponse {
  success: boolean;
  data: {
    unreadCount: number;
  };
}

export const getNotifications = async (): Promise<NotificationsResponse> => {
  const response = await fetch('/api/notifications', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch notifications');
  }
  
  return response.json();
};

export const getNotificationCount = async (): Promise<NotificationCountResponse> => {
  const response = await fetch('/api/notifications/count', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch notification count');
  }
  
  return response.json();
}; 