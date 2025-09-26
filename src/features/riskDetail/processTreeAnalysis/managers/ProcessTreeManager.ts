import type { BaseManager } from '../../_types/types';

export interface ProcessTreeNode {
  id: string;
  name: string;
  type: 'top-event' | 'or-gate' | 'and-gate' | 'failure-mode';
  level: number;
  children: ProcessTreeNode[];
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

export class ProcessTreeManager implements BaseManager {
  // private onStateChange?: () => void;

  initialize(): void {
    console.log('ProcessTreeManager 초기화');
  }

  cleanup(): void {
    console.log('ProcessTreeManager 정리');
    // this.onStateChange = undefined;
  }

  /**
   * 노드 위치 계산 (좌→우 방향, 겹침 방지)
   */
  calculateNodePositions(rootNode: ProcessTreeNode, _containerWidth: number, containerHeight: number): ProcessTreeNode {
    const NODE_WIDTH = 200;
    const LEVEL_SPACING = 250;
    const NODE_SPACING = 50;

    const calculatePositions = (node: ProcessTreeNode, level: number, startY: number, availableHeight: number): ProcessTreeNode => {
      const x = level * LEVEL_SPACING + 50;
      const childrenCount = node.children.length;
      
      if (childrenCount === 0) {
        node.x = x;
        node.y = startY + availableHeight / 2;
        node.width = NODE_WIDTH;
        node.height = Math.max(60, Math.ceil(node.name.length / 25) * 20 + 40);
        return node;
      }
      
      const childHeight = availableHeight / childrenCount;
      const childNodes: ProcessTreeNode[] = [];
      
      node.children.forEach((child, index) => {
        const childStartY = startY + index * childHeight;
        const positionedChild = calculatePositions(child, level + 1, childStartY, childHeight - NODE_SPACING);
        childNodes.push(positionedChild);
      });
      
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

  setOnStateChange(_callback: (() => void) | undefined): void {
    // this.onStateChange = callback || undefined;
  }
}


