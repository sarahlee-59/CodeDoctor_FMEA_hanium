// 🤖 AI 예측 관련 타입 정의

// 🎯 AI 예측 결과 타입
export interface AIPredictionResult {
  failureModes: string;
  causes: string;
  effects: string;
  occurrence: number;
  severity: number;
  detection: number;
  rpn: number;
  rank: number;
  notes: string;
}

// 🎯 AI 예측 응답 타입
export interface AIPredictionResponse {
  examples: AIPredictionResult[];
  processingTime?: number;
  modelUsed?: string;
  requestId?: string;
}

// 🎯 AI 모델 설정 타입
export type AIModelType = 'gemini-2.5-flash-lite' | 'gemini-2.5-flash' | 'gemini-2.0-flash';

export interface AISettings {
  model: AIModelType;
  temperature: number;
  maxTokens: number;
  deidentify: boolean;
}

// 🎯 AI 모델 정보
export const AI_MODELS = {
  'gemini-2.5-flash-lite': {
    name: 'Gemini 2.5 Flash Lite',
    description: '경량화된 최신 모델 (빠르고 경제적)',
    cost: '저렴',
    performance: '우수',
    speed: '매우 빠름'
  },
  'gemini-2.5-flash': {
    name: 'Gemini 2.5 Flash',
    description: '최신 고성능 모델 (2025)',
    cost: '표준',
    performance: '최고',
    speed: '빠름'
  },
  'gemini-2.0-flash': {
    name: 'Gemini 2.0 Flash',
    description: '고성능 모델',
    cost: '표준',
    performance: '우수',
    speed: '빠름'
  }
} as const;

// 🎯 AI 예측 요청 타입
export interface AIPredictionRequest {
  stepName: string;
  stepDescription: string;
  dataset?: AIPredictionResult[];
  selectedContent?: string;
  modelName?: AIModelType;
  temperature?: number;
  maxTokens?: number;
  deidentify?: boolean;
}

// 🎯 AI 예측 컨텍스트 타입
export interface AIPredictionContext {
  type: 'majorProcess' | 'step' | 'failureMode';
  name: string;
  description?: string;
  metadata?: {
    severity?: string;
    occurrence?: string;
    detection?: string;
    rpn?: number;
    [key: string]: any;
  };
}
