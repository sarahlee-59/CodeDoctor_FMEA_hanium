import { useQuery } from '@tanstack/react-query';
import { getNotifications, getNotificationCount } from '../api/notifications';
import { useNotificationStore } from '../stores/notificationStore';

export const useNotifications = () => {
  const { setNotifications, setLoading, setError } = useNotificationStore();

  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      setLoading(true);
      try {
        const response = await getNotifications();
        if (response.success) {
          setNotifications(response.data);
          return response.data;
        } else {
          throw new Error('Failed to fetch notifications');
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    enabled: false, // 자동 호출 비활성화
    staleTime: 30 * 1000, // 30초
    cacheTime: 2 * 60 * 1000, // 2분
    refetchInterval: false, // 자동 갱신 비활성화
  });
};

export const useNotificationCount = () => {
  const { setUnreadCount } = useNotificationStore();

  return useQuery({
    queryKey: ['notifications', 'count'],
    queryFn: async () => {
      try {
        const response = await getNotificationCount();
        if (response.success) {
          setUnreadCount(response.data.unreadCount);
          return response.data.unreadCount;
        } else {
          throw new Error('Failed to fetch notification count');
        }
      } catch (error) {
        throw error;
      }
    },
    enabled: false, // 자동 호출 비활성화
    staleTime: 10 * 1000, // 10초
    cacheTime: 1 * 60 * 1000, // 1분
    refetchInterval: false, // 자동 갱신 비활성화
  });
}; 