import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import { generateFailureModeId, generateFolderId } from '../../shared/utils/flatItemIdGenerator';
import type { FlatItem } from './model';

// ? FlatItem 저장소 키
const FLAT_ITEMS_STORAGE_KEY = 'flat_items';

// ? FlatItem 관리 함수들
export function getFlatItemsFromStorage(): FlatItem[] {
  try {
    const storedItems = localStorage.getItem(FLAT_ITEMS_STORAGE_KEY);
    const parsedItems = storedItems ? JSON.parse(storedItems) : [];
    
    console.log('🔍 === getFlatItemsFromStorage 디버깅 ===');
    console.log('Raw stored data:', storedItems);
    console.log('Parsed items length:', parsedItems.length);
    console.log('Parsed items:', parsedItems);
    
    // RiskGroupID별 분석
    const riskGroupIds = [...new Set(parsedItems.map((item: any) => item.riskGroupId))];
    console.log('Unique RiskGroup IDs:', riskGroupIds);
    
    riskGroupIds.forEach((riskGroupId: any) => {
      const itemsForGroup = parsedItems.filter((item: any) => item.riskGroupId === riskGroupId);
      console.log(`RiskGroup ${riskGroupId}: ${itemsForGroup.length} items`);
    });
    
    return parsedItems;
  } catch (error) {
    console.error('Failed to load flat items from storage:', error);
    return [];
  }
}

export function saveFlatItemsToStorage(flatItems: FlatItem[]): void {
  try {
    console.log('🔍 === saveFlatItemsToStorage 디버깅 ===');
    console.log('Saving flatItems length:', flatItems.length);
    console.log('Saving flatItems:', flatItems);
    
    // RiskGroupID별 분석
    const riskGroupIds = [...new Set(flatItems.map((item: any) => item.riskGroupId))];
    console.log('Unique RiskGroup IDs being saved:', riskGroupIds);
    
    riskGroupIds.forEach((riskGroupId: any) => {
      const itemsForGroup = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      console.log(`Saving RiskGroup ${riskGroupId}: ${itemsForGroup.length} items`);
    });
    
    localStorage.setItem(FLAT_ITEMS_STORAGE_KEY, JSON.stringify(flatItems));
    console.log('✅ Successfully saved to localStorage');
  } catch (error) {
    console.error('Failed to save flat items to storage:', error);
  }
}

export function getFlatItemsForRiskGroup(riskGroupId: number): FlatItem[] {
  const allItems = getFlatItemsFromStorage();
  console.log('🔍 === getFlatItemsForRiskGroup 디버깅 ===');
  console.log('Requested Risk Group ID:', riskGroupId, '(type:', typeof riskGroupId, ')');
  console.log('All Items from Storage Length:', allItems.length);
  
  // 각 아이템의 riskGroupId 타입과 값 확인
  allItems.forEach((item, index) => {
    console.log(`Item ${index + 1}: ID=${item.id}, riskGroupId=${item.riskGroupId} (type: ${typeof item.riskGroupId}), level=${item.level}`);
  });
  
  const filteredItems = allItems.filter(item => {
    const matches = item.riskGroupId === riskGroupId;
    console.log(`Item ${item.id}: riskGroupId=${item.riskGroupId} === ${riskGroupId} ? ${matches}`);
    return matches;
  });
  
  console.log('Filtered Items for Risk Group:', filteredItems);
  console.log('Filtered Items Length:', filteredItems.length);
  
  // 레벨별 분석
  const level0 = filteredItems.filter(item => item.level === 0);
  const level1 = filteredItems.filter(item => item.level === 1);
  const level2 = filteredItems.filter(item => item.level === 2);
  console.log('Level 0 (Major Process):', level0.length);
  console.log('Level 1 (Step):', level1.length);
  console.log('Level 2 (Failure Mode):', level2.length);
  
  // 타입 불일치 확인
  const typeMismatches = allItems.filter(item => item.riskGroupId != riskGroupId);
  console.log('Type mismatches (loose equality):', typeMismatches.length);
  
  return filteredItems;
}

// ? 특정 레벨을 사용하는 FlatItem들을 가져오는 함수
export function getFlatItemsByLevel(level: number): FlatItem[] {
  const allItems = getFlatItemsFromStorage();
  return allItems.filter(item => item.level === level);
}

// ? 특정 레벨을 사용하는 FlatItem들의 개수를 가져오는 함수
export function getFlatItemCountByLevel(level: number): number {
  const items = getFlatItemsByLevel(level);
  return items.length;
}

