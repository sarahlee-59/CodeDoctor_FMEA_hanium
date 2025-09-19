# SafeRT FMEA Software

> **FMEA(Failure Mode and Effects Analysis)** 데이터를 시각화하고 분석하는 현대적인 웹 애플리케이션

## 🎯 목적

의료기기 및 제품의 잠재적 실패 모드를 체계적으로 분석하고, 위험도를 정량화하여 품질 관리 및 안전성을 향상시키는 것을 목적으로 합니다.

## 📋 프로그램 Summary

- **위험 분석**: FMEA 데이터를 체계적으로 관리하고 분석
- **시각화**: 프로세스 맵과 트리 구조로 데이터를 직관적으로 표시
- **AI 지원**: Gemini API를 활용한 자동 분석 및 제안
- **데이터 관리**: CSV/Excel 파일 업로드 및 내보내기 지원
- **실시간 분석**: RPN(Risk Priority Number) 자동 계산

## 🚀 설치방법

### 1. 환경 요구사항
- **Node.js** >= 18.0.0
- **npm** >= 9.0.0

### 2. 프로젝트 설정
```bash
# 저장소 클론
git clone <repository-url>
cd CodeDoctor_FMEA

# 의존성 설치
npm install

# 개발 서버 시작
npm run dev
```

### 3. AI 기능 설정 (선택사항)
`.env` 파일을 생성하고 Gemini API 키를 설정하세요:

```bash
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

**API 키 발급**: [Google AI Studio](https://aistudio.google.com/)에서 발급 가능

### 4. 접속
개발 서버 실행 후 `http://localhost:5173`에서 접속

**로그인 정보:**
- **사용자명**: `superadmin`
- **비밀번호**: 임의의 값 (테스트용)

## 🛠️ 기술 스택

- **Frontend**: React 19 + TypeScript + Vite
- **UI**: Tailwind CSS + ReactFlow + React Arborist
- **데이터**: CSV/Excel 파싱, LocalStorage
- **AI**: Google Gemini API

## 📄 라이선스

MIT License