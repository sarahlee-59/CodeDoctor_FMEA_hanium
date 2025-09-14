export interface Notification {
  id: number;
  userId: number; // 사용자 ID 추가
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isRead: boolean;
  createdAt: string;
  readAt?: string; // 읽은 시간 추가
}

export interface NotificationsResponse {
  success: boolean;
  data: Notification[];
  message?: string;
}

export interface NotificationCountResponse {
  success: boolean;
  data: {
    unreadCount: number;
    totalCount: number;
  };
  message?: string;
}

// 사용자별 알림 목록 조회
export const getNotifications = async (userId?: number): Promise<NotificationsResponse> => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Authentication required');
  }

  const url = userId 
    ? `/api/notifications?userId=${userId}`
    : '/api/notifications';

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch notifications');
  }
  
  return response.json();
};

// 사용자별 읽지 않은 알림 개수 조회
export const getNotificationCount = async (userId?: number): Promise<NotificationCountResponse> => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Authentication required');
  }

  const url = userId 
    ? `/api/notifications/count?userId=${userId}`
    : '/api/notifications/count';

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch notification count');
  }
  
  return response.json();
};

// 알림 읽음 처리
export const markNotificationAsRead = async (notificationId: number, userId: number): Promise<{ success: boolean; message?: string }> => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Authentication required');
  }

  const response = await fetch(`/api/notifications/${notificationId}/read`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ userId })
  });
  
  if (!response.ok) {
    throw new Error('Failed to mark notification as read');
  }
  
  return response.json();
};

// 모든 알림 읽음 처리
export const markAllNotificationsAsRead = async (userId: number): Promise<{ success: boolean; message?: string }> => {
  const token = localStorage.getItem('authToken');
  if (!token) {
    throw new Error('Authentication required');
  }

  const response = await fetch(`/api/notifications/read-all`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ userId })
  });
  
  if (!response.ok) {
    throw new Error('Failed to mark all notifications as read');
  }
  
  return response.json();
}; 