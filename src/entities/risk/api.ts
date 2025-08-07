import { formatDateTime } from '../../shared/utils/formatDate';
import { deleteRiskIndexNoStorage, generateFailureModeId, generateFolderId } from '../../shared/utils/idGenerator';
import type { FlatItem, RiskData, StepGroup } from './model';

// 로컬 스토리지 키
const STORAGE_KEY = 'risk_analyses_data';
const FLAT_ITEMS_STORAGE_KEY = 'flat_items';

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

// 샘플 데이터
const mockData: RiskData[] = [
  {
    id: 1,
    name: 'ART Ethos v2',
    total: 48,
    green: 31,
    yellow: 9,
    red: 8,
    neff: 187.33,
    version: 1,
    updated: '2023-09-14 09:45',
    status: 'Pending',
    note: '',
    patientsPerYear: 1000,
    period: 5,
    currency: '$',
    nextDueDate: '2023-12-31',
    finalGoal: 'Successful Treatment',
    steps: [],
  },
  {
    id: 2,
    name: 'Sample Risk',
    total: 15,
    green: 10,
    yellow: 3,
    red: 2,
    neff: 42.5,
    version: 1,
    updated: '2024-06-10 10:00',
    status: 'Pending',
    note: '샘플 데이터',
    patientsPerYear: 2000,
    period: 2,
    currency: '₩',
    nextDueDate: '2024-07-01',
    finalGoal: 'Patient Safety',
    steps: [],
  },
];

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
    return storedRisks ? JSON.parse(storedRisks) : mockData;
  } catch (error) {
    console.error('Failed to load risks from storage:', error);
    return mockData;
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
    createdBy: riskGroupData.createdBy || 'admin',
    lastModifiedBy: riskGroupData.lastModifiedBy || 'admin',
  };
  
  const updatedRiskGroups = [...riskGroups, newRiskGroup];
  saveRiskGroupsToStorage(updatedRiskGroups);
  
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

export function getFlatItemsForRisk(riskId: number): FlatItem[] {
  const allItems = getFlatItemsFromStorage();
  return allItems.filter(item => item.riskId === riskId);
}

export function addFlatItem(riskId: number, parentId: string | null, name: string, isFolder: boolean, level: number): FlatItem {
  const id = isFolder ? generateFolderId() : generateFailureModeId(riskId);
  const timestamp = getCurrentTimestamp();
  
  // 같은 부모의 자식들 중 최대 order 찾기
  const allItems = getFlatItemsFromStorage();
  const siblings = allItems.filter(item => item.riskId === riskId && item.parentId === parentId);
  const maxOrder = siblings.length > 0 ? Math.max(...siblings.map(item => item.order)) : -1;
  
  const newItem: FlatItem = {
    id,
    riskId,
    name,
    level,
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

export function deleteFlatItemsForRisk(riskId: number): void {
  const allItems = getFlatItemsFromStorage();
  const filteredItems = allItems.filter(item => item.riskId !== riskId);
  saveFlatItemsToStorage(filteredItems);
  deleteRiskIndexNoStorage(riskId);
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
        createdBy: 'admin',
        lastModifiedBy: 'admin'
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