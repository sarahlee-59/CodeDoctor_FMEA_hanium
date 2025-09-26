import { http, HttpResponse } from 'msw'
import { getRiskGroupsFromStorage, addRiskGroup, updateRiskGroup, deleteRiskGroup } from '../entities/riskGroup';

// 🎯 MSW 핸들러들을 외부로 export (중복 export 방지)

// 로그인 핸들러
export const loginHandler = http.post('/api/auth/login', async ({ request }) => {
  try {
    const body = await request.json() as { username: string; password: string };
    const { username, password } = body;

    // superadmin만 허용, 비밀번호는 자유
    if (username === 'superadmin' && password) {
      // 성공 응답
      return HttpResponse.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: 1,
            username: 'superadmin',
            name: 'Super Admin',
            role: 'admin'
          },
          token: 'mock-jwt-token-' + Date.now(),
          expiresIn: 3600
        }
      }, { status: 200 })
    } else {
      // 실패 응답
      return HttpResponse.json({
        success: false,
        message: 'Please enter superadmin as username and any password.',
        data: null
      }, { status: 400 })
    }
  } catch (error) {
    return HttpResponse.json({
      success: false,
      message: 'Server error occurred.',
      data: null
    }, { status: 500 })
  }
})

// 유저 프로필 정보 조회
export const userProfileHandler = http.get('/api/user/profile', () => {
  return HttpResponse.json({
    success: true,
    data: {
      id: 1,
      username: 'superadmin',
      name: 'Super Admin',
      level: 'Admin',
      email: 'admin@safert.com',
      avatar: null,
      lastLogin: '2024-01-15T10:30:00Z'
    }
  })
})

// 알림 목록 조회
export const notificationsHandler = http.get('/api/notifications', () => {
  return HttpResponse.json({
    success: true,
    data: [
      {
        id: 1,
        title: '새로운 리스크 분석 완료',
        message: 'Project A의 FMEA 분석이 완료되었습니다.',
        type: 'info',
        isRead: false,
        createdAt: '2024-01-15T09:00:00Z'
      },
      {
        id: 2,
        title: '시스템 업데이트 알림',
        message: '새로운 기능이 추가되었습니다.',
        type: 'warning',
        isRead: false,
        createdAt: '2024-01-15T08:30:00Z'
      },
      {
        id: 3,
        title: '백업 완료',
        message: '데이터 백업이 성공적으로 완료되었습니다.',
        type: 'success',
        isRead: true,
        createdAt: '2024-01-15T07:00:00Z'
      }
    ]
  })
})

// 읽지 않은 알림 수 조회
export const notificationCountHandler = http.get('/api/notifications/count', () => {
  return HttpResponse.json({
    success: true,
    data: {
      unreadCount: 2
    }
  })
})

