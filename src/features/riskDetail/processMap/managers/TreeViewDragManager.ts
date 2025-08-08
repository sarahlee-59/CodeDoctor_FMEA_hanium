import type { TreeNodeData } from '../../../../entities/risk/model';
// BaseManager 인터페이스 정의
interface BaseManager {
  // 기본 매니저 인터페이스
}

export interface MoveType {
  type: 'order_change' | 'level_change';
  level?: number;
  parentId?: string | null;
  fromLevel?: number;
  toLevel?: number;
  fromParent?: string | null;
  toParent?: string | null;
  levelDesc?: string;
  parentName?: string | null;
  fromLevelDesc?: string;
  toLevelDesc?: string;
  fromParentName?: string | null;
  toParentName?: string | null;
  moveDescription?: string;
}

export interface PendingMove {
  draggedId: string;
  targetId: string;
  position: 'before' | 'after' | 'inside';
  draggedNodeName: string;
  targetNodeName: string;
  moveType: MoveType;
}

export interface DragManagerCallbacks {
  onNodeMove?: (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => void;
  onShowToast?: (message: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onStateChange?: () => void;
}

export class TreeViewDragManager implements BaseManager {
  private data: TreeNodeData[] = [];
  private callbacks: DragManagerCallbacks = {};
  private onStateChange?: () => void;
  
  // 드래그 확인 팝업 상태
  private showMoveConfirmModal = false;
  private pendingMove: PendingMove | null = null;

  constructor() {}

  // BaseManager 구현
  initialize(): void {
    console.log('🎯 TreeViewDragManager 초기화');
  }

  cleanup(): void {
    console.log('🗑️ TreeViewDragManager 정리');
    this.resetState();
  }

  setOnStateChange(callback: (() => void) | undefined): void {
    this.onStateChange = callback;
  }

  private notifyStateChange(): void {
    this.onStateChange?.();
    this.callbacks.onStateChange?.();
  }

  private resetState(): void {
    this.showMoveConfirmModal = false;
    this.pendingMove = null;
    this.notifyStateChange();
  }

  // Public Methods
  setData(data: TreeNodeData[]): void {
    this.data = data;
  }

  setCallbacks(callbacks: DragManagerCallbacks): void {
    this.callbacks = callbacks;
  }

  /**
   * 드래그&드롭 이동 처리 (확인 팝업 포함)
   */
  handleMoveWithConfirmation(
    draggedId: string, 
    targetId: string, 
    position: 'before' | 'after' | 'inside'
  ): void {
    const draggedNode = this.findNodeById(draggedId);
    const targetNode = this.findNodeById(targetId);

    if (!draggedNode || !targetNode) {
      console.error('노드를 찾을 수 없습니다:', { draggedId, targetId });
      return;
    }

    // 모든 노드 이동 시 확인 팝업 표시
    const moveInfo = this.getMoveType(draggedNode, targetNode, position);
    
    this.pendingMove = {
      draggedId,
      targetId,
      position,
      draggedNodeName: draggedNode.name,
      targetNodeName: targetNode.name,
      moveType: moveInfo
    };
    this.showMoveConfirmModal = true;
    this.notifyStateChange();
  }

  /**
   * 이동 확인 처리
   */
  confirmMove(): void {
    if (this.pendingMove && this.callbacks.onNodeMove) {
      console.log('🚀 TreeViewDragManager 이동 확정:', {
        draggedId: this.pendingMove.draggedId,
        targetId: this.pendingMove.targetId, 
        position: this.pendingMove.position,
        draggedName: this.pendingMove.draggedNodeName,
        targetName: this.pendingMove.targetNodeName
      });
      
      this.callbacks.onNodeMove(
        this.pendingMove.draggedId, 
        this.pendingMove.targetId, 
        this.pendingMove.position
      );
      
      // 이동 성공 토스트 표시
      this.callbacks.onShowToast?.(`Item movement completed: ${this.pendingMove.draggedNodeName}`, 'success');
    }
    this.resetState();
  }

  /**
   * 이동 취소 처리
   */
  cancelMove(): void {
    this.resetState();
  }

  // Getters
  getShowMoveConfirmModal(): boolean {
    return this.showMoveConfirmModal;
  }

  getPendingMove(): PendingMove | null {
    return this.pendingMove;
  }

  // Private Helper Methods
  private findNodeById(id: string): TreeNodeData | null {
    const searchInNodes = (nodes: TreeNodeData[]): TreeNodeData | null => {
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = searchInNodes(node.children);
          if (found) return found;
        }
      }
      return null;
    };
    return searchInNodes(this.data);
  }

