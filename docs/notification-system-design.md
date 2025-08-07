# 사용자별 알림 시스템 설계

## 1. 데이터베이스 스키마

### notifications 테이블
```sql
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

## 2. API 엔드포인트

### 알림 목록 조회
```
GET /api/notifications?userId={userId}&page={page}&limit={limit}
```

### 알림 개수 조회
```
GET /api/notifications/count?userId={userId}
```

### 알림 읽음 처리
```
PUT /api/notifications/{notificationId}/read
Body: { "userId": number }
```

### 모든 알림 읽음 처리
```
PUT /api/notifications/read-all
Body: { "userId": number }
```

## 3. 알림 생성 시나리오

### 3.1 FMEA 관련 알림
- **Risk 생성/수정**: 해당 Risk를 담당하는 사용자에게 알림
- **FMEA 데이터 변경**: Risk 소유자에게 알림
- **검토 요청**: 검토자에게 알림
- **승인/반려**: 요청자에게 알림

### 3.2 시스템 알림
- **로그인 알림**: 관리자에게 새로운 로그인 알림
- **시스템 업데이트**: 모든 사용자에게 알림
- **정기 검토 알림**: Risk 소유자에게 정기 검토 알림

## 4. 알림 우선순위

1. **High**: 오류, 보안 관련
2. **Medium**: 검토 요청, 승인/반려
3. **Low**: 정보성 알림, 시스템 업데이트

## 5. 알림 만료 정책

- 읽지 않은 알림: 30일 후 자동 삭제
- 읽은 알림: 7일 후 자동 삭제
- 시스템 알림: 90일 후 자동 삭제

## 6. 실시간 알림 (WebSocket)

### 6.1 연결 관리
```javascript
// 클라이언트 측 WebSocket 연결
const ws = new WebSocket(`ws://localhost:3001/notifications?token=${authToken}`);

ws.onmessage = (event) => {
  const notification = JSON.parse(event.data);
  // 새 알림 처리
  updateNotificationCount();
  showToast(notification.title, notification.message);
};
```

### 6.2 서버 측 WebSocket 처리
```javascript
// 서버 측 WebSocket 이벤트 처리
io.on('connection', (socket) => {
  const userId = socket.userId;
  
  // 사용자별 알림 구독
  socket.join(`user:${userId}`);
  
  // 새 알림 발생 시 해당 사용자에게 전송
  socket.on('newNotification', (notification) => {
    io.to(`user:${userId}`).emit('notification', notification);
  });
});
```

## 7. 알림 템플릿

### 7.1 FMEA 관련 템플릿
```javascript
const notificationTemplates = {
  riskCreated: {
    title: '새로운 Risk가 생성되었습니다',
    message: 'Risk "{riskName}"이(가) 생성되었습니다.',
    type: 'info'
  },
  riskUpdated: {
    title: 'Risk가 수정되었습니다',
    message: 'Risk "{riskName}"이(가) 수정되었습니다.',
    type: 'info'
  },
  reviewRequested: {
    title: '검토 요청이 도착했습니다',
    message: 'Risk "{riskName}"에 대한 검토를 요청합니다.',
    type: 'warning'
  },
  reviewCompleted: {
    title: '검토가 완료되었습니다',
    message: 'Risk "{riskName}"에 대한 검토가 완료되었습니다.',
    type: 'success'
  }
};
```

## 8. 알림 설정

### 8.1 사용자별 알림 설정
```sql
CREATE TABLE user_notification_settings (
  user_id INT PRIMARY KEY,
  email_notifications BOOLEAN DEFAULT TRUE,
  push_notifications BOOLEAN DEFAULT TRUE,
  risk_updates BOOLEAN DEFAULT TRUE,
  review_requests BOOLEAN DEFAULT TRUE,
  system_notifications BOOLEAN DEFAULT TRUE,
  
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### 8.2 알림 설정 API
```
GET /api/notifications/settings
PUT /api/notifications/settings
Body: {
  "email_notifications": boolean,
  "push_notifications": boolean,
  "risk_updates": boolean,
  "review_requests": boolean,
  "system_notifications": boolean
}
```

## 9. 성능 최적화

### 9.1 인덱싱
- `user_id` + `is_read` 복합 인덱스
- `created_at` 인덱스 (최신 알림 조회용)

### 9.2 캐싱
- Redis를 사용한 알림 개수 캐싱
- 사용자별 알림 목록 캐싱 (5분 TTL)

### 9.3 페이지네이션
- 알림 목록 조회 시 페이지네이션 적용
- 기본 페이지 크기: 20개

## 10. 모니터링

### 10.1 알림 메트릭
- 알림 생성률
- 알림 읽음률
- 알림 응답 시간

### 10.2 알림 대시보드
- 실시간 알림 현황
- 사용자별 알림 통계
- 알림 타입별 분포 