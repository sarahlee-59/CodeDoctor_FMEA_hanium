# 실제 API 연동 가이드

## 현재 Mockup 구조

### 1. MSW Mockup 구조
```
src/mocks/
├── data/
│   └── users.ts              # 사용자 및 알림 Mockup 데이터
├── handlers/
│   ├── auth.ts               # 인증 관련 MSW 핸들러
│   └── notifications.ts      # 알림 관련 MSW 핸들러
└── browser.ts                # MSW 워커 설정
```

### 2. API 호출 구조
```
src/shared/api/
├── auth.ts                   # 인증 API 호출 함수
└── notifications.ts          # 알림 API 호출 함수

src/shared/hooks/
├── useUser.ts                # 사용자 정보 조회 훅
└── useNotifications.ts       # 알림 관련 훅들
```

## 실제 API 연동 시 변경 사항

### 1. MSW 비활성화
```typescript
// src/main.tsx에서 MSW 초기화 부분 제거
// 또는 환경변수로 제어
if (process.env.REACT_APP_USE_MOCK === 'false') {
  // MSW 비활성화
}
```

### 2. API 엔드포인트 변경
```typescript
// src/shared/api/auth.ts
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001';

export const loginUser = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    // ... 기존 코드
  });
};
```

### 3. 인증 토큰 처리
```typescript
// 실제 JWT 토큰 검증 로직 추가
const verifyToken = (token: string) => {
  try {
    const decoded = jwt_decode(token);
    return decoded;
  } catch (error) {
    throw new Error('Invalid token');
  }
};
```

## 서버 측 구현 필요 사항

### 1. 인증 API
```
POST /api/auth/login
- Request: { username: string, password: string }
- Response: { success: boolean, data: { user, token }, message: string }

GET /api/user/profile
- Headers: Authorization: Bearer {token}
- Response: { success: boolean, data: UserProfile, message: string }
```

### 2. 알림 API
```
GET /api/notifications?userId={userId}&page={page}&limit={limit}
- Headers: Authorization: Bearer {token}
- Response: { success: boolean, data: Notification[], message: string }

GET /api/notifications/count?userId={userId}
- Headers: Authorization: Bearer {token}
- Response: { success: boolean, data: { unreadCount, totalCount }, message: string }

PUT /api/notifications/{notificationId}/read
- Headers: Authorization: Bearer {token}
- Body: { userId: number }
- Response: { success: boolean, message: string }

PUT /api/notifications/read-all
- Headers: Authorization: Bearer {token}
- Body: { userId: number }
- Response: { success: boolean, message: string }
```

### 3. 데이터베이스 스키마
```sql
-- 사용자 테이블
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role ENUM('admin', 'user') DEFAULT 'user',
  email VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 알림 테이블
CREATE TABLE notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'warning', 'success', 'error') DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_is_read (is_read),
  INDEX idx_created_at (created_at)
);
```

## 환경 변수 설정

### 1. 개발 환경 (.env.development)
```env
REACT_APP_USE_MOCK=true
REACT_APP_API_BASE_URL=http://localhost:3001
```

### 2. 프로덕션 환경 (.env.production)
```env
REACT_APP_USE_MOCK=false
REACT_APP_API_BASE_URL=https://api.yourdomain.com
```

## 보안 고려사항

### 1. 토큰 관리
- JWT 토큰 만료 시간 설정
- Refresh 토큰 구현
- 토큰 저장소 보안 (httpOnly 쿠키 권장)

### 2. API 보안
- CORS 설정
- Rate limiting
- Input validation
- SQL injection 방지

### 3. 사용자 인증
- 비밀번호 해싱 (bcrypt)
- 로그인 시도 제한
- 2FA 구현 (선택사항)

## 성능 최적화

### 1. 캐싱 전략
- Redis를 사용한 알림 캐싱
- 사용자 정보 캐싱
- API 응답 캐싱

### 2. 데이터베이스 최적화
- 적절한 인덱스 설정
- 쿼리 최적화
- 연결 풀 설정

### 3. 프론트엔드 최적화
- React Query 캐싱 전략
- 컴포넌트 메모이제이션
- 코드 스플리팅

## 모니터링 및 로깅

### 1. API 모니터링
- 응답 시간 모니터링
- 에러율 모니터링
- 사용량 모니터링

### 2. 로깅
- 사용자 활동 로그
- 에러 로그
- 보안 이벤트 로그

## 테스트 전략

### 1. 단위 테스트
- API 함수 테스트
- 훅 테스트
- 컴포넌트 테스트

### 2. 통합 테스트
- API 엔드포인트 테스트
- 인증 플로우 테스트
- 알림 시스템 테스트

### 3. E2E 테스트
- 사용자 시나리오 테스트
- 크로스 브라우저 테스트 