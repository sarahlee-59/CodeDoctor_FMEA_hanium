import { http, HttpResponse } from 'msw';
import { mockUsers } from '../data/users';

// 인증 관련 MSW 핸들러
export const authHandlers = [
  // 로그인 API
  http.post('/api/auth/login', async ({ request }) => {
    const body = await request.json() as { username: string; password: string };
    const { username, password } = body;
    
    // Mockup 로그인 로직
    const user = mockUsers.find(u => u.username === username);
    
    if (!user) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자를 찾을 수 없습니다.'
        },
        { status: 401 }
      );
    }
    
    // Mockup 비밀번호 검증 (실제로는 모든 사용자가 로그인 가능)
    if (password.length < 1) {
      return HttpResponse.json(
        {
          success: false,
          message: '비밀번호를 입력해주세요.'
        },
        { status: 401 }
      );
    }
    
    // Mockup 토큰 생성
    const mockToken = `mock_token_${user.id}_${Date.now()}`;
    
    return HttpResponse.json({
      success: true,
      message: '로그인에 성공했습니다.',
      data: {
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role
        },
        token: mockToken,
        expiresIn: 3600 // 1시간
      }
    });
  }),
  
  // 로그아웃 API
  http.post('/api/auth/logout', () => {
    return HttpResponse.json({
      success: true,
      message: '로그아웃에 성공했습니다.'
    });
  }),
  
  // 사용자 프로필 조회 API
  http.get('/api/user/profile', ({ request }) => {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return HttpResponse.json(
        {
          success: false,
          message: '인증이 필요합니다.'
        },
        { status: 401 }
      );
    }
    
    // Mockup 토큰에서 사용자 ID 추출
    const token = authHeader.replace('Bearer ', '');
    const userIdMatch = token.match(/mock_token_(\d+)_/);
    
    if (!userIdMatch) {
      return HttpResponse.json(
        {
          success: false,
          message: '유효하지 않은 토큰입니다.'
        },
        { status: 401 }
      );
    }
    
    const userId = parseInt(userIdMatch[1]);
    const user = mockUsers.find(u => u.id === userId);
    
    if (!user) {
      return HttpResponse.json(
        {
          success: false,
          message: '사용자를 찾을 수 없습니다.'
        },
        { status: 404 }
      );
    }
    
    return HttpResponse.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        level: user.role === 'admin' ? 'Admin' : 'User',
        email: user.email,
        avatar: null,
        lastLogin: new Date().toISOString()
      }
    });
  })
]; 