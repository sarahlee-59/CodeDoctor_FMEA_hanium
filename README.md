# safeRT FMEA Service - 고급 위험 분석 시스템

> **FMEA(Failure Mode and Effects Analysis)** 데이터를 시각화하고 분석하는 현대적인 웹 애플리케이션

## 🛠️ 기술 스택

### 핵심 프레임워크 & 런타임
- **React 19.1.0** - 최신 React 동시성 기능 활용
- **TypeScript 5.8.3** - 타입 안전성과 개발자 경험 최적화
- **Vite 6.3.5** - 초고속 빌드 도구 및 개발 서버
- **Node.js 18+** - 서버사이드 런타임

### UI/UX 라이브러리
- **Tailwind CSS 3.4.1** - 유틸리티 퍼스트 CSS 프레임워크
- **ReactFlow 11.11.4** - 인터랙티브 플로우 차트 및 다이어그램
- **React Arborist 3.4.3** - 고성능 트리 뷰 컴포넌트
- **React Tabs 6.1.0** - 탭 인터페이스 컴포넌트
- **React Router DOM 7.6.1** - SPA 라우팅 솔루션

### 데이터 처리
- **xlsx 0.18.5** - Excel 파일 파싱 및 처리
- **papaparse 5.5.2** - CSV 파일 파싱 엔진
- **ulid 3.0.1** - 유니크 ID 생성기

### 개발 도구
- **ESLint 9.25.0** - 코드 품질 및 스타일 검사
- **PostCSS 8.4.38** - CSS 후처리기
- **TypeScript ESLint 8.30.1** - TypeScript 전용 린팅

## 🏗️ 아키텍처

### Feature-Sliced Design (FSD)
```
src/
├── app/           # 애플리케이션 설정 및 라우팅
├── pages/         # 페이지 컴포넌트
├── widgets/       # 복합 UI 블록
├── features/      # 비즈니스 기능
├── entities/      # 비즈니스 엔티티
├── shared/        # 재사용 가능한 자원
└── assets/        # 정적 자원
```

## 🤖 AI 기능 설정

### 환경 변수 설정
AI 기능을 사용하려면 `.env` 파일을 생성하고 다음 설정을 추가해주세요:

```bash
# Gemini API 키 (필수)
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# AI 기본 설정 (선택사항)
VITE_AI_DEFAULT_MODEL=gemini-1.5-flash
VITE_AI_DEFAULT_TEMPERATURE=0.7
VITE_AI_DEFAULT_MAX_TOKENS=2000
VITE_AI_DEFAULT_DEIDENTIFY=true
```

