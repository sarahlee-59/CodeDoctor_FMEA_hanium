// 사용자 Mockup 데이터
export const mockUsers = [
  {
    id: 1,
    username: 'AAA',
    name: '김철수',
    role: 'admin',
    email: 'aaa@codedoctor.com'
  },
  {
    id: 2,
    username: 'BBB',
    name: '이영희',
    role: 'user',
    email: 'bbb@codedoctor.com'
  },
  {
    id: 3,
    username: 'CCC',
    name: '박민수',
    role: 'user',
    email: 'ccc@codedoctor.com'
  }
];

// 사용자별 알림 Mockup 데이터
export const mockNotifications = {
  1: [ // AAA 사용자 알림
    {
      id: 1,
      userId: 1,
      title: '새로운 Risk가 생성되었습니다',
      message: 'Risk "환자 안전 관리"가 생성되었습니다.',
      type: 'info' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30분 전
      readAt: undefined
    },
    {
      id: 2,
      userId: 1,
      title: '검토 요청이 도착했습니다',
      message: 'Risk "의료장비 점검"에 대한 검토를 요청합니다.',
      type: 'warning' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2시간 전
      readAt: undefined
    },
    {
      id: 3,
      userId: 1,
      title: '시스템 업데이트 완료',
      message: 'FMEA 시스템이 v2.1.0으로 업데이트되었습니다.',
      type: 'success' as const,
      isRead: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1일 전
      readAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString() // 12시간 전에 읽음
    }
  ],
  2: [ // BBB 사용자 알림
    {
      id: 4,
      userId: 2,
      title: 'Risk 수정 알림',
      message: '담당하신 Risk "환자 데이터 보안"이 수정되었습니다.',
      type: 'info' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15분 전
      readAt: undefined
    },
    {
      id: 5,
      userId: 2,
      title: '정기 검토 알림',
      message: '담당 Risk들의 정기 검토가 필요합니다.',
      type: 'warning' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6시간 전
      readAt: undefined
    }
  ],
  3: [ // CCC 사용자 알림
    {
      id: 6,
      userId: 3,
      title: '새로운 할당',
      message: '새로운 Risk "의료진 교육 관리"가 할당되었습니다.',
      type: 'info' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45분 전
      readAt: undefined
    },
    {
      id: 7,
      userId: 3,
      title: '검토 완료',
      message: '요청하신 Risk 검토가 완료되었습니다.',
      type: 'success' as const,
      isRead: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3시간 전
      readAt: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString() // 1시간 전에 읽음
    },
    {
      id: 8,
      userId: 3,
      title: '시스템 오류',
      message: '일시적인 시스템 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      type: 'error' as const,
      isRead: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(), // 10분 전
      readAt: undefined
    }
  ]
};

// 사용자별 읽지 않은 알림 개수
export const getUnreadCount = (userId: number): number => {
  const userNotifications = mockNotifications[userId as keyof typeof mockNotifications] || [];
  return userNotifications.filter(notification => !notification.isRead).length;
};

// 사용자별 전체 알림 개수
export const getTotalCount = (userId: number): number => {
  const userNotifications = mockNotifications[userId as keyof typeof mockNotifications] || [];
  return userNotifications.length;
}; 