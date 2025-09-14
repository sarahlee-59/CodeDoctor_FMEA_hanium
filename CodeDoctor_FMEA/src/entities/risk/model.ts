// 🎯 핵심 데이터 타입들
export interface FMEAItem {
  stepNumber: string;
  majorProcesses: string;
  step: string;
  substep?: string;
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  avgRPN: number;
  rankNumber: number;
  notes: string;
  itemId?: string;
}

// 🎯 플랫 구조 아이템 (모든 항목을 파일로 저장) - react-arborist 호환
export interface FlatItem {
  id: string;                // 고유 ID
  riskId: number;           // 소속 Risk Analysis ID
  name: string;             // 표시 이름
  level: number;            // 계층 레벨 (0부터 시작)
  parentId: string | null;  // 부모 ID (루트면 null)
  isFolder: boolean;        // 폴더(true) vs 파일(false)
  order: number;            // 같은 부모 내에서의 순서
  
  // react-arborist 호환 필드들
  children?: FlatItem[];    // 자식 노드들 (UI용)
  
  // FMEA 데이터 (파일인 경우에만 사용)
  fmeaData?: {
    potentialFailureModes: string;
    potentialCausesOfFailure: string;
    potentialEffectsOfFailure: string;
    avgO: number;
    avgS: number;
    avgD: number;
    avgRPN: number;
    rankNumber: number;
    notes: string;
  };
  
  // 메타데이터
  createdAt: string;
  updatedAt: string;
  
  // 🎯 AI 제목 추천 메타데이터
  aiMeta?: {
    previousTitle: string;
    suggestedTitle: string;       // 최종 적용본
    candidates?: string[];        // 🔥 Top-3 후보 목록
    suggestedAt: number;
  };
}

// 🎯 react-arborist 전용 노드 타입
export interface TreeNodeData extends FlatItem {
  // 트리 특화 필드들
  isOpen?: boolean;         // 폴더 열림/닫힘 상태
  isSelected?: boolean;     // 선택 상태
  isEditing?: boolean;      // 편집 상태
  newContent?: boolean;     // 새로운 노드 여부 (임시 노드인지 구분)
  
  // 🎯 AI 제목 추천 메타데이터
  aiMeta?: {
    previousTitle: string;
    suggestedTitle: string;       // 최종 적용본
    candidates?: string[];        // 🔥 Top-3 후보 목록
    suggestedAt: number;
  };
}

// 🎯 Risk 데이터 구조
export interface RiskData {
  id: number;
  name: string;
  total: number;
  green: number;
  yellow: number;
  red: number;
  neff: number;
  version: number;
  updated: string;
  status: string;
  note: string;
  patientsPerYear: number;
  period: number;
  currency: string;
  nextDueDate: string;
  finalGoal: string;
  steps: StepGroup[]; // 하위 호환성을 위해 유지 (빈 배열)
  dataSchemaVersion?: number; // 🎯 스키마 버전 추가
}

// 🎯 AI 예측 관련 타입들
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

export interface AIPredictionResponse {
  examples: AIPredictionResult[];
}

// 🎯 정렬 및 UI 타입들
export type SortField = 'severity' | 'occurrence' | 'detectability' | 'rpn';
export type SortDirection = 'asc' | 'desc' | null;
export type FailureModeSortOrder = 'step-number' | 'rank-number';

// 🎯 하위 호환성을 위한 타입들 (추후 제거 예정)
export interface StepGroup {
  stepNumber: string;
  majorProcesses: string;
  items: FMEAItem[];
} 

// 🎯 다중 노드 선택 기반 실패모드 제목 추천 시스템 타입들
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

export interface MultiNodeSelection {
  nodeIds: string[];
  mode: 'perNode' | 'crossProcess';
  files: NodeFile[];
}

export interface NodeFile {
  id: string;
  nodeId: string;
  name: string;
  type: 'pdf' | 'image' | 'dicom' | 'csv' | 'xlsx' | 'text';
  content: string;
  metadata: Record<string, any>;
  uploadedAt: string;
}

export interface FailureModeRecommendationRequest {
  selectedNodes: MultiNodeSelection;
  modelName?: string;
  temperature?: number;
  maxTokens?: number;
  deidentify?: boolean;
}

export interface FailureModeRecommendationResponse {
  recommendations: FailureModeRecommendation[];
  processingTime: number;
  modelUsed: string;
  requestId: string;
} 