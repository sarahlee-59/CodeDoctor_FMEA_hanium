import { useQuery } from '@tanstack/react-query';

// 사용자 프로필 조회 API
const fetchUserProfile = async () => {
  const token = localStorage.getItem('authToken');
  
  if (!token) {
    throw new Error('Authentication required');
  }

  const response = await fetch('/api/user/profile', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user profile');
  }

  const data = await response.json();
  return data.data;
};

export const useUser = () => {
  return useQuery({
    queryKey: ['user', 'profile'],
    queryFn: fetchUserProfile,
    enabled: !!localStorage.getItem('authToken'),
    staleTime: 5 * 60 * 1000, // 5분
    cacheTime: 10 * 60 * 1000, // 10분
  });
}; 