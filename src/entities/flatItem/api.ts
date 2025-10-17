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
    
    return parsedItems;
  } catch (error) {
    console.error('Failed to load flat items from storage:', error);
    return [];
  }
}

export function saveFlatItemsToStorage(flatItems: FlatItem[]): void {
  try {
    localStorage.setItem(FLAT_ITEMS_STORAGE_KEY, JSON.stringify(flatItems));
  } catch (error) {
    console.error('Failed to save flat items to storage:', error);
  }
}

export function getFlatItemsForRiskGroup(riskGroupId: number): FlatItem[] {
  const allItems = getFlatItemsFromStorage();
  const filteredItems = allItems.filter(item => item.riskGroupId === riskGroupId);
  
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

  // FlatItem 추가 이벤트 발생
  window.dispatchEvent(new CustomEvent('flatItemAdded', {
    detail: { newItem, parentId }
  }));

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

  // FlatItem 업데이트 이벤트 발생
  window.dispatchEvent(new CustomEvent('flatItemUpdated', {
    detail: { itemId, updatedItem }
  }));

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

  // FlatItem 삭제 이벤트 발생
  window.dispatchEvent(new CustomEvent('flatItemDeleted', {
    detail: { itemId, deletedIds: idsToDelete }
  }));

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
