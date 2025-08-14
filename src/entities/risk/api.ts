import { formatDateTime } from '../../shared/utils/formatDate';
import { deleteRiskIndexNoStorage, generateFailureModeId, generateFolderId } from '../../shared/utils/idGenerator';
import type { FlatItem, RiskData, StepGroup, LevelTag } from './model';

// 로컬 스토리지 키
const STORAGE_KEY = 'risk_analyses_data';
const FLAT_ITEMS_STORAGE_KEY = 'flat_items';
const LEVEL_TAGS_STORAGE_KEY = 'level_tags'; // 🎯 레벨 태그 저장소 키

// 🎯 새로운 로컬 스토리지 키
const RISK_GROUPS_STORAGE_KEY = 'risk_groups';
const RISKS_STORAGE_KEY = 'risks';
const RISK_GROUP_INDEX_KEY = 'risk_group_index';
const RISK_INDEX_KEY = 'risk_index';

// 🎯 Risk Group 인터페이스
export interface RiskGroup {
  id: number;
  name: string;
  description: string;
  riskCount: number;
  status: 'active' | 'inactive' | 'archived';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastModifiedBy: string;
}

// 🎯 Risk 인터페이스 (기존 RiskData와 유사하지만 riskGroupId 추가)
export interface Risk {
  id: number;
  riskGroupId: number; // 🎯 외래키: Risk Group에 연결
  name: string;
  total: number;
  green: number;
  yellow: number;
  red: number;
  neff: number;
  version: number;
  updated: string;
  status: 'Draft' | 'Pending';
  note: string;
  patientsPerYear: number;
  period: number;
  currency: string;
  nextDueDate: string;
  finalGoal: string;
  steps: StepGroup[];
}

// 🎯 인덱싱 인터페이스
interface RiskGroupIndex {
  nextId: number;
  createdGroups: number[];
  lastUpdated: string;
}

interface RiskIndex {
  nextId: number;
  createdRisks: number[];
  lastUpdated: string;
}

// 🎯 샘플 데이터 제거 - 실제 데이터만 사용

// 🎯 현재 타임스탬프 생성
export function getCurrentTimestamp(): string {
  return formatDateTime(new Date());
}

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

// 🎯 Risk 인덱스 관리 함수들
function getRiskIndexFromStorage(): RiskIndex {
  try {
    const stored = localStorage.getItem(RISK_INDEX_KEY);
    return stored ? JSON.parse(stored) : { nextId: 1, createdRisks: [], lastUpdated: getCurrentTimestamp() };
  } catch (error) {
    console.error('Failed to load risk index from storage:', error);
    return { nextId: 1, createdRisks: [], lastUpdated: getCurrentTimestamp() };
  }
}

