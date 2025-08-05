import { useQuery } from '@tanstack/react-query';
import { getUserProfile } from '../api/user';
import { useUserStore } from '../stores/userStore';
import { type UserProfile } from '../api/user';

export const useUser = () => {
  const { user, setUser } = useUserStore();
  
  // 로그인 상태 확인 (토큰 존재 여부)
  const isLoggedIn = !!localStorage.getItem('authToken');

  return useQuery({
    queryKey: ['user', 'profile'],
    queryFn: async () => {
      try {
        const response = await getUserProfile();
        if (response.success) {
          setUser(response.data);
          return response.data;
        } else {
          throw new Error('Failed to fetch user profile');
        }
      } catch (error) {
        throw error;
      }
    },
    enabled: isLoggedIn, // 로그인된 경우에만 API 호출
    staleTime: 5 * 60 * 1000, // 5분
    cacheTime: 10 * 60 * 1000, // 10분
    retry: 1,
    // 초기 데이터로 store의 user 정보 사용
    initialData: user,
  });
}; 