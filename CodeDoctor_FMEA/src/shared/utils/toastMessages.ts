/**
 * 트리 편집 관련 토스트 메시지 상수
 */
export const TOAST_MESSAGES = {
  // 성공 메시지
  SUCCESS: {
    ITEM_DELETED: (itemName: string) => `Item deleted: ${itemName}`,
    ITEM_ADDED: (itemName: string) => `Item Added: ${itemName}`,
    ITEM_UPDATED: (oldName: string, newName: string) => `Item updated: ${oldName} → ${newName}`,
    ITEM_UPDATED_SIMPLE: (itemName: string) => `Item updated: ${itemName}`,
    ITEM_MODIFIED: '항목이 수정되었습니다: 기존 항목명 → 새로운 항목명', // 예시용
  },

  // 정보 메시지
  INFO: {
    CHANGES_CANCELED: 'Changes have been canceled.',
    AUTO_SAVE: '정보: 데이터가 자동으로 저장됩니다. 별도 저장이 필요하지 않습니다.',
  },

  // 경고 메시지
  WARNING: {
    CREATION_CANCELED: (itemType: 'Process' | 'Failure Mode') => `${itemType} creation has been cancelled.`,
    IRREVERSIBLE_ACTION: '주의: 이 작업은 되돌릴 수 없습니다. 신중하게 진행해주세요.',
  },

  // 에러 메시지
  ERROR: {
    PROCESSING_ERROR: '항목 처리 중 오류가 발생했습니다. 다시 시도해주세요.',
  }
} as const;

/**
 * 토스트 타입
 */
export type ToastType = 'success' | 'warning' | 'info' | 'error';