// RiskGroup 목록 조회 - RiskGroup 테이블에서만 데이터 조회
export const riskGroupsHandler = http.get('/api/risk-groups', ({ request }) => {
  const url = new URL(request.url)
  const page = parseInt(url.searchParams.get('page') || '1')
  const pageSize = parseInt(url.searchParams.get('pageSize') || '10')

  try {
    // 🎯 RiskGroup 테이블에서만 데이터 조회
    const riskGroups = getRiskGroupsFromStorage();
    
    // 페이지네이션 계산
    const startIndex = (page - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedData = riskGroups.slice(startIndex, endIndex)

    return HttpResponse.json({
      success: true,
      data: paginatedData,
      totalCount: riskGroups.length,
      page,
      pageSize
    })
  } catch (error) {
    return HttpResponse.json({
      success: false,
      message: 'Risk groups를 불러오는데 실패했습니다.',
      data: [],
      totalCount: 0,
      page,
      pageSize
    }, { status: 500 })
  }
})

// RiskGroup 생성 - addRiskGroup() 함수 사용
export const createRiskGroupHandler = http.post('/api/risk-groups', async ({ request }) => {
  try {
    const body = await request.json() as { 
      name: string; 
      description?: string;
      patientsPerYear?: number;
      period?: number;
      currency?: string;
      nextDueDate?: string;
      finalGoal?: string;
      note?: string;
      version?: number;
    };
    const { 
      name, 
      description, 
      patientsPerYear, 
      period, 
      currency, 
      nextDueDate, 
      finalGoal, 
      note, 
      version 
    } = body;

    if (!name) {
      return HttpResponse.json({
        success: false,
        message: '그룹명은 필수입니다.',
        data: null
      }, { status: 400 })
    }

    // 🎯 수정: addRiskGroup() 함수 사용하여 RiskGroup 테이블에 직접 저장
    const riskGroupData = {
      name,
      description,
      status: 'active' as const,
      createdBy: 'admin',
      lastModifiedBy: 'admin',
      patientsPerYear,
      period,
      currency,
      nextDueDate,
      finalGoal,
      note,
      version
    };
    const newRiskGroup = addRiskGroup(riskGroupData);

    return HttpResponse.json({
      success: true,
      message: '리스크 그룹이 성공적으로 생성되었습니다.',
      data: newRiskGroup
    }, { status: 201 })
  } catch (error) {
    return HttpResponse.json({
      success: false,
      message: '서버 오류가 발생했습니다.',
      data: null
    }, { status: 500 })
  }
})

// RiskGroup 수정 - updateRiskGroup() 함수 사용
export const updateRiskGroupHandler = http.put('/api/risk-groups/:id', async ({ request, params }) => {
  try {
    const body = await request.json() as { 
      name?: string; 
      description?: string; 
      status?: string;
      patientsPerYear?: number;
      period?: number;
      currency?: string;
      nextDueDate?: string;
      finalGoal?: string;
      note?: string;
      version?: number;
    };
    const { id } = params;
    const riskGroupId = parseInt(id as string);

    // 🎯 수정: updateRiskGroup() 함수 사용하여 RiskGroup 테이블에 직접 수정
    const updatedRiskGroup = updateRiskGroup(riskGroupId, {
      name: body.name,
      description: body.description,
      status: body.status as 'active' | 'inactive' | 'archived',
      lastModifiedBy: 'admin',
      patientsPerYear: body.patientsPerYear,
      period: body.period,
      currency: body.currency,
      nextDueDate: body.nextDueDate,
      finalGoal: body.finalGoal,
      note: body.note,
      version: body.version
    });

    if (!updatedRiskGroup) {
      return HttpResponse.json({
        success: false,
        message: 'Risk Group을 찾을 수 없습니다.',
        data: null
      }, { status: 404 })
    }

    return HttpResponse.json({
      success: true,
      message: '리스크 그룹이 성공적으로 수정되었습니다.',
      data: updatedRiskGroup
    })
  } catch (error) {
    return HttpResponse.json({
      success: false,
      message: '서버 오류가 발생했습니다.',
      data: null
    }, { status: 500 })
  }
})

// RiskGroup 삭제 - deleteRiskGroup() 함수 사용
export const deleteRiskGroupHandler = http.delete('/api/risk-groups/:id', async ({ params }) => {
  try {
    const { id } = params
    const riskGroupId = parseInt(id as string)

    // 🎯 수정: deleteRiskGroup() 함수 사용하여 RiskGroup 테이블에서 직접 삭제
    const success = deleteRiskGroup(riskGroupId);

    if (!success) {
      return HttpResponse.json({
        success: false,
        message: 'Risk Group을 찾을 수 없습니다.'
      }, { status: 404 })
    }

    return HttpResponse.json({
      success: true,
      message: '리스크 그룹이 성공적으로 삭제되었습니다.'
    })
  } catch (error) {
    return HttpResponse.json({
      success: false,
      message: '서버 오류가 발생했습니다.'
    }, { status: 500 })
  }
})

// 🎯 기본 핸들러들 (중복 export 방지) 