function saveRiskIndexToStorage(index: RiskIndex): void {
  try {
    localStorage.setItem(RISK_INDEX_KEY, JSON.stringify(index));
  } catch (error) {
    console.error('Failed to save risk index to storage:', error);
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

// 🎯 Risk ID 생성
export function generateRiskId(): number {
  const index = getRiskIndexFromStorage();
  const newId = index.nextId;
  
  const updatedIndex: RiskIndex = {
    nextId: newId + 1,
    createdRisks: [...index.createdRisks, newId],
    lastUpdated: getCurrentTimestamp()
  };
  
  saveRiskIndexToStorage(updatedIndex);
  return newId;
}

// 🎯 Risk 관리 함수들
export function getRisksFromStorage(): RiskData[] {
  try {
    const storedRisks = localStorage.getItem(STORAGE_KEY);
    return storedRisks ? JSON.parse(storedRisks) : [];
  } catch (error) {
    console.error('Failed to load risks from storage:', error);
    return [];
  }
}

export function saveRisksToStorage(risks: RiskData[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(risks));
  } catch (error) {
    console.error('Failed to save risks to storage:', error);
  }
}

// 🎯 새로운 Risk Group 관리 함수들
export function getRiskGroupsFromStorage(): RiskGroup[] {
  try {
    const storedGroups = localStorage.getItem(RISK_GROUPS_STORAGE_KEY);
    return storedGroups ? JSON.parse(storedGroups) : [];
  } catch (error) {
    console.error('Failed to load risk groups from storage:', error);
    return [];
  }
}

export function saveRiskGroupsToStorage(riskGroups: RiskGroup[]): void {
  try {
    localStorage.setItem(RISK_GROUPS_STORAGE_KEY, JSON.stringify(riskGroups));
  } catch (error) {
    console.error('Failed to save risk groups to storage:', error);
  }
}

// 🎯 새로운 Risk 관리 함수들
export function getRisksFromStorageNew(): Risk[] {
  try {
    const storedRisks = localStorage.getItem(RISKS_STORAGE_KEY);
    return storedRisks ? JSON.parse(storedRisks) : [];
  } catch (error) {
    console.error('Failed to load risks from storage:', error);
    return [];
  }
}

export function saveRisksToStorageNew(risks: Risk[]): void {
  try {
    localStorage.setItem(RISKS_STORAGE_KEY, JSON.stringify(risks));
  } catch (error) {
    console.error('Failed to save risks to storage:', error);
  }
}

// 🎯 Risk Group CRUD 함수들
export function getRiskGroupById(id: number): RiskGroup | undefined {
  const riskGroups = getRiskGroupsFromStorage();
  return riskGroups.find(group => group.id === id);
}

export function addRiskGroup(riskGroupData: Partial<RiskGroup>): RiskGroup {
  const riskGroups = getRiskGroupsFromStorage();
  const newId = riskGroupData.id || generateRiskGroupId();
  
  const newRiskGroup: RiskGroup = {
    id: newId,
    name: riskGroupData.name || 'New Risk Group',
    description: riskGroupData.description || '',
    riskCount: riskGroupData.riskCount || 0,
    status: riskGroupData.status || 'active',
    createdAt: riskGroupData.createdAt || getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp(),
    createdBy: riskGroupData.createdBy || 'system',
    lastModifiedBy: riskGroupData.lastModifiedBy || 'system',
  };
  
  const updatedRiskGroups = [...riskGroups, newRiskGroup];
  saveRiskGroupsToStorage(updatedRiskGroups);
  
  // 🎯 Risk Group 생성 시 기본 LevelTag 자동 할당 (1회만)
  try {
    const existingLevelTags = getLevelTagsFromStorage();
    
    // 해당 Risk Group에 대한 LevelTag가 이미 있는지 확인
    const hasExistingTags = existingLevelTags.some(tag => 
      tag.riskGroupId === newId
    );
    
    // 없으면 기본 LevelTag 할당
    if (!hasExistingTags) {
      const newLevelTags = defaultLevelTags.map(tag => ({
        ...tag,
        id: Date.now() + Math.random(), // 고유 ID 생성
        riskGroupId: newId, // 🎯 Risk Group과 연결
        createdAt: getCurrentTimestamp(),
        updatedAt: getCurrentTimestamp()
      }));
      
      // 기존 LevelTag에 새로 생성된 것들 추가
      const updatedLevelTags = [...existingLevelTags, ...newLevelTags];
      saveLevelTagsToStorage(updatedLevelTags);
      
      console.log(`✅ Risk Group ${newId}에 기본 LevelTag 자동 할당 완료`);
    }
  } catch (levelTagError) {
    console.warn('LevelTag 자동 할당 실패:', levelTagError);
    // LevelTag 할당 실패해도 Risk Group 생성은 계속 진행
  }
  
  return newRiskGroup;
}

export function updateRiskGroup(id: number, updates: Partial<RiskGroup>): RiskGroup | null {
  const riskGroups = getRiskGroupsFromStorage();
  const groupIndex = riskGroups.findIndex(group => group.id === id);
  
  if (groupIndex === -1) return null;
  
  const updatedRiskGroup = {
    ...riskGroups[groupIndex],
    ...updates,
    updatedAt: getCurrentTimestamp(),
    lastModifiedBy: updates.lastModifiedBy || riskGroups[groupIndex].lastModifiedBy
  };
  
  const updatedRiskGroups = [
    ...riskGroups.slice(0, groupIndex),
    updatedRiskGroup,
    ...riskGroups.slice(groupIndex + 1)
  ];
  
  saveRiskGroupsToStorage(updatedRiskGroups);
  return updatedRiskGroup;
}

export function deleteRiskGroup(id: number): boolean {
  const riskGroups = getRiskGroupsFromStorage();
  const filteredGroups = riskGroups.filter(group => group.id !== id);
  
  if (filteredGroups.length === riskGroups.length) {
    return false; // 삭제할 그룹이 없음
  }
  
  saveRiskGroupsToStorage(filteredGroups);
  
  // 🎯 해당 Risk Group에 속한 Risk들도 삭제
  const risks = getRisksFromStorageNew();
  const filteredRisks = risks.filter(risk => risk.riskGroupId !== id);
  saveRisksToStorageNew(filteredRisks);
  
  return true;
}

// 🎯 Risk CRUD 함수들 (새로운 구조)
export function getRiskById(id: number): Risk | undefined {
  const risks = getRisksFromStorageNew();
  return risks.find(risk => risk.id === id);
}

export function getRisksByRiskGroupId(riskGroupId: number): Risk[] {
  const risks = getRisksFromStorageNew();
  return risks.filter(risk => risk.riskGroupId === riskGroupId);
}

export function addRisk(riskData: Partial<Risk>): Risk {
  const risks = getRisksFromStorageNew();
  const newId = riskData.id || generateRiskId();
  
  const newRisk: Risk = {
    id: newId,
    riskGroupId: riskData.riskGroupId || 0,
    name: riskData.name || 'New Risk',
    total: riskData.total || 0,
    green: riskData.green || 0,
    yellow: riskData.yellow || 0,
    red: riskData.red || 0,
    neff: riskData.neff || 0,
    version: riskData.version || 1,
    updated: getCurrentTimestamp(),
    status: riskData.status || 'Draft',
    note: riskData.note || '',
    patientsPerYear: riskData.patientsPerYear || 0,
    period: riskData.period || 1,
    currency: riskData.currency || '$',
    nextDueDate: riskData.nextDueDate || '',
    finalGoal: riskData.finalGoal || 'Successful Treatment',
    steps: riskData.steps || [],
  };
  
  const updatedRisks = [...risks, newRisk];
  saveRisksToStorageNew(updatedRisks);
  
  // 🎯 Risk Group의 riskCount 업데이트
  updateRiskGroupCount(newRisk.riskGroupId);
  
  return newRisk;
}

export function updateRisk(id: number, updates: Partial<Risk>): Risk | null {
  const risks = getRisksFromStorageNew();
  const riskIndex = risks.findIndex(risk => risk.id === id);
  
  if (riskIndex === -1) return null;
  
  const updatedRisk = {
    ...risks[riskIndex],
    ...updates,
    updated: getCurrentTimestamp()
  };
  
  const updatedRisks = [
    ...risks.slice(0, riskIndex),
    updatedRisk,
    ...risks.slice(riskIndex + 1)
  ];
  
  saveRisksToStorageNew(updatedRisks);
  
  // 🎯 Risk Group의 riskCount 업데이트
  updateRiskGroupCount(updatedRisk.riskGroupId);
  
  return updatedRisk;
}

export function deleteRisk(id: number): boolean {
  const risks = getRisksFromStorageNew();
  const riskToDelete = risks.find(risk => risk.id === id);
  
  if (!riskToDelete) return false;
  
  const filteredRisks = risks.filter(risk => risk.id !== id);
  saveRisksToStorageNew(filteredRisks);
  
  // 🎯 Risk Group의 riskCount 업데이트
  updateRiskGroupCount(riskToDelete.riskGroupId);
  
  return true;
}

// 🎯 Risk Group의 riskCount 자동 업데이트
function updateRiskGroupCount(riskGroupId: number): void {
  const risks = getRisksByRiskGroupId(riskGroupId);
  const riskCount = risks.length;
  
  updateRiskGroup(riskGroupId, { riskCount });
}

// 🎯 FlatItem 관리 함수들
export function getFlatItemsFromStorage(): FlatItem[] {
  try {
    const storedItems = localStorage.getItem(FLAT_ITEMS_STORAGE_KEY);
    return storedItems ? JSON.parse(storedItems) : [];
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
  return allItems.filter(item => item.riskGroupId === riskGroupId);
}

// 🎯 특정 레벨을 사용하는 FlatItem들을 가져오는 함수
export function getFlatItemsByLevel(level: number): FlatItem[] {
  const allItems = getFlatItemsFromStorage();
  return allItems.filter(item => item.level === level);
}

// 🎯 특정 레벨을 사용하는 FlatItem들의 개수를 가져오는 함수
export function getFlatItemCountByLevel(level: number): number {
  const items = getFlatItemsByLevel(level);
  return items.length;
}

export function addFlatItem(riskGroupId: number, parentId: string | null, name: string, isFolder: boolean): FlatItem {
  const id = isFolder ? generateFolderId() : generateFailureModeId(riskGroupId);
  const timestamp = getCurrentTimestamp();
  
  // 🎯 level 자동 계산: 부모가 없으면 0, 있으면 부모 level + 1
  const allItems = getFlatItemsFromStorage();
  let level = 0;
  if (parentId) {
    const parent = allItems.find(item => item.id === parentId);
    level = parent ? parent.level + 1 : 0;
  }
  
  // 같은 부모의 자식들 중 최대 order 찾기
  const siblings = allItems.filter(item => item.riskGroupId === riskGroupId && item.parentId === parentId);
  const maxOrder = siblings.length > 0 ? Math.max(...siblings.map(item => item.order)) : -1;
  
  const newItem: FlatItem = {
    id,
    riskGroupId,
    name,
    level, // 🎯 자동 계산된 level
    parentId,
    isFolder,
    order: maxOrder + 1,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  
  const updatedItems = [...allItems, newItem];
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
  // 🎯 Risk ID 관련 정리 로직 제거 (더 이상 필요 없음)
}

// 🎯 레벨 태그 기본 데이터 (초기값)
export const defaultLevelTags: Omit<LevelTag, 'riskGroupId'>[] = [
  {
    id: 1,
    level: 0,
    name: 'Major Process',
    description: '주요 프로세스 단계',
    color: '#3B82F6',
    icon: '🏭',
    isActive: true,
    order: 1,
    createdAt: getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp()
  },
  {
    id: 2,
    level: 1,
    name: 'Step',
    description: '세부 단계',
    color: '#10B981',
    icon: '⚙️',
    isActive: true,
    order: 2,
    createdAt: getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp()
  },
  {
    id: 3,
    level: 2,
    name: 'Failure Mode',
    description: '실패 모드',
    color: '#EF4444',
    icon: '⚠️',
    isActive: true,
    order: 3,
    createdAt: getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp()
  }
];

// 🎯 레벨 태그 관리 함수들
export function getLevelTagsFromStorage(): LevelTag[] {
  try {
    const stored = localStorage.getItem(LEVEL_TAGS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : defaultLevelTags;
  } catch (error) {
    console.error('Failed to load level tags from storage:', error);
    return defaultLevelTags;
  }
}

export function saveLevelTagsToStorage(levelTags: LevelTag[]): void {
  try {
    localStorage.setItem(LEVEL_TAGS_STORAGE_KEY, JSON.stringify(levelTags));
  } catch (error) {
    console.error('Failed to save level tags to storage:', error);
  }
}

export function getLevelTagById(id: number): LevelTag | undefined {
  const levelTags = getLevelTagsFromStorage();
  return levelTags.find(tag => tag.id === id);
}

export function getLevelTagByLevel(level: number, riskGroupId?: number): LevelTag | undefined {
  const levelTags = getLevelTagsFromStorage();
  return levelTags.find(tag => 
    tag.level === level && 
    tag.isActive && 
    (riskGroupId === undefined || tag.riskGroupId === riskGroupId)
  );
}

// 🎯 Risk Group별 LevelTag 가져오기
export function getLevelTagsByRiskGroup(riskGroupId: number): LevelTag[] {
  const levelTags = getLevelTagsFromStorage();
  return levelTags.filter(tag => tag.riskGroupId === riskGroupId);
}

export function addLevelTag(levelTagData: Partial<LevelTag>): LevelTag {
  const levelTags = getLevelTagsFromStorage();
  const newId = levelTagData.id || Math.max(...levelTags.map(tag => tag.id), 0) + 1;
  
  const newLevelTag: LevelTag = {
    id: newId,
    level: levelTagData.level || 0,
    name: levelTagData.name || 'New Level Tag',
    description: levelTagData.description || '',
    color: levelTagData.color || '#6B7280',
    icon: levelTagData.icon || '🏷️',
    isActive: levelTagData.isActive !== undefined ? levelTagData.isActive : true,
    order: levelTagData.order || levelTags.length + 1,
    riskGroupId: levelTagData.riskGroupId || 0, // 🎯 Risk Group ID 추가
    createdAt: levelTagData.createdAt || getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp()
  };
  
  const updatedLevelTags = [...levelTags, newLevelTag];
  saveLevelTagsToStorage(updatedLevelTags);
  
  return newLevelTag;
}

export function updateLevelTag(id: number, updates: Partial<LevelTag>): LevelTag | null {
  const levelTags = getLevelTagsFromStorage();
  const tagIndex = levelTags.findIndex(tag => tag.id === id);
  
  if (tagIndex === -1) return null;
  
  const updatedLevelTag = {
    ...levelTags[tagIndex],
    ...updates,
    updatedAt: getCurrentTimestamp()
  };
  
  const updatedLevelTags = [
    ...levelTags.slice(0, tagIndex),
    updatedLevelTag,
    ...levelTags.slice(tagIndex + 1)
  ];
  
  saveLevelTagsToStorage(updatedLevelTags);
  return updatedLevelTag;
}

export function deleteLevelTag(id: number): boolean {
  const levelTags = getLevelTagsFromStorage();
  const tagToDelete = levelTags.find(tag => tag.id === id);
  
  if (!tagToDelete) {
    return false; // 삭제할 태그가 없음
  }
  
  // 🎯 디버깅을 위한 로그
  console.log('🔍 LevelTag 삭제 시도:', {
    id: tagToDelete.id,
    name: tagToDelete.name,
    level: tagToDelete.level,
    riskGroupId: tagToDelete.riskGroupId
  });
  
  // 🎯 삭제 제한 로직: 해당 레벨에 객체가 있으면 삭제 불가
  const flatItems = getFlatItemsFromStorage();
  
  // 🎯 디버깅: 모든 FlatItem의 level 확인
  console.log('🔍 모든 FlatItem의 level:', flatItems.map(item => ({
    id: item.id,
    name: item.name,
    level: item.level,
    riskId: item.riskId
  })));
  
  // 🎯 해당 LevelTag의 level과 동일한 level을 가진 FlatItem이 있는지 확인
  const hasObjectsAtLevel = flatItems.some(item => {
    // FlatItem의 level이 삭제하려는 LevelTag의 level과 동일한지 확인
    return item.level === tagToDelete.level;
  });
  
  if (hasObjectsAtLevel) {
    // 🎯 사용중인 객체들의 상세 정보 로깅
    const usedObjects = flatItems.filter(item => item.level === tagToDelete.level);
    
    console.warn(`⚠️ Level ${tagToDelete.level} ("${tagToDelete.name}")에 ${usedObjects.length}개의 객체가 존재하여 삭제할 수 없습니다.`);
    console.warn('사용중인 객체들:', usedObjects.map(item => ({
      id: item.id,
      name: item.name,
      level: item.level,
      riskId: item.riskId
    })));
    return false;
  }
  
  const filteredTags = levelTags.filter(tag => tag.id !== id);
  saveLevelTagsToStorage(filteredTags);
  return true;
}

export function reorderLevelTags(newOrder: number[]): boolean {
  try {
    const levelTags = getLevelTagsFromStorage();
    const reorderedTags = newOrder.map((id, index) => {
      const tag = levelTags.find(t => t.id === id);
      return tag ? { ...tag, order: index + 1, updatedAt: getCurrentTimestamp() } : null;
    }).filter(Boolean) as LevelTag[];
    
    if (reorderedTags.length === levelTags.length) {
      saveLevelTagsToStorage(reorderedTags);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to reorder level tags:', error);
    return false;
  }
}

// 🎯 하위 호환성을 위한 함수들
export function convertStepsToFlatItems(steps: StepGroup[]): FlatItem[] {
  // 이미 FlatItem으로 변환된 경우 빈 배열 반환
  return [];
}

// Risk API 객체
export const riskAPI = {
  getRiskById: (id: number): RiskData | undefined => {
    const risks = getRisksFromStorage();
    return risks.find(risk => risk.id === id);
  },
  
  getRiskByName: (name: string): RiskData | undefined => {
    const risks = getRisksFromStorage();
    return risks.find(risk => risk.name === name);
  },
  
  addRisk: (riskData: Partial<RiskData>): RiskData => {
    const risks = getRisksFromStorage();
    const newId = riskData.id || Math.max(...risks.map(r => r.id), 0) + 1;
    
    const newRisk: RiskData = {
      id: newId,
      name: riskData.name || 'New Risk',
      total: riskData.total || 0,
      green: riskData.green || 0,
      yellow: riskData.yellow || 0,
      red: riskData.red || 0,
      neff: riskData.neff || 0,
      version: riskData.version || 1,
      updated: getCurrentTimestamp(),
      status: riskData.status || 'Draft',
      note: riskData.note || '',
      patientsPerYear: riskData.patientsPerYear || 0,
      period: riskData.period || 1,
      currency: riskData.currency || '$',
      nextDueDate: riskData.nextDueDate || '',
      finalGoal: riskData.finalGoal || 'Successful Treatment',
      steps: riskData.steps || [],
    };
    
    const updatedRisks = [...risks, newRisk];
    saveRisksToStorage(updatedRisks);
    
    return newRisk;
  },
  
  updateRisk: (id: number, updates: Partial<RiskData>): RiskData | null => {
    const risks = getRisksFromStorage();
    const riskIndex = risks.findIndex(risk => risk.id === id);
    
    if (riskIndex === -1) return null;
    
    const updatedRisk = {
      ...risks[riskIndex],
      ...updates,
      updated: getCurrentTimestamp()
    };
    
    const updatedRisks = [
      ...risks.slice(0, riskIndex),
      updatedRisk,
      ...risks.slice(riskIndex + 1)
    ];
    
    saveRisksToStorage(updatedRisks);
    return updatedRisk;
  },
  
  deleteRisk: (id: number): boolean => {
    const risks = getRisksFromStorage();
    const filteredRisks = risks.filter(risk => risk.id !== id);
    
    if (filteredRisks.length === risks.length) {
      return false; // 삭제할 Risk가 없음
    }
    
    saveRisksToStorage(filteredRisks);
    return true;
  }
};

// 🎯 새로운 Risk Group API 객체
export const riskGroupAPI = {
  getRiskGroupById: (id: number): RiskGroup | undefined => {
    return getRiskGroupById(id);
  },
  
  getRiskGroupByName: (name: string): RiskGroup | undefined => {
    const riskGroups = getRiskGroupsFromStorage();
    return riskGroups.find(group => group.name === name);
  },
  
  addRiskGroup: (riskGroupData: Partial<RiskGroup>): RiskGroup => {
    return addRiskGroup(riskGroupData);
  },
  
  updateRiskGroup: (id: number, updates: Partial<RiskGroup>): RiskGroup | null => {
    return updateRiskGroup(id, updates);
  },
  
  deleteRiskGroup: (id: number): boolean => {
    return deleteRiskGroup(id);
  },
  
  getAllRiskGroups: (): RiskGroup[] => {
    return getRiskGroupsFromStorage();
  }
};

// 🎯 새로운 Risk API 객체
export const newRiskAPI = {
  getRiskById: (id: number): Risk | undefined => {
    return getRiskById(id);
  },
  
  getRisksByRiskGroupId: (riskGroupId: number): Risk[] => {
    return getRisksByRiskGroupId(riskGroupId);
  },
  
  addRisk: (riskData: Partial<Risk>): Risk => {
    return addRisk(riskData);
  },
  
  updateRisk: (id: number, updates: Partial<Risk>): Risk | null => {
    return updateRisk(id, updates);
  },
  
  deleteRisk: (id: number): boolean => {
    return deleteRisk(id);
  },
  
  getAllRisks: (): Risk[] => {
    return getRisksFromStorageNew();
  }
};

// 🎯 데이터 마이그레이션 함수 (기존 데이터를 새로운 구조로 변환)
export function migrateToNewStructure(): void {
  try {
    // 기존 Risk 데이터 가져오기
    const oldRisks = getRisksFromStorage();
    
    if (oldRisks.length === 0) {
      console.log('마이그레이션할 기존 데이터가 없습니다.');
      return;
    }
    
    // 각 Risk를 Risk Group으로 변환
    oldRisks.forEach((oldRisk, index) => {
      // 1. Risk Group 생성
      const newRiskGroup = addRiskGroup({
        name: oldRisk.name,
        description: oldRisk.note || `${oldRisk.name} 리스크 분석 프로젝트`,
        riskCount: 1, // 각 Risk는 하나의 Risk Group을 가짐
        status: oldRisk.status === 'Pending' ? 'active' : 'inactive',
        createdAt: oldRisk.updated,
        createdBy: 'system',
        lastModifiedBy: 'system'
      });
      
      // 2. Risk 생성 (Risk Group에 연결)
      addRisk({
        id: oldRisk.id, // 기존 ID 유지
        riskGroupId: newRiskGroup.id, // 🎯 외래키 연결
        name: oldRisk.name,
        total: oldRisk.total,
        green: oldRisk.green,
        yellow: oldRisk.yellow,
        red: oldRisk.red,
        neff: oldRisk.neff,
        version: oldRisk.version,
        updated: oldRisk.updated,
        status: oldRisk.status as 'Draft' | 'Pending',
        note: oldRisk.note,
        patientsPerYear: oldRisk.patientsPerYear,
        period: oldRisk.period,
        currency: oldRisk.currency,
        nextDueDate: oldRisk.nextDueDate,
        finalGoal: oldRisk.finalGoal,
        steps: oldRisk.steps
      });
    });
    
    console.log(`✅ ${oldRisks.length}개의 Risk를 새로운 구조로 마이그레이션 완료`);
    
    // 🎯 기존 데이터 백업 (선택사항)
    localStorage.setItem('risk_analyses_data_backup', JSON.stringify(oldRisks));
    
  } catch (error) {
    console.error('마이그레이션 중 오류 발생:', error);
  }
}

// 🎯 마이그레이션 상태 확인
export function checkMigrationStatus(): { isMigrated: boolean; oldCount: number; newGroupCount: number; newRiskCount: number } {
  const oldRisks = getRisksFromStorage();
  const newRiskGroups = getRiskGroupsFromStorage();
  const newRisks = getRisksFromStorageNew();
  
  return {
    isMigrated: newRiskGroups.length > 0,
    oldCount: oldRisks.length,
    newGroupCount: newRiskGroups.length,
    newRiskCount: newRisks.length
  };
} 

// 🎯 데이터 마이그레이션 함수: 기존 riskId 기반 데이터를 riskGroupId 기반으로 변환
export function migrateRiskDataToRiskGroup(): void {
  try {
    console.log('🔄 데이터 마이그레이션 시작...');
    
    // 1. 기존 flat_items에서 riskId가 있는 항목들을 찾아서 riskGroupId로 변환
    const allFlatItems = getFlatItemsFromStorage();
    const itemsWithRiskId = allFlatItems.filter(item => 'riskId' in item);
    
    if (itemsWithRiskId.length > 0) {
      console.log(`📊 ${itemsWithRiskId.length}개의 riskId 기반 항목 발견, 마이그레이션 시작`);
      
      // 2. 각 riskId에 대해 새로운 RiskGroup 생성
      const riskIds = [...new Set(itemsWithRiskId.map(item => (item as any).riskId))];
      console.log('🔍 발견된 Risk ID들:', riskIds);
      
      riskIds.forEach(riskId => {
        // 해당 riskId를 가진 항목들 찾기
        const itemsForRisk = itemsWithRiskId.filter(item => (item as any).riskId === riskId);
        
        // 새로운 RiskGroup 생성
        const newRiskGroup: RiskGroup = {
          id: riskId, // 기존 riskId를 riskGroupId로 사용
          name: `Migrated Risk Group ${riskId}`,
          description: `자동 마이그레이션된 Risk Group (기존 Risk ID: ${riskId})`,
          riskCount: itemsForRisk.filter(item => !item.isFolder && item.level === 2).length,
          status: 'active',
          createdAt: getCurrentTimestamp(),
          updatedAt: getCurrentTimestamp(),
          createdBy: 'system',
          lastModifiedBy: 'system'
        };
        
        // RiskGroup 저장
        const existingGroups = getRiskGroupsFromStorage();
        if (!existingGroups.find(group => group.id === riskId)) {
          const updatedGroups = [...existingGroups, newRiskGroup];
          saveRiskGroupsToStorage(updatedGroups);
          console.log(`✅ RiskGroup ${riskId} 생성 완료`);
        }
        
        // FlatItem들을 riskGroupId 기반으로 변환
        itemsForRisk.forEach(item => {
          const { riskId: _, ...itemWithoutRiskId } = item as any;
          const migratedItem: FlatItem = {
            ...itemWithoutRiskId,
            riskGroupId: riskId,
          };
          
          // 기존 항목 제거하고 새 항목 추가
          const otherItems = allFlatItems.filter(existingItem => 
            existingItem.id !== item.id || (existingItem as any).riskId !== riskId
          );
          
          const updatedItems = [...otherItems, migratedItem];
          saveFlatItemsToStorage(updatedItems);
        });
        
        console.log(`✅ Risk ID ${riskId}의 ${itemsForRisk.length}개 항목 마이그레이션 완료`);
      });
      
      // 3. 중복 데이터 정리
      const finalFlatItems = getFlatItemsFromStorage();
      const uniqueItems = finalFlatItems.filter((item, index, self) => 
        index === self.findIndex(other => 
          other.id === item.id && other.riskGroupId === item.riskGroupId
        )
      );
      
      if (uniqueItems.length < finalFlatItems.length) {
        saveFlatItemsToStorage(uniqueItems);
        console.log(`🧹 중복 데이터 정리 완료: ${finalFlatItems.length} → ${uniqueItems.length}`);
      }
      
      console.log('✅ 데이터 마이그레이션 완료!');
    } else {
      console.log('ℹ️ 마이그레이션이 필요한 데이터가 없습니다.');
    }
    
  } catch (error) {
    console.error('❌ 데이터 마이그레이션 실패:', error);
  }
}

// 🎯 Local Storage 초기화 함수 (개발용)
export function clearAllRiskData(): void {
  try {
    localStorage.removeItem(FLAT_ITEMS_STORAGE_KEY);
    localStorage.removeItem(LEVEL_TAGS_STORAGE_KEY);
    localStorage.removeItem(RISK_GROUPS_STORAGE_KEY);
    localStorage.removeItem(RISKS_STORAGE_KEY);
    localStorage.removeItem(RISK_GROUP_INDEX_KEY);
    localStorage.removeItem(RISK_INDEX_KEY);
    localStorage.removeItem(STORAGE_KEY);
    console.log('🗑️ 모든 Risk 데이터가 초기화되었습니다.');
  } catch (error) {
    console.error('❌ 데이터 초기화 실패:', error);
  }
} 