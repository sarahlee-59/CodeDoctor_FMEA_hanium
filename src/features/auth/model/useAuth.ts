import { useQueryClient } from '@tanstack/react-query';
import { loginUser } from '../../../shared/api/auth';
import { type LoginRequest } from '../../../shared/api/auth';
import { useUserStore } from '../../../shared/stores/userStore';
import { type UserProfile } from '../../../shared/api/user';

export function useAuth() {
  const queryClient = useQueryClient();
  const { setUser } = useUserStore();

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const loginData: LoginRequest = {
        username,
        password
      };

      const response = await loginUser(loginData);

      if (response.success && response.data) {
        // 🎯 3초 로딩 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 토큰을 localStorage에 저장
        localStorage.setItem('authToken', response.data.token);
        
        // 사용자 정보를 Zustand store에 저장
        const userProfile: UserProfile = {
          id: response.data.user.id,
          username: response.data.user.username,
          name: response.data.user.name,
          level: response.data.user.role === 'admin' ? 'Admin' : 'User',
          email: response.data.user.username + '@codedoctor.com', // 임시 이메일
          avatar: null,
          lastLogin: new Date().toISOString()
        };
        
        setUser(userProfile);

        // TanStack Query cache에 사용자 정보 저장
        queryClient.setQueryData(['user', 'profile'], userProfile);
        
        // 🎯 사용자별 알림 초기화
        // 이전 사용자의 알림 캐시 정리
        queryClient.removeQueries({ queryKey: ['notifications'] });
        queryClient.removeQueries({ queryKey: ['notifications', 'count'] });
        
        // 새 사용자의 알림 캐시 초기화
        queryClient.setQueryData(['notifications', userProfile.id], []);
        queryClient.setQueryData(['notifications', 'count', userProfile.id], 0);
        
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    // localStorage 정리
    localStorage.removeItem('authToken');
    
    // Zustand store 정리
    setUser(undefined as any);
    
    // TanStack Query cache 정리 (모든 사용자별 알림 캐시 포함)
    queryClient.removeQueries({ queryKey: ['user', 'profile'] });
    queryClient.removeQueries({ queryKey: ['notifications'] });
    queryClient.removeQueries({ queryKey: ['notifications', 'count'] });
  };

  return {
    login,
    logout
  };
} 