  /**
   * 레벨명 변환 함수
   */
  private getLevelDescription(level: number, parentId: string | null): string {
    if (level === 0) return "Major Process(Level 0)";
    if (level === 1) return "Step(Level 1)";
    if (level === 2) return "Failure Mode(Level 2)";
    return `Level ${level}`;
  }

  /**
   * 부모 노드 이름 찾기
   */
  private getParentNodeName(parentId: string | null): string | null {
    if (!parentId) return null;
    const parentNode = this.findNodeById(parentId);
    return parentNode ? parentNode.name : null;
  }

  /**
   * 이동 위치 설명 생성
   */
  private getMoveDescription(
    draggedNode: TreeNodeData,
    targetNode: TreeNodeData, 
    position: 'before' | 'after' | 'inside'
  ): string {
    if (position === 'inside') {
      return `Move under "${targetNode.name}"`;
    }
    
    // before/after의 경우 순서 정보도 추가
    const getAllNodesRecursive = (nodes: TreeNodeData[]): TreeNodeData[] => {
      const result: TreeNodeData[] = [];
      for (const node of nodes) {
        result.push(node);
        if (node.children) {
          result.push(...getAllNodesRecursive(node.children));
        }
      }
      return result;
    };

    const allNodes = getAllNodesRecursive(this.data);
    const siblings = allNodes.filter(node => node.parentId === targetNode.parentId);
    siblings.sort((a, b) => a.order - b.order);
    
    const targetIndex = siblings.findIndex(node => node.id === targetNode.id);
    
    if (position === 'before') {
      const newPosition = targetIndex + 1;
      return `Move before "${targetNode.name}" (position ${newPosition})`;
    } else {
      const newPosition = targetIndex + 2;
      return `Move after "${targetNode.name}" (position ${newPosition})`;
    }
  }

  /**
   * 이동 유형 판단 함수
   */
  private getMoveType(
    draggedNode: TreeNodeData, 
    targetNode: TreeNodeData, 
    position: 'before' | 'after' | 'inside'
  ): MoveType {
    // inside 위치인 경우는 무조건 레벨 변경
    if (position === 'inside') {
      const toParentName = targetNode.name;
      const fromLevelDesc = this.getLevelDescription(draggedNode.level, draggedNode.parentId);
      const toLevelDesc = this.getLevelDescription(targetNode.level + 1, targetNode.id);
      
      return {
        type: 'level_change',
        fromLevel: draggedNode.level,
        toLevel: targetNode.level + 1,
        fromParent: draggedNode.parentId,
        toParent: targetNode.id,
        fromLevelDesc,
        toLevelDesc,
        toParentName,
        moveDescription: this.getMoveDescription(draggedNode, targetNode, position)
      };
    }
    
    // before/after 위치인 경우
    const draggedParent = draggedNode.parentId;
    const targetParent = targetNode.parentId;
    
    if (draggedParent === targetParent) {
      const levelDesc = this.getLevelDescription(draggedNode.level, draggedParent);
      const parentName = this.getParentNodeName(draggedParent);
      
      return {
        type: 'order_change',
        level: draggedNode.level,
        parentId: draggedParent,
        levelDesc,
        parentName,
        moveDescription: this.getMoveDescription(draggedNode, targetNode, position)
      };
    } else {
      const fromLevelDesc = this.getLevelDescription(draggedNode.level, draggedParent);
      const toLevelDesc = this.getLevelDescription(targetNode.level, targetParent);
      const fromParentName = this.getParentNodeName(draggedParent);
      const toParentName = this.getParentNodeName(targetParent);
      
      return {
        type: 'level_change',
        fromLevel: draggedNode.level,
        toLevel: targetNode.level,
        fromParent: draggedParent,
        toParent: targetParent,
        fromLevelDesc,
        toLevelDesc,
        fromParentName,
        toParentName,
        moveDescription: this.getMoveDescription(draggedNode, targetNode, position)
      };
    }
  }
}
