// ? FMEA 관련 API 함수들

import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import { generateFailureModeId } from '../../shared/utils/flatItemIdGenerator';
import type { FMEAItem, FMEATableItem } from './model';
import type { FlatItem } from '../flatItem';

// ? FMEA 저장소 키
const FMEA_STORAGE_KEY = 'fmeaData';

// ? FMEA 관리 함수들
export function getFMEAItemsFromStorage(): FMEAItem[] {
  try {
    const storedItems = localStorage.getItem(FMEA_STORAGE_KEY);
    return storedItems ? JSON.parse(storedItems) : [];
  } catch (error) {
    console.error('Failed to load FMEA items from storage:', error);
    return [];
  }
}

export function saveFMEAItemsToStorage(fmeaItems: FMEAItem[]): void {
  try {
    localStorage.setItem(FMEA_STORAGE_KEY, JSON.stringify(fmeaItems));
  } catch (error) {
    console.error('Failed to save FMEA items to storage:', error);
  }
}

export function getFMEAItemsForRiskGroup(riskGroupId: number): FMEAItem[] {
  const allItems = getFMEAItemsFromStorage();
  return allItems.filter(item => item.riskGroupId === riskGroupId);
}

// 검색 유틸: 특정 Risk Group 내 효과(Effects) 목록 추출
export function listDistinctEffectsForRiskGroup(riskGroupId: number): string[] {
  const items = getFMEAItemsForRiskGroup(riskGroupId);
  const set = new Set<string>();
  items.forEach(it => {
    const eff = (it.potentialEffectsOfFailure || '').trim();
    if (eff.length > 0) set.add(eff);
  });
  return Array.from(set).sort();
}

// 검색 유틸: Effect 값으로 FMEA 항목 필터링
export function searchFMEAByEffect(riskGroupId: number, effect: string): FMEAItem[] {
  const target = (effect || '').trim();
  if (!target) return [];
  return getFMEAItemsForRiskGroup(riskGroupId).filter(
    it => (it.potentialEffectsOfFailure || '').trim() === target
  );
}

export function getFMEAItemById(id: string): FMEAItem | null {
  const allItems = getFMEAItemsFromStorage();
  return allItems.find(item => item.id === id) || null;
}

// FMEA 테이블 표시용 데이터 생성 (FlatItem 정보 포함)
export function getFMEATableItems(riskGroupId: number): FMEATableItem[] {
  const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
  
  return fmeaItems.map(fmeaItem => {
    return {
      ...fmeaItem
    };
  });
}

// 표시용 이름을 동적으로 생성하는 헬퍼 함수들
export function getMajorProcessName(flatItemId: string, flatItems: FlatItem[]): string {
  console.log('🔍 === getMajorProcessName 디버깅 ===');
  console.log('flatItemId:', flatItemId);
  console.log('flatItems length:', flatItems.length);
  
  const majorProcess = findMajorProcess(flatItemId, flatItems);
  const result = majorProcess?.name || 'Unknown';
  
  console.log('Major Process Name Result:', result);
  return result;
}

export function getStepName(flatItemId: string, flatItems: FlatItem[]): string {
  console.log('🔍 === getStepName 디버깅 ===');
  console.log('flatItemId:', flatItemId);
  console.log('flatItems length:', flatItems.length);
  
  const step = flatItems.find(item => item.id === flatItemId);
  const result = step?.name || 'Unknown';
  
  console.log('Step Name Result:', result);
  return result;
}

// Major Process 찾기 (재귀적으로 상위로 이동)
function findMajorProcess(flatItemId: string, flatItems: FlatItem[]): FlatItem | null {
  console.log('🔍 === findMajorProcess 디버깅 ===');
  console.log('Looking for Major Process for flatItemId:', flatItemId);
  console.log('Available flatItems:', flatItems.length);
  
  const step = flatItems.find(item => item.id === flatItemId);
  console.log('Found step:', step);
  
  if (!step) {
    console.log('❌ Step not found');
    return null;
  }
  
  console.log('Step details:', {
    id: step.id,
    name: step.name,
    level: step.level,
    parentId: step.parentId,
    isFolder: step.isFolder
  });
  
  // Major Process는 isFolder: true이고 parentId가 null인 항목
  if (step.isFolder && step.parentId === null) {
    console.log('✅ Found Major Process:', step.name);
    return step;
  }
  
  // 부모를 찾아서 재귀적으로 Major Process 찾기
  if (step.parentId) {
    console.log('Looking for parent:', step.parentId);
    return findMajorProcess(step.parentId, flatItems);
  }
  
  console.log('❌ No Major Process found');
  return null;
}

