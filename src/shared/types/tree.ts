// ? 트리 구조 관련 공통 타입들
// ?? TODO: 나중에 손봐야 함 - 매니저 클래스들 정리 필요, 불필요한 타입들 제거 필요

// ? react-arborist 전용 노드 타입 (FlatItem을 상속받지만, 이미 src/entities/flatItem/model.ts로 이동됨)
// ?? TODO: 나중에 손봐야 함 - FlatItem 상속 구조 정리 필요
export interface TreeNodeData {
  // 트리 특화 필드들
  id: string;               // 고유 ID
  isOpen?: boolean;         // 폴더 열림/닫힘 상태
  isSelected?: boolean;     // 선택 상태
  isEditing?: boolean;      // 편집 상태
  newContent?: boolean;     // 새로운 노드 여부 (임시 노드인지 구분)
}

// ? 정렬 및 UI 타입들
// ?? TODO: 나중에 손봐야 함 - 실제 사용되는지 확인 필요
export type SortField = 'severity' | 'occurrence' | 'detectability' | 'rpn';
export type SortDirection = 'asc' | 'desc' | null;
export type FailureModeSortOrder = 'step-number' | 'rank-number';
