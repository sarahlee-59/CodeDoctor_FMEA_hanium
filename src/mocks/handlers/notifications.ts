import { http, HttpResponse } from 'msw';
import { mockNotifications, getUnreadCount, getTotalCount } from '../data/users';

// 알림 관련 MSW 핸들러
export const notificationHandlers = [
  // 알림 목록 조회 API
  http.get('/api/notifications', ({ request }) => {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    
    if (!userId) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자 ID가 필요합니다.'
        },
        { status: 400 }
      );
    }
    
    const userIdNum = parseInt(userId);
    const userNotifications = mockNotifications[userIdNum as keyof typeof mockNotifications] || [];
    
    return HttpResponse.json({
      success: true,
      data: userNotifications,
      message: '알림 목록을 성공적으로 조회했습니다.'
    });
  }),
  
  // 알림 개수 조회 API
  http.get('/api/notifications/count', ({ request }) => {
    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    
    if (!userId) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자 ID가 필요합니다.'
        },
        { status: 400 }
      );
    }
    
    const userIdNum = parseInt(userId);
    const unreadCount = getUnreadCount(userIdNum);
    const totalCount = getTotalCount(userIdNum);
    
    return HttpResponse.json({
      success: true,
      data: {
        unreadCount,
        totalCount
      },
      message: '알림 개수를 성공적으로 조회했습니다.'
    });
  }),
  
  // 알림 읽음 처리 API
  http.put('/api/notifications/:notificationId/read', async ({ request, params }) => {
    const { notificationId } = params;
    const body = await request.json() as { userId: string };
    const { userId } = body;
    
    if (!userId || !notificationId) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자 ID와 알림 ID가 필요합니다.'
        },
        { status: 400 }
      );
    }
    
    const userIdNum = parseInt(userId as string);
    const notificationIdNum = parseInt(notificationId as string);
    
    const userNotifications: any[] = mockNotifications[userIdNum as keyof typeof mockNotifications] || [];
    const notification = userNotifications.find((n: any) => n.id === notificationIdNum);
    
    if (!notification) {
      return HttpResponse.json(
        {
          success: false,
          message: '알림을 찾을 수 없습니다.'
        },
        { status: 404 }
      );
    }
    
    // Mockup에서는 실제로 데이터를 수정하지 않고 성공 응답만 반환
    // 실제 구현에서는 데이터베이스에서 isRead를 true로 업데이트하고 readAt을 설정
    
    return HttpResponse.json({
      success: true,
      message: '알림을 읽음 처리했습니다.'
    });
  }),
  
  // 모든 알림 읽음 처리 API
  http.put('/api/notifications/read-all', async ({ request }) => {
    const body = await request.json() as { userId: string };
    const { userId } = body;
    
    if (!userId) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자 ID가 필요합니다.'
        },
        { status: 400 }
      );
    }
    
    const userIdNum = parseInt(userId);
    const userNotifications: any[] = mockNotifications[userIdNum as keyof typeof mockNotifications] || [];
    
    if (userNotifications.length === 0) {
      return HttpResponse.json(
        {
          success: false,
          message: '읽을 알림이 없습니다.'
        },
        { status: 404 }
      );
    }
    
    // Mockup에서는 실제로 데이터를 수정하지 않고 성공 응답만 반환
    // 실제 구현에서는 해당 사용자의 모든 알림을 읽음 처리
    
    return HttpResponse.json({
      success: true,
      message: '모든 알림을 읽음 처리했습니다.'
    });
  })
]; 