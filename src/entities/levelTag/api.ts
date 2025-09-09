import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import type { LevelTag } from './model';
import { defaultLevelTags } from './model';

// ? 레벨 태그 저장소 키
const LEVEL_TAGS_STORAGE_KEY = 'level_tags';

// ? 레벨 태그 관리 함수들
export function getLevelTagsFromStorage(): LevelTag[] {
  try {
    const stored = localStorage.getItem(LEVEL_TAGS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load level tags from storage:', error);
    return [];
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

// ? Risk Group별 LevelTag 가져오기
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
    icon: levelTagData.icon || '??',
    isActive: levelTagData.isActive !== undefined ? levelTagData.isActive : true,
    order: levelTagData.order || levelTags.length + 1,
    riskGroupId: levelTagData.riskGroupId || 0,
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

// ? Risk Group에 기본 LevelTag 자동 할당
export function assignDefaultLevelTagsToRiskGroup(riskGroupId: number): void {
  try {
    const existingLevelTags = getLevelTagsFromStorage();
    
    // 해당 Risk Group에 대한 LevelTag가 이미 있는지 확인
    const hasExistingTags = existingLevelTags.some(tag => 
      tag.riskGroupId === riskGroupId
    );
    
    // 없으면 기본 LevelTag 할당
    if (!hasExistingTags) {
      const newLevelTags = defaultLevelTags.map(tag => ({
        ...tag,
        id: Date.now() + Math.random(), // 고유 ID 생성
        riskGroupId: riskGroupId, // ? Risk Group과 연결
        createdAt: getCurrentTimestamp(),
        updatedAt: getCurrentTimestamp()
      }));
      
      // 기존 LevelTag에 새로 생성된 것들 추가
      const updatedLevelTags = [...existingLevelTags, ...newLevelTags];
      saveLevelTagsToStorage(updatedLevelTags);
      
      console.log(`? Risk Group ${riskGroupId}에 기본 LevelTag 자동 할당 완료`);
    }
  } catch (levelTagError) {
    console.warn('LevelTag 자동 할당 실패:', levelTagError);
  }
}
