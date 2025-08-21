import { getCurrentTimestamp } from './formatDate';

/**
 * 🎯 RiskGroup ID 자동 증가 관리자
 * RiskGroup 테이블의 자동 증가 ID (1, 2, 3...)를 관리합니다.
 */

// 🎯 인덱싱 인터페이스
interface RiskGroupIndex {
  nextId: number;
  createdGroups: number[];
  lastUpdated: string;
}

// 🎯 로컬 스토리지 키
const RISK_GROUP_INDEX_KEY = 'risk_group_index';

// 🎯 Risk Group 인덱스 관리 함수들
function getRiskGroupIndexFromStorage(): RiskGroupIndex {
  try {
    const stored = localStorage.getItem(RISK_GROUP_INDEX_KEY);
    return stored ? JSON.parse(stored) : { nextId: 1, createdGroups: [], lastUpdated: getCurrentTimestamp() };
  } catch (error) {
    console.error('Failed to load risk group index from storage:', error);
    return { nextId: 1, createdGroups: [], lastUpdated: getCurrentTimestamp() };
  }
}

function saveRiskGroupIndexToStorage(index: RiskGroupIndex): void {
  try {
    localStorage.setItem(RISK_GROUP_INDEX_KEY, JSON.stringify(index));
  } catch (error) {
    console.error('Failed to save risk group index to storage:', error);
  }
}



// 🎯 Risk Group ID 생성
export function generateRiskGroupId(): number {
  const index = getRiskGroupIndexFromStorage();
  const newId = index.nextId;
  
  const updatedIndex: RiskGroupIndex = {
    nextId: newId + 1,
    createdGroups: [...index.createdGroups, newId],
    lastUpdated: getCurrentTimestamp()
  };
  
  saveRiskGroupIndexToStorage(updatedIndex);
  return newId;
}

// 🎯 인덱스 초기화 함수
export function clearIndexStorage(): void {
  try {
    localStorage.removeItem(RISK_GROUP_INDEX_KEY);

    console.log('🗑️ Risk Group ID 인덱스가 초기화되었습니다.');
  } catch (error) {
    console.error('❌ ID 인덱스 초기화 실패:', error);
  }
} 