**Gemini API 키 발급 방법:**
1. [Google AI Studio](https://aistudio.google.com/) 접속
2. Google 계정으로 로그인
3. "Get API Key" 클릭하여 API 키 발급
4. 발급받은 키를 `.env` 파일에 설정

## ⚙️ 핵심 기능 및 컴포넌트

### 주요 페이지 컴포넌트
- **`RiskListPage`** - 위험 목록 관리 대시보드
- **`RiskProcessMapPage`** - 프로세스 맵 시각화 인터페이스  
- **`RiskFMEATablePage`** - FMEA 테이블 분석 인터페이스

### 핵심 위젯 및 보드 시스템
- **`BoardLayout`** - 메인 보드 레이아웃 컨테이너
- **`BoardHeader`** - 탭 네비게이션 및 헤더 컨트롤 (activeTab 관리)

### 위험 목록 관리 컴포넌트 (riskList)
- **`RiskListTable`** - 위험 데이터 테이블 렌더링 및 정렬
- **`PropertySettingModal`** - 위험 속성 설정 모달
- **`Toolbar`** - 액션 도구모음 (추가/삭제/내보내기)
- **`FileUploader`** - 파일 업로드 인터페이스

### 위험 상세 분석 컴포넌트 (riskDetail)
- **`FMEATableView`** - FMEA 데이터 테이블 편집 인터페이스
- **`ProcessFlowChart`** - ReactFlow 기반 프로세스 시각화
- **`CustomTreeView`** - React Arborist 기반 계층적 트리 뷰
- **`RiskStepsView`** - 단계별 위험 분석 뷰
- **`TreeNode`** - 트리 노드 렌더링 컴포넌트
- **`RiskDetailToolbar`** - 상세 분석 도구모음
- **`SelectedRiskInfo`** - 선택된 위험 정보 표시
- **`DragDropModal`** - 파일 드래그 앤 드롭 모달
- **`TreeToasts`** - 트리 작업 알림 토스트

### 비즈니스 로직 훅 & 매니저
- **`useRiskList()`** - 위험 목록 상태 관리
- **`useRiskDetail(riskGroupId)`** - Risk Group 상세 데이터 관리
- **`useModal(isOpen)`** - 모달 상태 제어
- **`RiskStepTreeDataManager`** - 트리 데이터 변환 및 관리
- **`RiskStepEditManager`** - 트리 노드 편집 (추가/삭제/수정)
- **`RiskStepSearchManager`** - 트리 검색 및 네비게이션
- **`RiskStepExportManager`** - CSV/SQL 내보내기 관리
- **`TreeViewDragManager`** - 드래그 앤 드롭 동작 관리
- **`TreeViewToastManager`** - 토스트 메시지 관리

### 공통 UI 컴포넌트 (shared)
- **`Modal`** - 범용 모달 컴포넌트
- **`Popup`** - 확인/취소 팝업 다이얼로그
- **`Button`** - 다양한 variant를 지원하는 버튼
- **`Dropdown`** - 드롭다운 선택 컴포넌트
- **`Toast`** & **`ToastContainer`** - 알림 토스트 시스템

### 핵심 데이터 플로우 & 메서드
```typescript
// 데이터 관리 (FlatItem 기반)
handleImportRisk()           // 파일에서 위험 데이터 가져오기
handleSavePropertySettings() // 위험 속성 저장
handleRiskSelect()           // 위험 선택 처리
updateRiskInfo()             // 위험 정보 업데이트
updateFailureModes()         // 실패 모드 업데이트

// 트리 데이터 관리
addTreeNode()                // 트리 노드 추가
deleteTreeNode()             // 트리 노드 삭제
updateTreeNodeData()         // 트리 노드 데이터 수정
searchTreeNodes()            // 트리 노드 검색

// UI 상호작용
handleTabChange()            // 탭 전환 처리 (activeTab 관리)
handleBackToList()           // 목록으로 돌아가기
confirmDelete()              // 삭제 확인 처리
handleFileChange()           // 파일 업로드 처리
handleDragDrop()             // 드래그 앤 드롭 처리
```

## 🚀 설치 및 실행

### 개발 환경 요구사항
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0
- **모던 브라우저** (ES2020+ 지원)

### 프로젝트 설정
```bash
# 저장소 클론
git clone <repository-url>
cd CodeDoctor_FMEA

# 의존성 설치
npm install

# 개발 서버 시작 (HMR 지원)
npm run dev

# TypeScript 타입 체크
npm run build

# ESLint 코드 검사
npm run lint

# 프로덕션 빌드
npm run build && npm run preview
```

### 빌드 설정
- **개발 서버**: `http://localhost:5173` (Vite HMR)
- **빌드 출력**: `dist/` 디렉토리
- **타입 체크**: `tsc -b` 명령어 사용

## 🧩 데이터 스키마

### FMEA 데이터 구조
```typescript
interface RiskData {
  id: number;
  name: string;
  patientsPerYear: number;
  period: string;
  finalGoal: string;
  riskLevel: 'high' | 'medium' | 'low';
  createdAt: Date;
}

interface FailureMode {
  step: string;
  majorProcess: string;
  potentialFailure: string;
  potentialCauses: string;
  potentialEffects: string;
  avgO: number;  // Occurrence
  avgS: number;  // Severity  
  avgD: number;  // Detection
  avgRPN: number; // Risk Priority Number
  rankNumber: number;
  notes: string;
}
```

### 지원 파일 형식
- **CSV Files** (`.csv`) - papaparse 엔진 사용
- **Excel Files** (`.xlsx`) - xlsx 라이브러리 사용
- **Drag & Drop** 지원 + 클릭 업로드

### 필수 데이터 컬럼
1. `step #` - 단계 번호
2. `Major Processes` - 주요 프로세스
3. `Step` - 세부 단계
4. `Potential Failure Modes` - 잠재적 실패 모드
5. `Potential Causes of Failure` - 실패 원인
6. `Potential Effects of Failure` - 실패 영향
7. `AVG O` - 평균 발생도
8. `AVG S` - 평균 심각도
9. `AVG D` - 평균 검출도
10. `AVG RPN` - 평균 위험 우선 순위
11. `Rank Number` - 순위 번호
12. `Notes and Examples` - 비고 및 예시

## 🌟 주요 특징

### 고급 시각화
- **인터랙티브 프로세스 맵** (ReactFlow 기반)
- **계층적 트리 뷰** (React Arborist)  
- **동적 데이터 테이블** (정렬, 필터링 지원)
- **실시간 RPN 계산** 및 위험도 분석

### 성능 최적화
- **코드 스플리팅** - 라우트 기반 지연 로딩
- **메모이제이션** - React.memo, useMemo 활용
- **가상화** - 대용량 데이터 테이블 처리
- **타입 안전성** - 컴파일 타임 에러 방지

### 사용자 경험
- **반응형 디자인** - 모바일 친화적 인터페이스
- **다크/라이트 테마** 지원
- **드래그 앤 드롭** 파일 업로드
- **실시간 데이터 검증** 및 에러 처리

## 📄 라이선스

MIT License - 상업적 사용 가능