export function addFlatItem(riskGroupId: number, parentId: string | null, name: string, isFolder: boolean): FlatItem {
  console.log('🔍 === addFlatItem 디버깅 ===');
  console.log('Input parameters:', { riskGroupId, parentId, name, isFolder });
  console.log('riskGroupId type:', typeof riskGroupId);
  
  const id = isFolder ? generateFolderId() : generateFailureModeId(riskGroupId);
  const timestamp = getCurrentTimestamp();
  
  // ? level 자동 계산: 부모가 없으면 0, 있으면 부모 level + 1
  const allItems = getFlatItemsFromStorage();
  let level = 0;
  if (parentId) {
    const parent = allItems.find(item => item.id === parentId);
    console.log('Parent found:', parent);
    level = parent ? parent.level + 1 : 0;
  }
  
  console.log('Calculated level:', level);
  
  // 같은 부모의 자식들 중 최대 order 찾기
  const siblings = allItems.filter(item => item.riskGroupId === riskGroupId && item.parentId === parentId);
  const maxOrder = siblings.length > 0 ? Math.max(...siblings.map(item => item.order)) : -1;
  
  // ? stepOrder 자동 계산: Failure Mode인 경우에만
  let stepOrder: number | undefined;
  if (!isFolder && level > 0) { // Failure Mode이고 Step 하위에 있는 경우
    // 같은 Step 하위의 Failure Mode들 중 최대 stepOrder 찾기
    const failureModeItems = allItems.filter(item => 
      item.riskGroupId === riskGroupId && 
      item.level === level && 
      item.parentId === parentId
    );
    
    const maxStepOrder = failureModeItems.length > 0 
      ? Math.max(...failureModeItems.map(item => item.stepOrder || 0))
      : 0;
    
    stepOrder = maxStepOrder + 1;
  }
  
  const newItem: FlatItem = {
    id,
    riskGroupId,
    name,
    level, // ? 자동 계산된 level
    parentId,
    isFolder,
    order: maxOrder + 1,
    stepOrder, // ? 자동 계산된 stepOrder
    createdAt: timestamp,
    updatedAt: timestamp
  };
  
  console.log('Created new item:', newItem);
  console.log('New item riskGroupId type:', typeof newItem.riskGroupId);
  
  const updatedItems = [...allItems, newItem];
  console.log('Updated items length:', updatedItems.length);
  saveFlatItemsToStorage(updatedItems);
  
  return newItem;
}

export function updateFlatItem(itemId: string, updates: Partial<FlatItem>): FlatItem | null {
  const allItems = getFlatItemsFromStorage();
  const itemIndex = allItems.findIndex(item => item.id === itemId);
  
  if (itemIndex === -1) return null;
  
  const updatedItem = {
    ...allItems[itemIndex],
    ...updates,
    updatedAt: getCurrentTimestamp()
  };
  
  const updatedItems = [
    ...allItems.slice(0, itemIndex),
    updatedItem,
    ...allItems.slice(itemIndex + 1)
  ];
  
  saveFlatItemsToStorage(updatedItems);
  return updatedItem;
}

export function deleteFlatItem(itemId: string): boolean {
  const allItems = getFlatItemsFromStorage();
  
  // 재귀적으로 자식들 찾기
  const findAllChildren = (parentId: string): string[] => {
    const children = allItems.filter(item => item.parentId === parentId);
    let allChildIds: string[] = [];
    
    children.forEach(child => {
      allChildIds.push(child.id);
      allChildIds = allChildIds.concat(findAllChildren(child.id));
    });
    
    return allChildIds;
  };
  
  const childIds = findAllChildren(itemId);
  const idsToDelete = [itemId, ...childIds];
  
  const filteredItems = allItems.filter(item => !idsToDelete.includes(item.id));
  saveFlatItemsToStorage(filteredItems);
  
  return true;
}

export function deleteFlatItemsForRiskGroup(riskGroupId: number): void {
  const allItems = getFlatItemsFromStorage();
  const filteredItems = allItems.filter(item => item.riskGroupId !== riskGroupId);
  saveFlatItemsToStorage(filteredItems);
}

// ? 디버깅용 함수들
export function debugFlatItemsStorage(): void {
  const allItems = getFlatItemsFromStorage();
  console.log('🔍 Storage:', FLAT_ITEMS_STORAGE_KEY, '| Total Items:', allItems.length);
}

export function debugFlatItemsForRiskGroup(riskGroupId: number): void {
  const allItems = getFlatItemsFromStorage();
  const itemsForRiskGroup = allItems.filter(item => item.riskGroupId === riskGroupId);
  
  if (itemsForRiskGroup.length === 0) {
    console.log('❌ No items found for RiskGroup', riskGroupId);
    console.log('Available riskGroupIds in storage:', [...new Set(allItems.map(item => item.riskGroupId))]);
  }
}
