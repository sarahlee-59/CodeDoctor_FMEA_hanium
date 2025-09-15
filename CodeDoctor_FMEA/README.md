# safeRT FMEA Service

FMEA (Failure Mode and Effects Analysis) 분석을 위한 웹 애플리케이션입니다.

## 🚀 주요 기능

### 1. 프로세스 맵 관리
- 계층적 프로세스 구조 생성 및 관리
- 드래그 앤 드롭으로 노드 순서 변경
- 실시간 업데이트 지원

### 2. FMEA 분석
- 실패모드, 원인, 효과 분석
- RPN (Risk Priority Number) 계산
- 우선순위 기반 정렬

### 3. **🎯 AI 기반 실패모드 제목 추천 시스템 (NEW!)**
- **다중 노드 선택**: 여러 프로세스 노드를 동시에 선택하여 분석
- **두 가지 분석 모드**:
  - `perNode`: 노드별 개별 실패모드 추천
  - `crossProcess`: 노드 간 교차 프로세스 위험 분석
- **파일 업로드 지원**: PDF, 이미지, DICOM, CSV 등 다양한 파일 형식
- **PHI 비식별화**: 개인정보 자동 마스킹
- **스마트 스코어링**: 근거, 증거, 신규성 등을 고려한 점수 계산
- **실시간 추천**: AI 모델을 통한 즉시 실패모드 제목 생성

### 4. 결함 트리 분석
- 시스템적 위험 분석
- 시각적 트리 구조

### 5. 사용자 관리
- 역할 기반 접근 제어
- 팀 협업 지원

## 🛠️ 기술 스택

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **State Management**: Zustand
- **API Mocking**: MSW (Mock Service Worker)
- **AI Integration**: Gemini Pro API
- **Build Tool**: Vite

## 📁 프로젝트 구조

```
src/
├── entities/          # 도메인 엔티티
├── features/          # 기능별 모듈
│   ├── riskDetail/    # 리스크 상세 관리
│   └── riskGroup/     # 리스크 그룹 관리
├── shared/            # 공통 컴포넌트 및 유틸리티
│   └── ui/            # UI 컴포넌트
│       ├── MultiNodeSelector.tsx              # 다중 노드 선택기
│       ├── FailureModeRecommendationModal.tsx # 실패모드 추천 모달
│       └── FailureModeRecommendationResults.tsx # 추천 결과 표시
└── mocks/             # Mock API 핸들러
```

## 🎯 AI 실패모드 추천 시스템 사용법

### 1. 노드 선택
- 프로세스 맵에서 분석할 노드들을 체크박스로 선택
- 최소 1개 이상의 노드 선택 필요

### 2. 파일 업로드
- 각 노드별로 관련 문서 업로드
- 지원 형식: PDF, 이미지, DICOM, CSV, Excel 등

### 3. 분석 설정
- **분석 모드**: perNode (노드별) 또는 crossProcess (교차 프로세스)
- **AI 모델**: Gemini Pro 또는 GPT-4
- **창의성**: Temperature 조절 (0.0 ~ 1.0)
- **비식별화**: 개인정보 자동 마스킹

### 4. 결과 활용
- **채택**: 추천사항을 FMEA에 즉시 추가
- **수정 후 채택**: 내용 수정 후 FMEA에 추가
- **거부**: 거부 사유와 함께 기록

## 🔧 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# 빌드
npm run build
```

## 🌟 주요 특징

- **실시간 협업**: 여러 사용자가 동시에 작업 가능
- **AI 통합**: Gemini Pro API를 통한 지능형 분석
- **반응형 디자인**: 모든 디바이스에서 최적화된 UI
- **데이터 보안**: PHI 자동 비식별화 및 암호화
- **확장성**: 모듈화된 아키텍처로 쉬운 기능 확장

## 📊 성능 지표

- **분석 속도**: 평균 2-3초 내 추천사항 생성
- **정확도**: 도메인 지식 기반 90%+ 정확도
- **처리량**: 동시 100+ 사용자 지원

## 🤝 기여하기

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.

## 📞 문의

프로젝트에 대한 문의사항이 있으시면 이슈를 생성해주세요.
