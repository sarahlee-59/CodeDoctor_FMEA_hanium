import {
  getFlatItemsForRiskGroup,
  getFlatItemsFromStorage,
  saveFlatItemsToStorage,
  updateFlatItem
} from '../../../../entities/flatItem';
import {
  addLevelTag,
  getLevelTagsByRiskGroup
} from '../../../../entities/levelTag';
import type { FMEAItem, FlatItem } from '../../../../entities/flatItem';
import {
  generateStepId, 
  generateStepGroupId 
} from '../../../../shared/utils/flatItemIdGenerator';
import type { 
  TreeNodeData, 
  ConversionResult, 
  ValidationResult,
  TreeChangeEvent,
  TreeOperation,
  BaseManager,
  DropPosition,
  AutoNumberOptions
} from '../../_types/types';
import { useRef } from 'react';

export class RiskStepTreeDataManager implements BaseManager {
  private riskId: number | undefined;
  private onDataChange?: (event: TreeChangeEvent) => void;

  constructor(riskId?: number, onDataChange?: (event: TreeChangeEvent) => void) {
    this.riskId = riskId;
    this.onDataChange = onDataChange;
  }

  initialize(): void {
    console.log('RiskStepTreeDataManager 초기화');
  }

  cleanup(): void {
    console.log('RiskStepTreeDataManager 정리');
    this.onDataChange = undefined;
  }

  /**
   * FlatItem을 TreeNodeData로 변환
   */
  convertFlatItemsToTreeData(flatItems: FlatItem[]): ConversionResult {
    try {
      const itemMap = new Map<string, TreeNodeData>();
      
      // 모든 아이템을 Map에 추가
      flatItems.forEach(item => {
        itemMap.set(item.id, {
          ...item,
          children: [],
          isOpen: false,
          isSelected: false,
          isEditing: false
        });
      });
      
      // 부모-자식 관계 구성
      const rootItems: TreeNodeData[] = [];
      flatItems.forEach(item => {
        const treeNode = itemMap.get(item.id)!;
        
        if (item.parentId === null) {
          rootItems.push(treeNode);
        } else {
          const parent = itemMap.get(item.parentId);
          if (parent) {
            if (!parent.children) parent.children = [];
            parent.children.push(treeNode);
          }
        }
      });
      
      // order 순으로 정렬
      this.sortByOrder(rootItems);
      
      return {
        success: true,
        data: rootItems
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        warnings: []
      };
    }
  }

