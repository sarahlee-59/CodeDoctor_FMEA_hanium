import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import { generateRiskGroupId } from '../../shared/utils/riskGroupIdManager';
import { assignDefaultLevelTagsToRiskGroup } from '../levelTag';
import type { RiskGroup } from './model';

// ? Risk Group 저장소 키
const RISK_GROUPS_STORAGE_KEY = 'risk_groups';

// ? Risk Group 관리 함수들
export function getRiskGroupsFromStorage(): RiskGroup[] {
  try {
    const storedGroups = localStorage.getItem(RISK_GROUPS_STORAGE_KEY);
    const parsedGroups = storedGroups ? JSON.parse(storedGroups) : [];
    
    console.log('🔍 === getRiskGroupsFromStorage 디버깅 ===');
    console.log('Raw stored data:', storedGroups);
    console.log('Parsed groups length:', parsedGroups.length);
    console.log('Parsed groups:', parsedGroups);
    
    parsedGroups.forEach((group: any, index: number) => {
      console.log(`RiskGroup ${index + 1}: ID=${group.id}, Name="${group.name}"`);
    });
    
    return parsedGroups;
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

export function getRiskGroupById(id: number): RiskGroup | undefined {
  console.log('🔍 === getRiskGroupById 디버깅 ===');
  console.log('Looking for RiskGroup ID:', id);
  
  const riskGroups = getRiskGroupsFromStorage();
  const foundGroup = riskGroups.find(group => group.id === id);
  
  console.log('Available RiskGroup IDs:', riskGroups.map(g => g.id));
  console.log('Found group:', foundGroup);
  
  return foundGroup;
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
    
    // ? 비즈니스 필드들
    patientsPerYear: riskGroupData.patientsPerYear || 1000,
    period: riskGroupData.period || 12,
    currency: riskGroupData.currency || 'USD',
    nextDueDate: riskGroupData.nextDueDate || new Date().toISOString().split('T')[0],
    finalGoal: riskGroupData.finalGoal || 'Successful Treatment',
    note: riskGroupData.note || '',
    version: riskGroupData.version || 1,
    
    // ? 메타데이터
    createdAt: riskGroupData.createdAt || getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp(),
    createdBy: riskGroupData.createdBy || 'system',
    lastModifiedBy: riskGroupData.lastModifiedBy || 'system',
  };
  
  const updatedRiskGroups = [...riskGroups, newRiskGroup];
  saveRiskGroupsToStorage(updatedRiskGroups);
  
  // ? Risk Group 생성 시 기본 LevelTag 자동 할당 (1회만)
  assignDefaultLevelTagsToRiskGroup(newId);
  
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
  
  return true;
}

// ? 디버깅용 함수들
export function debugRiskGroupsStorage(): void {
  const allGroups = getRiskGroupsFromStorage();
  console.log('🔍 Storage:', RISK_GROUPS_STORAGE_KEY, '| Risk Groups:', allGroups.length);
}

export function debugRiskGroupById(id: number): void {
  const allGroups = getRiskGroupsFromStorage();
  const foundGroup = allGroups.find(group => group.id === id);
  
  if (!foundGroup) {
    console.log('❌ RiskGroup not found with ID:', id);
    console.log('Available IDs in storage:', allGroups.map(group => group.id));
  }
}

// ? Risk Group API 객체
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
