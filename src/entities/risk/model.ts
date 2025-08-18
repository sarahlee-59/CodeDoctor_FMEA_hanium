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
  stepOrder?: number;      // 🎯 FMEA 테이블에서 사용할 순차 번호
}

// 🎯 레벨 태그 인터페이스 (새로 추가)
export interface LevelTag {
  id: number;
  level: number;           // 계층 레벨 (0, 1, 2, ...)
  name: string;            // 태그 이름 (예: "Major Process", "Step", "Failure Mode")
  description: string;     // 태그 설명
  color: string;           // UI에서 사용할 색상
  icon?: string;           // 아이콘 (선택사항)
  isActive: boolean;       // 활성화 여부
  order: number;           // 정렬 순서
  riskGroupId: number;     // 🎯 소속 Risk Group ID (외래키)
  createdAt: string;
  updatedAt: string;
}

// 🎯 플랫 구조 아이템 (모든 항목을 파일로 저장) - react-arborist 호환
export interface FlatItem {
  id: string;                // 고유 ID
  riskGroupId: number;       // 🎯 소속 Risk Group ID (Risk ID 대신)
  name: string;             // 표시 이름
  level: number;            // 계층 레벨 (0부터 시작)
  parentId: string | null;  // 부모 ID (루트면 null)
  isFolder: boolean;        // 폴더(true) vs 파일(false)
  order: number;            // 같은 부모 내에서의 순서
  stepOrder?: number;      // 🎯 FMEA 테이블에서 사용할 순차 번호 (Failure Mode만)
  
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
}

// 🎯 react-arborist 전용 노드 타입
export interface TreeNodeData extends FlatItem {
  // 트리 특화 필드들
  isOpen?: boolean;         // 폴더 열림/닫힘 상태
  isSelected?: boolean;     // 선택 상태
  isEditing?: boolean;      // 편집 상태
  newContent?: boolean;     // 새로운 노드 여부 (임시 노드인지 구분)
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