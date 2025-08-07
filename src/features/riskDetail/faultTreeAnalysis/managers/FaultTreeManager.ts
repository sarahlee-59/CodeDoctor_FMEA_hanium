import type { BaseManager } from '../../_types/types';

export interface FaultTreeNode {
  id: string;
  name: string;
  type: 'top-event' | 'or-gate' | 'and-gate' | 'failure-mode';
  level: number;
  children: FaultTreeNode[];
  parentId?: string;
  rpn?: number;
  severity?: number;
  occurrence?: number;
  detection?: number;
  rankNumber?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export class FaultTreeManager implements BaseManager {
  private onStateChange?: () => void;

  constructor() {
    // 기본 생성자
  }

  initialize(): void {
    console.log('FaultTreeManager 초기화');
  }

  cleanup(): void {
    console.log('FaultTreeManager 정리');
    this.onStateChange = undefined;
  }

  /**
   * 노드 위치 계산 (좌→우 방향, 겹침 방지)
   */
  calculateNodePositions(rootNode: FaultTreeNode, containerWidth: number, containerHeight: number): FaultTreeNode {
    const NODE_WIDTH = 200; // 고정 가로 크기
    const LEVEL_SPACING = 250; // 레벨 간 간격
    const NODE_SPACING = 50; // 노드 간 간격

    const calculatePositions = (node: FaultTreeNode, level: number, startY: number, availableHeight: number): FaultTreeNode => {
      const x = level * LEVEL_SPACING + 50;
      const childrenCount = node.children.length;
      
      if (childrenCount === 0) {
        // 리프 노드
        node.x = x;
        node.y = startY + availableHeight / 2;
        node.width = NODE_WIDTH;
        node.height = Math.max(60, Math.ceil(node.name.length / 25) * 20 + 40); // 텍스트 길이에 따른 세로 크기
        return node;
      }
      
      // 자식 노드들의 위치 계산
      const childHeight = availableHeight / childrenCount;
      const childNodes: FaultTreeNode[] = [];
      
      node.children.forEach((child, index) => {
        const childStartY = startY + index * childHeight;
        const positionedChild = calculatePositions(child, level + 1, childStartY, childHeight - NODE_SPACING);
        childNodes.push(positionedChild);
      });
      
      // 현재 노드의 위치 계산 (자식들의 중앙)
      const minChildY = Math.min(...childNodes.map(child => child.y || 0));
      const maxChildY = Math.max(...childNodes.map(child => (child.y || 0) + (child.height || 60)));
      const centerY = (minChildY + maxChildY) / 2;
      
      node.x = x;
      node.y = centerY;
      node.width = NODE_WIDTH;
      node.height = Math.max(60, Math.ceil(node.name.length / 25) * 20 + 40);
      
      return node;
    };
    
    return calculatePositions(rootNode, 0, 50, containerHeight - 100);
  }

  /**
   * 상태 변경 알림
   */
  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange();
    }
  }

  // Setter 메서드들
  setOnStateChange(callback: (() => void) | undefined): void {
    this.onStateChange = callback;
  }
}
