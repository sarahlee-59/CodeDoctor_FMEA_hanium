import { http, HttpResponse } from 'msw'
import { getRisksFromStorage, saveRisksToStorage, riskAPI, getRiskGroupsFromStorage, saveRiskGroupsToStorage } from '../entities/risk/api';
import type { RiskData } from '../entities/risk/model';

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

// RiskGroup 목록 조회 - 로컬스토리지 데이터를 RiskGroup 형태로 변환
export const riskGroupsHandler = http.get('/api/risk-groups', ({ request }) => {
  const url = new URL(request.url)
  const page = parseInt(url.searchParams.get('page') || '1')
  const pageSize = parseInt(url.searchParams.get('pageSize') || '10')

  try {
    // 🎯 새로운 구조의 Risk Group 데이터를 우선 사용
    const riskGroups = getRiskGroupsFromStorage();
    
    // Risk Group이 없는 경우 기존 Risk 데이터를 변환하여 사용
    if (riskGroups.length === 0) {
      const risks = getRisksFromStorage();
      
      // Risk 데이터를 RiskGroup 형태로 변환
      const convertedRiskGroups = risks.map((risk: RiskData) => ({
        id: risk.id,
        name: risk.name,
        description: risk.note || `${risk.name} 리스크 분석 프로젝트`,
        createdAt: risk.updated || new Date().toISOString(),
        updatedAt: risk.updated || new Date().toISOString(),
        riskCount: risk.total || 0, // 총 리스크 개수
        status: risk.status === 'Pending' ? 'active' : 'inactive',
        createdBy: 'admin',
        lastModifiedBy: 'admin'
      }));
      
      // 변환된 데이터를 저장
      saveRiskGroupsToStorage(convertedRiskGroups);
      return HttpResponse.json({
        success: true,
        data: convertedRiskGroups,
        totalCount: convertedRiskGroups.length,
        page,
        pageSize
      });
    }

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

// RiskGroup 생성 - 실제로는 Risk 생성
export const createRiskGroupHandler = http.post('/api/risk-groups', async ({ request }) => {
  try {
    const body = await request.json() as { name: string; description?: string };
    const { name, description } = body;

    if (!name) {
      return HttpResponse.json({
        success: false,
        message: '그룹명은 필수입니다.',
        data: null
      }, { status: 400 })
    }

    // 실제 Risk 데이터 생성
    const newRisk = riskAPI.addRisk({
      name,
      note: description,
      status: 'Draft',
      total: 0,
      green: 0,
      yellow: 0,
      red: 0,
      neff: 0,
      patientsPerYear: 0,
      period: 1,
      currency: '$',
      nextDueDate: '',
      finalGoal: 'Successful Treatment',
      steps: []
    });

    // RiskGroup 형태로 응답
    const newRiskGroup = {
      id: newRisk.id,
      name: newRisk.name,
      description: newRisk.note || `${newRisk.name} 리스크 분석 프로젝트`,
      createdAt: newRisk.updated,
      updatedAt: newRisk.updated,
      riskCount: newRisk.total || 0,
      status: newRisk.status === 'Pending' ? 'active' : 'inactive',
      createdBy: 'admin',
      lastModifiedBy: 'admin'
    };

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

// RiskGroup 수정 - 실제로는 Risk 수정
export const updateRiskGroupHandler = http.put('/api/risk-groups/:id', async ({ request, params }) => {
  try {
    const body = await request.json() as { name?: string; description?: string; status?: string };
    const { id } = params;
    const riskId = parseInt(id as string);

    // 실제 Risk 데이터 수정
    const updatedRisk = riskAPI.updateRisk(riskId, {
      name: body.name,
      note: body.description,
      status: body.status === 'active' ? 'Pending' : 'Draft'
    });

    if (!updatedRisk) {
      return HttpResponse.json({
        success: false,
        message: 'Risk를 찾을 수 없습니다.',
        data: null
      }, { status: 404 })
    }

    // RiskGroup 형태로 응답
    const updatedRiskGroup = {
      id: updatedRisk.id,
      name: updatedRisk.name,
      description: updatedRisk.note || `${updatedRisk.name} 리스크 분석 프로젝트`,
      createdAt: updatedRisk.updated,
      updatedAt: updatedRisk.updated,
      riskCount: updatedRisk.total || 0,
      status: updatedRisk.status === 'Pending' ? 'active' : 'inactive',
      createdBy: 'admin',
      lastModifiedBy: 'admin'
    };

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

// RiskGroup 삭제 - 실제로는 Risk 삭제
export const deleteRiskGroupHandler = http.delete('/api/risk-groups/:id', async ({ params }) => {
  try {
    const { id } = params
    const riskId = parseInt(id as string)

    const success = riskAPI.deleteRisk(riskId);

    if (!success) {
      return HttpResponse.json({
        success: false,
        message: 'Risk를 찾을 수 없습니다.'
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

// 기본 핸들러들
export const handlers = [
  loginHandler,
  userProfileHandler,
  notificationsHandler,
  notificationCountHandler,
  riskGroupsHandler,
  createRiskGroupHandler,
  updateRiskGroupHandler,
  deleteRiskGroupHandler,
] 