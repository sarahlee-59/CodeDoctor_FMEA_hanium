import type { FlatItem, StepGroup } from '../../../entities/risk/model';

// TreeNodeData 확장 타입
export interface TreeNodeData extends FlatItem {
  children?: TreeNodeData[];
  isOpen?: boolean;
  isSelected?: boolean;
  isEditing?: boolean;
  newContent?: boolean; // 임시 노드 플래그
}

// 편집 관련 상태 타입
export interface EditingState {
  editingNodeId: string | null;
  editingValue: string;
  originalEditValue: string;
  editingFMEANodeId: string | null;
}

// 검색 관련 상태 타입
export interface SearchState {
  term: string;
  isSearchExpanded: boolean;
  isSearching: boolean;
  isNavigating: boolean;
  originalExpandedIds: Set<string>;
}

// 팝업 관련 상태 타입
export interface PopupState {
  showDeleteConfirm: boolean;
  showNewContentConfirm: boolean;
  showAddMenu: string | null;
  showFailureModeInfo: string | null;
  nodeToDelete: { id: string; name: string } | null;
  pendingNewContent: {
    nodeId: string;
    title: string;
    originalTitle?: string; // 원래 이름 (Update 모달에서 사용)
    isEmpty: boolean;
    isNewContent: boolean;
    isFolder: boolean;
    isEscapeCancel?: boolean;
    isWhitespaceOnly?: boolean;
  } | null;
}

// 자동 번호 부여 옵션
export interface AutoNumberOptions {
  includeFailureModes: boolean;
  startFromOne: boolean;
  useHierarchicalNumbering: boolean;
}

// 내보내기 포맷 타입
export type ExportFormat = 'csv' | 'json' | 'mysql';

// 검색 결과 타입
export interface SearchResult {
  nodeId: string;
  path: string[];
  matchType: 'name' | 'content';
  snippet: string;
}

// 드래그 앤 드롭 위치 타입
export type DropPosition = 'before' | 'after' | 'inside';

// 노드 유형 타입
export type NodeType = 'majorProcess' | 'step' | 'failureMode';

// 트리 작업 타입
export type TreeOperation = 'create' | 'update' | 'delete' | 'move' | 'rename';

// 트리 변경 이벤트
export interface TreeChangeEvent {
  operation: TreeOperation;
  nodeId: string;
  oldData?: Partial<TreeNodeData>;
  newData?: Partial<TreeNodeData>;
  parentId?: string | null;
  position?: number;
}

// 선택된 아이템 타입
export interface SelectedItem {
  type: 'majorProcess' | 'step' | 'failureMode';
  majorProcessIndex?: number;
  stepIndex?: number;
  itemIndex?: number;
  isClosing?: boolean;
}

// 컴포넌트 Props 타입들
export interface RiskStepsViewProps {
  steps: StepGroup[];
  riskId?: number;
  onStepUpdate?: (updatedSteps: StepGroup[]) => void;
  selectedItem?: SelectedItem | null;
  onItemSelect?: (item: SelectedItem | null) => void;
  onDataUpdate?: () => void;
  rtUpdateEnabled?: boolean;
  // 🎯 AI 제목 추천 관련 props
  onSuggestTitleForNode?: (nodeId: string) => Promise<{ ok: boolean; message?: string }>;
  // 🎯 선택된 노드 ID를 상위로 전달
  onSelectedNodeChange?: (nodeId: string | null) => void;
  // 🎯 헤더 제목을 위한 prop
  headerTitle?: string;
  // 🎯 소제목을 위한 prop
  subtitle?: string;
  // 🎯 AI 모달에서 변경사항 적용 후 호출될 콜백
  onAfterApply?: (opts?: { expandId?: string }) => void;
}

// 매니저 클래스들이 구현해야 할 기본 인터페이스
export interface BaseManager {
  initialize(): void;
  cleanup(): void;
}

// 데이터 변환 결과 타입
export interface ConversionResult {
  success: boolean;
  data?: TreeNodeData[];
  error?: string;
  warnings?: string[];
}

// 유효성 검사 결과 타입
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} 

// Fault Tree Analysis 테이블용 타입 (확장 가능하도록 설계)
export type FaultGateType = 'and-gate' | 'or-gate';

export interface FaultAnalysisRow {
  itemId: string; // FlatItem id
  stepNumber: string;
  majorProcesses: string;
  step: string;
  failureMode: string;
  avgO: number;
  avgS: number;
  avgD: number;
  avgRPN: number;
  rankNumber: number;
  gateType: FaultGateType;
  notes?: string;
}

export interface FaultAnalysisColumnConfig {
  key: keyof FaultAnalysisRow;
  label: string;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
}