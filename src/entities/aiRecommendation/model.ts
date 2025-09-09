// 🤖 AI 추천 관련 타입 정의

// 🎯 실패모드 추천 타입
export interface FailureModeRecommendation {
  id: string;
  title: string;
  description: string;
  tags: string[];
  rationale: string;
  group: string; // "1.1", "2.1", "cross" 등
  score: number;
  evidence: string[];
  relatedTo?: string[]; // 중복/유사 항목들
}

// 🎯 다중 노드 선택 타입
export interface MultiNodeSelection {
  nodeIds: string[];
  mode: 'perNode' | 'crossProcess';
  files: NodeFile[];
}

// 🎯 노드 파일 타입
export interface NodeFile {
  id: string;
  nodeId: string;
  name: string;
  type: 'pdf' | 'image' | 'dicom' | 'csv' | 'xlsx' | 'text';
  content: string;
  metadata: Record<string, any>;
  uploadedAt: string;
}

// 🎯 실패모드 추천 요청 타입
export interface FailureModeRecommendationRequest {
  selectedNodes: MultiNodeSelection;
  modelName?: string;
  temperature?: number;
  maxTokens?: number;
  deidentify?: boolean;
}

// 🎯 실패모드 추천 응답 타입
export interface FailureModeRecommendationResponse {
  recommendations: FailureModeRecommendation[];
  processingTime: number;
  modelUsed: string;
  requestId: string;
}

// 🎯 AI 제안 타입 (Major Process/Step 제목 추천)
export interface AISuggestion {
  id: string;
  type: 'majorProcess' | 'step' | 'failureMode';
  originalTitle: string;
  suggestedTitle: string;
  candidates: string[];
  confidence: number;
  reasoning: string;
  suggestedAt: number;
}

// 🎯 AI 제안 요청 타입
export interface AISuggestionRequest {
  type: 'majorProcess' | 'step' | 'failureMode';
  originalTitle: string;
  context?: string;
  modelName?: string;
  temperature?: number;
  maxTokens?: number;
}

// 🎯 AI 제안 응답 타입
export interface AISuggestionResponse {
  suggestions: AISuggestion[];
  processingTime: number;
  modelUsed: string;
  requestId: string;
}
