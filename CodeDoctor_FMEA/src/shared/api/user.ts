export interface UserProfile {
  id: number;
  username: string;
  name: string;
  level: 'Guest' | 'User' | 'Admin';
  email: string;
  avatar: string | null;
  lastLogin: string;
}

export interface UserProfileResponse {
  success: boolean;
  data: UserProfile;
}

export const getUserProfile = async (): Promise<UserProfileResponse> => {
  const response = await fetch('/api/user/profile', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    }
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch user profile');
  }
  
  return response.json();
}; 