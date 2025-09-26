import { useQuery } from '@tanstack/react-query';
import { getNotifications, getNotificationCount, markNotificationAsRead, markAllNotificationsAsRead } from '../api/notifications';
import { useNotificationStore } from '../stores/notificationStore';
import { useUserStore } from '../stores/userStore';

export const useNotifications = (userId?: number) => {
  const { setNotifications, setLoading, setError } = useNotificationStore();
  const { user } = useUserStore();
  // const queryClient = useQueryClient();

  // 사용자 ID가 없으면 현재 로그인한 사용자 ID 사용
  const currentUserId = userId || user?.id;

  return useQuery({
    queryKey: ['notifications', currentUserId],
    queryFn: async () => {
      if (!currentUserId) {
        throw new Error('User ID is required');
      }

      setLoading(true);
      try {
        const response = await getNotifications(currentUserId);
        if (response.success) {
          setNotifications(response.data);
          return response.data;
        } else {
          throw new Error(response.message || 'Failed to fetch notifications');
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    enabled: !!currentUserId, // 사용자 ID가 있을 때만 실행
    staleTime: 30 * 1000, // 30초
    gcTime: 2 * 60 * 1000, // 2분
    refetchInterval: false, // 자동 갱신 비활성화
  });
};

export const useNotificationCount = (userId?: number) => {
  const { setUnreadCount } = useNotificationStore();
  const { user } = useUserStore();
  // const queryClient = useQueryClient();

  // 사용자 ID가 없으면 현재 로그인한 사용자 ID 사용
  const currentUserId = userId || user?.id;

  return useQuery({
    queryKey: ['notifications', 'count', currentUserId],
    queryFn: async () => {
      if (!currentUserId) {
        throw new Error('User ID is required');
      }

      try {
        const response = await getNotificationCount(currentUserId);
        if (response.success) {
          setUnreadCount(response.data.unreadCount);
          return response.data.unreadCount;
        } else {
          throw new Error(response.message || 'Failed to fetch notification count');
        }
      } catch (error) {
        throw error;
      }
    },
    enabled: !!currentUserId, // 사용자 ID가 있을 때만 실행
    staleTime: 10 * 1000, // 10초
    gcTime: 1 * 60 * 1000, // 1분
    refetchInterval: false, // 자동 갱신 비활성화
  });
};

// 알림 읽음 처리 훅
export const useMarkNotificationAsRead = () => {
  // const queryClient = useQueryClient();
  const { user } = useUserStore();

  const markAsRead = async (notificationId: number) => {
    if (!user?.id) {
      throw new Error('User ID is required');
    }

    try {
      const response = await markNotificationAsRead(notificationId, user.id);
      if (response.success) {
        // 캐시 무효화하여 알림 목록과 개수 새로고침
        // queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
        // queryClient.invalidateQueries({ queryKey: ['notifications', 'count', user.id] });
        return true;
      } else {
        throw new Error(response.message || 'Failed to mark notification as read');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  };

  return { markAsRead };
};

// 모든 알림 읽음 처리 훅
export const useMarkAllNotificationsAsRead = () => {
  // const queryClient = useQueryClient();
  const { user } = useUserStore();

  const markAllAsRead = async () => {
    if (!user?.id) {
      throw new Error('User ID is required');
    }

    try {
      const response = await markAllNotificationsAsRead(user.id);
      if (response.success) {
        // 캐시 무효화하여 알림 목록과 개수 새로고침
        // queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
        // queryClient.invalidateQueries({ queryKey: ['notifications', 'count', user.id] });
        return true;
      } else {
        throw new Error(response.message || 'Failed to mark all notifications as read');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  };

  return { markAllAsRead };
}; 