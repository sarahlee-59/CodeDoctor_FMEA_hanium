// 사용자 Mockup 데이터
export const mockUsers = [
  {
    id: 1,
    username: 'superadmin',
    name: 'Super Admin',
    role: 'admin',
    email: 'superadmin@safert.com'
  }
];

// 사용자별 알림 Mockup 데이터 - 제거됨
export const mockNotifications = {};

// 사용자별 읽지 않은 알림 개수
export const getUnreadCount = (_userId: number): number => {
  return 0;
};

// 사용자별 전체 알림 개수
export const getTotalCount = (_userId: number): number => {
  return 0;
}; 