// 새 FMEA 항목 추가
export function addFMEAItem(
  riskGroupId: number, 
  fmeaData: Partial<FMEAItem>
): FMEAItem {
  const id = generateFailureModeId(riskGroupId);
  const timestamp = getCurrentTimestamp();
  
  // RPN 계산
  const avgRPN = (fmeaData.avgO || 1) * (fmeaData.avgS || 1) * (fmeaData.avgD || 1);
  
  // rankNumber 처리: CSV에서 파싱된 값이 있으면 사용, 없으면 자동 생성
  let rankNumber: number;
  if (fmeaData.rankNumber !== undefined && fmeaData.rankNumber > 0) {
    // CSV에서 파싱된 rankNumber 사용
    rankNumber = fmeaData.rankNumber;
  } else {
    // 자동으로 rankNumber 생성 (기존 항목 중 가장 높은 rank + 1)
    const existingItems = getFMEAItemsForRiskGroup(riskGroupId);
    const maxRank = existingItems.length > 0 ? Math.max(...existingItems.map(item => item.rankNumber || 0)) : 0;
    rankNumber = maxRank + 1;
  }
  
  const newFMEAItem: FMEAItem = {
    id,
    riskGroupId,
    flatItemId: fmeaData.flatItemId || '',
    potentialFailureModes: fmeaData.potentialFailureModes || '',
    potentialCausesOfFailure: fmeaData.potentialCausesOfFailure || '',
    potentialEffectsOfFailure: fmeaData.potentialEffectsOfFailure || '',
    avgO: fmeaData.avgO || 1,
    avgS: fmeaData.avgS || 1,
    avgD: fmeaData.avgD || 1,
    avgRPN,
    rankNumber,
    notes: fmeaData.notes || '',
    createdAt: timestamp,
    updatedAt: timestamp
  };
  
  const updatedItems = [...getFMEAItemsFromStorage(), newFMEAItem];
  saveFMEAItemsToStorage(updatedItems);
  
  return newFMEAItem;
}

// FMEA 항목 업데이트
export function updateFMEAItem(id: string, updates: Partial<FMEAItem>): FMEAItem | null {
  const allItems = getFMEAItemsFromStorage();
  const itemIndex = allItems.findIndex(item => item.id === id);
  
  if (itemIndex === -1) return null;
  
  const updatedItem = {
    ...allItems[itemIndex],
    ...updates,
    updatedAt: getCurrentTimestamp()
  };
  
  // RPN 자동 계산
  if (updates.avgO !== undefined || updates.avgS !== undefined || updates.avgD !== undefined) {
    const o = updates.avgO ?? allItems[itemIndex].avgO;
    const s = updates.avgS ?? allItems[itemIndex].avgS;
    const d = updates.avgD ?? allItems[itemIndex].avgD;
    updatedItem.avgRPN = o * s * d;
  }
  
  const updatedItems = [
    ...allItems.slice(0, itemIndex),
    updatedItem,
    ...allItems.slice(itemIndex + 1)
  ];
  
  saveFMEAItemsToStorage(updatedItems);
  
  // RPN이 변경되었으면 해당 Risk Group의 rank 재계산
  if (updates.avgO !== undefined || updates.avgS !== undefined || updates.avgD !== undefined) {
    recalculateAllRanks(updatedItem.riskGroupId);
  }
  
  return updatedItem;
}

// FMEA 항목 삭제
export function deleteFMEAItem(id: string): boolean {
  const allItems = getFMEAItemsFromStorage();
  const itemToDelete = allItems.find(item => item.id === id);
  
  if (!itemToDelete) return false;
  
  const filteredItems = allItems.filter(item => item.id !== id);
  saveFMEAItemsToStorage(filteredItems);
  
  // 삭제 후 해당 Risk Group의 rank 재계산
  recalculateAllRanks(itemToDelete.riskGroupId);
  
  return true;
}

// 모든 FMEA 항목의 rank 재계산 (RPN 기준으로 내림차순 정렬)
export function recalculateAllRanks(riskGroupId: number): void {
  try {
    const allItems = getFMEAItemsFromStorage();
    const riskGroupItems = allItems.filter(item => item.riskGroupId === riskGroupId);
    
    if (riskGroupItems.length === 0) return;
    
    // RPN 기준으로 내림차순 정렬 후 rankNumber 할당
    const sortedItems = riskGroupItems
      .sort((a, b) => b.avgRPN - a.avgRPN)
      .map((item, index) => ({
        ...item,
        rankNumber: index + 1,
        updatedAt: getCurrentTimestamp()
      }));
    
    // 전체 목록에서 해당 Risk Group 항목들만 업데이트
    const otherItems = allItems.filter(item => item.riskGroupId !== riskGroupId);
    const updatedAllItems = [...otherItems, ...sortedItems];
    
    saveFMEAItemsToStorage(updatedAllItems);
    
    console.log(`✅ Risk Group ${riskGroupId}의 ${sortedItems.length}개 FMEA 항목 rank 재계산 완료`);
  } catch (error) {
    console.error('❌ FMEA 항목 rank 재계산 실패:', error);
  }
}

// Risk Group의 모든 FMEA 항목 삭제
export function deleteFMEAItemsForRiskGroup(riskGroupId: number): void {
  const allItems = getFMEAItemsFromStorage();
  const filteredItems = allItems.filter(item => item.riskGroupId !== riskGroupId);
  saveFMEAItemsToStorage(filteredItems);
}