  /**
   * TreeNodeData를 FlatItem으로 변환
   */
  convertTreeDataToFlatItems(treeData: TreeNodeData[]): FlatItem[] {
    const result: FlatItem[] = [];
    
    const flatten = (nodes: TreeNodeData[], parentId: string | null = null, level: number = 0): void => {
      nodes.forEach((node, index) => {
        const flatItem: FlatItem = {
          id: node.id,
          riskId: node.riskId || 0,
          name: node.name,
          level,
          parentId,
          isFolder: node.isFolder,
          order: node.order !== undefined ? node.order : index, // 🎯 TreeNodeData의 order 필드를 우선 사용
          fmeaData: node.fmeaData,
          createdAt: node.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        result.push(flatItem);
        
        if (node.children && node.children.length > 0) {
          flatten(node.children, node.id, level + 1);
        }
      });
    };
    
    flatten(treeData);
    return result;
  }

  // 🗑️ convertStepsToFlatItems 메서드 제거됨 - StepGroup은 더 이상 사용되지 않음

  /**
   * 데이터 로드
   */
  loadTreeData(): ConversionResult {
    console.log('🔍 RiskStepTreeDataManager.loadTreeData() 호출됨, riskId:', this.riskId);
    
    if (!this.riskId) {
      console.log('❌ Risk ID가 없습니다.');
      return { success: false, error: 'Risk ID가 없습니다.' };
    }

    console.log('📂 getFlatItemsForRiskGroup 호출 중...');
    const flatItems = getFlatItemsForRiskGroup(this.riskId);
    console.log('📂 getFlatItemsForRiskGroup 결과:', flatItems.length, '개 항목');
    console.log('📂 flatItems 상세:', flatItems);
    
    const result = this.convertFlatItemsToTreeData(flatItems);
    console.log('🌳 convertFlatItemsToTreeData 결과:', result);
    
    return result;
  }

  /**
   * 데이터 저장
   */
  saveTreeData(treeData: TreeNodeData[]): boolean {
    if (!this.riskId) return false;

    try {
      const flatItems = this.convertTreeDataToFlatItems(treeData);
      
      const allFlatItems = getFlatItemsFromStorage();
      const otherRiskItems = allFlatItems.filter(item => item.riskId !== this.riskId);
      const updatedAllItems = [...otherRiskItems, ...flatItems];
      
      saveFlatItemsToStorage(updatedAllItems);
      return true;
    } catch (error) {
      console.error('데이터 저장 실패:', error);
      return false;
    }
  }

  /**
   * 새 노드 생성
   */
  createNode(parentId: string | null, isFolder: boolean, name: string = ''): TreeNodeData {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    
    // 적절한 order 값 계산
    const newOrder = this.calculateNextOrder(parentId);
    
    // 새 노드의 level 계산
    const newLevel = parentId ? this.getNodeLevel(parentId) + 1 : 0;
    
    // 🎯 새로운 level이 감지되면 자동으로 LevelTag 생성
    this.ensureLevelTagExists(newLevel);
    
    const newNode: TreeNodeData = {
      id: tempId,
      riskGroupId: this.riskId!, // 🎯 riskId를 riskGroupId로 사용
      name: name,
      level: newLevel,
      
      parentId: parentId,
      isFolder,
      order: newOrder,
      children: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      newContent: true
    };
    
    if (!isFolder) {
      newNode.fmeaData = {
        potentialFailureModes: '',
        potentialCausesOfFailure: 'Enter potential causes of failure...',
        potentialEffectsOfFailure: 'Enter potential effects of failure...',
        avgO: 0,
        avgS: 0,
        avgD: 0,
        avgRPN: 0,
        rankNumber: 0,
        notes: 'Add notes and examples of causes and failures...'
      };
    }

    return newNode;
  }

  /**
   * 노드 업데이트
   */
  updateNode(nodeId: string, updates: Partial<TreeNodeData>): boolean {
    try {
      console.log('🔧 updateNode 시작:', nodeId, updates);
      
      // 기존 FlatItem 조회
      const allItems = getFlatItemsFromStorage();
      const existingItem = allItems.find(item => item.id === nodeId);
      
      if (!existingItem) {
        // 기존 아이템이 없으면 새로 생성 (임시 노드인 경우)
        console.log('💾 새 FlatItem 생성:', nodeId);
        const newFlatItem: FlatItem = {
          id: nodeId,
          riskGroupId: this.riskId || 0, // 🎯 riskId를 riskGroupId로 사용
          name: updates.name || '',
          level: updates.level || 0,
          parentId: updates.parentId || null,
          isFolder: updates.isFolder || false,
          order: updates.order || 0,
          fmeaData: updates.fmeaData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // 직접 localStorage에 추가
        const updatedItems = [...allItems, newFlatItem];
        saveFlatItemsToStorage(updatedItems);
      } else {
        // 기존 노드 업데이트
        console.log('🔄 기존 노드 업데이트:', nodeId);
        const result = updateFlatItem(nodeId, {
          name: updates.name,
          fmeaData: updates.fmeaData,
          updatedAt: new Date().toISOString(),
          ...updates
        });
        
        if (!result) {
          console.error('❌ updateFlatItem 실패:', nodeId);
          return false;
        }
      }

      this.onDataChange?.({
        operation: 'update',
        nodeId,
        newData: updates
      });

      console.log('✅ updateNode 완료:', nodeId);
      return true;
    } catch (error) {
      console.error('❌ 노드 업데이트 실패:', error);
      return false;
    }
  }

  /**
   * 노드 삭제
   */
  deleteNode(nodeId: string): boolean {
    try {
      // FlatItem에서 해당 노드 삭제
      const flatItems = getFlatItemsForRiskGroup(this.riskId || 0);
      const updatedFlatItems = flatItems.filter(item => item.id !== nodeId);
      saveFlatItemsToStorage(updatedFlatItems);
      
      this.onDataChange?.({
        operation: 'delete',
        nodeId
      });

      return true;
    } catch (error) {
      console.error('노드 삭제 실패:', error);
      return false;
    }
  }

  /**
   * 노드 이동
   */
  moveNode(draggedId: string, targetId: string, position: DropPosition, currentData: TreeNodeData[]): { success: boolean; updatedData?: TreeNodeData[] } {
    if (!this.riskId) return { success: false };
    
    console.log(`🔄 moveNode 시작: ${draggedId} → ${targetId} (${position})`);
    
    const newData = [...currentData];
    
    // 드래그된 노드 찾기 및 제거
    let draggedNode: TreeNodeData | null = null;
    const removeNode = (nodes: TreeNodeData[]): TreeNodeData[] => {
      return nodes.filter(node => {
        if (node.id === draggedId) {
          draggedNode = node;
          return false;
        }
        if (node.children) {
          node.children = removeNode(node.children);
        }
        return true;
      });
    };
    
    const filteredData = removeNode(newData);
    
    if (!draggedNode) {
      console.error('드래그된 노드를 찾을 수 없습니다');
      return { success: false };
    }
    
    // 타겟 노드 찾기 및 삽입
    const insertNode = (nodes: TreeNodeData[]): TreeNodeData[] => {
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        
        if (node.id === targetId) {
          if (position === 'before') {
            // 타겟 노드 앞에 삽입
            const newLevel = node.level;
            draggedNode!.level = newLevel;
            draggedNode!.parentId = node.parentId;
            this.updateNodeLevels(draggedNode!, newLevel);
            nodes.splice(i, 0, draggedNode!);
            return nodes;
          } else if (position === 'after') {
            // 타겟 노드 뒤에 삽입
            const newLevel = node.level;
            draggedNode!.level = newLevel;
            draggedNode!.parentId = node.parentId;
            this.updateNodeLevels(draggedNode!, newLevel);
            nodes.splice(i + 1, 0, draggedNode!);
            return nodes;
          } else if (position === 'inside' && node.isFolder) {
            // 타겟 폴더 내부에 삽입
            const newLevel = node.level + 1;
            draggedNode!.level = newLevel;
            draggedNode!.parentId = node.id;
            this.updateNodeLevels(draggedNode!, newLevel);
            if (!node.children) {
              node.children = [];
            }
            node.children.push(draggedNode!);
            return nodes;
          }
        }
        
        if (node.children) {
          node.children = insertNode(node.children);
        }
      }
      return nodes;
    };
    
    const updatedData = insertNode(filteredData);
    
    // order 필드를 배열 순서에 맞게 업데이트
    const dataWithUpdatedOrder = this.updateOrderInTreeData(updatedData);
    console.log('📋 Order 업데이트 후 Major Process 순서:', 
      dataWithUpdatedOrder
        .filter(item => item.level === 0)
        .map(item => ({ name: item.name, order: item.order }))
    );
    
    // 자동 번호 재부여
    const dataWithUpdatedNumbers = this.assignAutoNumbers(dataWithUpdatedOrder);
    console.log('🔢 자동 번호 재부여 후 Major Process:', 
      dataWithUpdatedNumbers
        .filter(item => item.level === 0)
        .map(item => ({ name: item.name, order: item.order }))
    );
    
    // FlatItem 저장
    const saveResult = this.saveTreeData(dataWithUpdatedNumbers);
    console.log('💾 FlatItem 저장 완료:', saveResult);
    
    // 변환된 FlatItem의 order 확인
    const savedFlatItems = this.convertTreeDataToFlatItems(dataWithUpdatedNumbers);
    console.log('🔍 저장된 FlatItem Major Process 순서:', 
      savedFlatItems
        .filter(item => item.level === 0)
        .map(item => ({ name: item.name, order: item.order }))
    );
    
    this.onDataChange?.({
      operation: 'move',
      nodeId: draggedId,
      parentId: targetId
    });

    return { success: true, updatedData: dataWithUpdatedNumbers };
  }

  /**
   * 자동 번호 부여
   */
  assignAutoNumbers(nodes: TreeNodeData[], parentNumber: string = '', options?: AutoNumberOptions): TreeNodeData[] {
    return nodes.map((node, index) => {
      if (!node.isFolder && !options?.includeFailureModes) {
        const cleanName = this.removeAutoGeneratedNumber(node.name);
        return {
          ...node,
          name: cleanName,
          children: node.children ? this.assignAutoNumbers(node.children, parentNumber, options) : []
        };
      }
      
      // 🎯 Level 0에서는 배열 인덱스를 사용하여 순차적인 번호 부여
      if (node.level === 0) {
        const currentNumber = `${index + 1}`; // 🎯 인덱스 기반 번호 부여
        const cleanName = this.removeAutoGeneratedNumber(node.name);
        const newName = `${currentNumber} - ${cleanName}`;
        
        return {
          ...node,
          name: newName,
          children: node.children ? this.assignAutoNumbers(node.children, currentNumber, options) : []
        };
      }
      
      // Level 1+ 에서는 부모 번호 + 현재 노드의 인덱스 사용
      const currentNumber = node.level === 1 
        ? `${parentNumber}.${index + 1}` // 🎯 인덱스 기반
        : `${parentNumber}.${index + 1}`; // 🎯 인덱스 기반
        
      const cleanName = this.removeAutoGeneratedNumber(node.name);
      const newName = `${currentNumber} - ${cleanName}`;
      
      return {
        ...node,
        name: newName,
        children: node.children ? this.assignAutoNumbers(node.children, currentNumber, options) : []
      };
    });
  }

  /**
   * 데이터 유효성 검사
   */
  validateTreeData(treeData: TreeNodeData[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const validateNode = (node: TreeNodeData, path: string) => {
      if (!node.id) {
        errors.push(`${path}: ID가 없음`);
      }
      if (!node.name || node.name.trim() === '') {
        warnings.push(`${path}: 이름이 비어있음`);
      }
      if (node.children) {
        node.children.forEach((child, index) => {
          validateNode(child, `${path}.children[${index}]`);
        });
      }
    };

    treeData.forEach((node, index) => {
      validateNode(node, `root[${index}]`);
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  // Private 헬퍼 메서드들
  private sortByOrder(items: TreeNodeData[]): void {
    items.sort((a, b) => a.order - b.order);
    items.forEach(item => {
      if (item.children && item.children.length > 0) {
        this.sortByOrder(item.children);
      }
    });
  }

  // 🗑️ extractNumberFromName 메서드 제거됨 - StepGroup 변환에만 사용되었음

  private removeAutoGeneratedNumber(name: string): string {
    const autoNumberPattern = /^(\d+(?:\.\d+)*)\s*-\s*/;
    return autoNumberPattern.test(name) 
      ? name.replace(autoNumberPattern, '').trim()
      : name;
  }

  /**
   * 노드의 실제 level을 반환
   */
  private getNodeLevel(nodeId: string): number {
    try {
      // FlatItem에서 해당 노드 찾기
      const allItems = getFlatItemsFromStorage();
      const node = allItems.find(item => item.id === nodeId);
      
      if (node) {
        console.log(`🔍 getNodeLevel: ${nodeId} -> level ${node.level}`);
        return node.level;
      }
      
      // FlatItem에서 찾을 수 없는 경우, 현재 메모리에 있는 트리 데이터에서 찾기
      // 이는 임시 노드가 아직 저장되지 않은 경우를 위한 fallback
      console.log(`⚠️ getNodeLevel: ${nodeId}를 FlatItem에서 찾을 수 없음`);
      return 0; // fallback
    } catch (error) {
      console.error('❌ getNodeLevel 오류:', error);
      return 0; // fallback
    }
  }

  /**
   * 🎯 새로운 level이 감지되면 자동으로 LevelTag 생성
   */
  private ensureLevelTagExists(level: number): void {
    try {
      if (!this.riskId) {
        console.log('⚠️ ensureLevelTagExists: riskId가 없음');
        return;
      }

      // 현재 RiskGroup의 LevelTag들 가져오기
      const existingLevelTags = getLevelTagsByRiskGroup(this.riskId);
      
      // 해당 level의 LevelTag가 이미 존재하는지 확인
      const levelTagExists = existingLevelTags.some(tag => tag.level === level);
      
      if (!levelTagExists) {
        console.log(`🎯 새로운 Level ${level} 감지! 자동으로 LevelTag 생성`);
        
        // 기본 LevelTag 생성
        const newLevelTag = addLevelTag({
          level: level,
          name: `Level ${level}`, // 기본 이름
          description: `자동 생성된 Level ${level} 태그`, // 기본 설명
          color: this.getDefaultColorForLevel(level), // 기본 색상
          riskGroupId: this.riskId,
          isActive: true,
          order: level
        });
        
        console.log(`✅ LevelTag 자동 생성 완료:`, newLevelTag);
        
        // 데이터 변경 이벤트 발생
        this.onDataChange?.({
          operation: 'levelTagCreated',
          nodeId: `level-${level}`,
          newData: { levelTag: newLevelTag }
        });
      } else {
        console.log(`ℹ️ Level ${level}의 LevelTag가 이미 존재함`);
      }
    } catch (error) {
      console.error('❌ ensureLevelTagExists 오류:', error);
    }
  }

  /**
   * 🎯 Level에 따른 기본 색상 반환
   */
  private getDefaultColorForLevel(level: number): string {
    const defaultColors = [
      '#3B82F6', // Level 0: 파란색
      '#10B981', // Level 1: 초록색
      '#F59E0B', // Level 2: 주황색
      '#8B5CF6', // Level 3: 보라색
      '#EC4899', // Level 4: 분홍색
      '#06B6D4', // Level 5: 청록색
      '#84CC16', // Level 6: 연두색
      '#F97316', // Level 7: 주황색
      '#6366F1', // Level 8: 인디고색
      '#14B8A6'  // Level 9: 청록색
    ];
    
    return defaultColors[level % defaultColors.length];
  }

  /**
   * 노드와 자식들의 레벨 업데이트
   */
  private updateNodeLevels(node: TreeNodeData, newLevel: number): void {
    node.level = newLevel;
    if (node.children) {
      node.children.forEach(child => this.updateNodeLevels(child, newLevel + 1));
    }
  }

  /**
   * TreeNodeData의 order 필드를 배열 순서에 맞게 업데이트
   */
  private updateOrderInTreeData(nodes: TreeNodeData[]): TreeNodeData[] {
    return nodes.map((node, index) => {
      const updatedNode = {
        ...node,
        order: index // 배열 index를 order로 설정
      };
      
      // 자식들도 재귀적으로 처리
      if (node.children && node.children.length > 0) {
        updatedNode.children = this.updateOrderInTreeData(node.children);
      }
      
      return updatedNode;
    });
  }

  /**
   * 새 노드를 추가할 때 다음 order 값을 계산
   */
  private calculateNextOrder(parentId: string | null): number {
    if (!this.riskId) return 0;
    
    // FlatItem에서 현재 데이터 로드
    const flatItems = getFlatItemsForRiskGroup(this.riskId);
    
    if (parentId === null || parentId === 'root') {
      // Major Process (level 0) 추가 시
      const majorProcesses = flatItems.filter(item => item.level === 0 && item.isFolder);
      const maxOrder = majorProcesses.length > 0 
        ? Math.max(...majorProcesses.map(item => item.order)) 
        : -1;
      return maxOrder + 1;
    } else {
      // 하위 레벨 노드 추가 시
      const siblings = flatItems.filter(item => item.parentId === parentId);
      const maxOrder = siblings.length > 0 
        ? Math.max(...siblings.map(item => item.order)) 
        : -1;
      return maxOrder + 1;
    }
  }

  // Getter 메서드들
  getRiskId(): number | undefined {
    return this.riskId;
  }

  setRiskId(riskId: number): void {
    this.riskId = riskId;
  }
}

// Hook for using RiskStepTreeDataManager
export function useRiskStepTreeDataManager(
  riskId: number | null, 
  onDataChange?: (event: TreeChangeEvent) => void
): [RiskStepTreeDataManager] {
  const managerRef = useRef<RiskStepTreeDataManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new RiskStepTreeDataManager(riskId || undefined, onDataChange);
  }
  
  // riskId가 변경되면 manager 업데이트
  if (managerRef.current.getRiskId() !== riskId) {
    managerRef.current.setRiskId(riskId || 0);
  }
  
  return [managerRef.current];
} 