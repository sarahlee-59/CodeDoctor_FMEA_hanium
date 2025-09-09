import type { 
  SearchState, 
  SearchResult,
  BaseManager,
  TreeNodeData
} from '../_types/types';
import { useRef } from 'react';

export class RiskStepSearchManager implements BaseManager {
  private searchState: SearchState;
  private onStateChange?: (state: SearchState) => void;

  constructor(onStateChange?: (state: SearchState) => void) {
    this.searchState = {
      term: '',
      isSearchExpanded: false,
      isSearching: false,
      isNavigating: false,
      originalExpandedIds: new Set<string>()
    };
    this.onStateChange = onStateChange;
  }

  initialize(): void {
    console.log('RiskStepSearchManager 초기화');
  }

  cleanup(): void {
    console.log('RiskStepSearchManager 정리');
    this.resetSearch();
    this.onStateChange = undefined;
  }

  /**
   * 검색어 설정
   */
  setSearchTerm(term: string): void {
    const wasEmpty = this.searchState.term === '';
    const isNowEmpty = term === '';

    console.log('🔍 검색어 설정:', {
      이전검색어: this.searchState.term,
      새검색어: term,
      wasEmpty,
      isNowEmpty,
      현재검색중: this.searchState.isSearching
    });

    this.searchState.term = term;

    // 검색 시작/종료 상태 관리
    if (term && !this.searchState.isSearching && wasEmpty) {
      this.startSearch();
    } else if (isNowEmpty && this.searchState.isSearching) {
      this.endSearch();
    }

    this.notifyStateChange();
  }

  /**
   * 검색 시작
   */
  private startSearch(): void {
    // 현재 확장 상태를 원래 상태로 저장
    this.searchState.isSearching = true;
    console.log('🔍 검색 시작 - 현재 상태 저장');
  }

  /**
   * 검색 종료
   */
  private endSearch(): void {
    if (this.searchState.isNavigating) {
      // 이동 모드: 상태 복원 건너뛰고 플래그만 리셋
      this.searchState.isSearching = false;
      this.searchState.isNavigating = false;
      this.searchState.originalExpandedIds = new Set();
    } else {
      // 일반 검색 종료: 원래 상태로 복원
      this.searchState.isSearching = false;
    }
    console.log('🔍 검색 종료');
  }

  /**
   * 검색 확장 상태 토글
   */
  toggleSearchExpanded(): void {
    const newExpandedState = !this.searchState.isSearchExpanded;
    
    console.log('🔍 검색 확장 상태 토글:', {
      이전상태: this.searchState.isSearchExpanded,
      새상태: newExpandedState
    });
    
    this.searchState.isSearchExpanded = newExpandedState;
    
    if (!this.searchState.isSearchExpanded) {
      console.log('🔍 검색 닫힘 - 검색어 초기화');
      this.setSearchTerm('');
    }
    
    this.notifyStateChange();
  }

  /**
   * 검색 필터링
   */
  filterNodes(nodes: TreeNodeData[]): TreeNodeData[] {
    if (!this.searchState.term) {
      this.notifyStateChange();
      return nodes;
    }

    const filtered = this.filterNodesRecursive(nodes);
    this.notifyStateChange();
    
    return filtered;
  }

  /**
   * 재귀적 필터링
   */
  private filterNodesRecursive(nodes: TreeNodeData[]): TreeNodeData[] {
    const term = this.searchState.term.toLowerCase();
    
    return nodes.reduce((filtered: TreeNodeData[], node) => {
      const matchesSearch = node.name.toLowerCase().includes(term);
      const filteredChildren = node.children ? this.filterNodesRecursive(node.children) : [];
      
      if (matchesSearch || filteredChildren.length > 0) {
        filtered.push({
          ...node,
          children: filteredChildren
        });
      }
      
      return filtered;
    }, []);
  }



  /**
   * 검색 결과가 포함된 노드들의 상위 폴더 ID들을 수집
   */
  getExpandedIdsForSearch(nodes: TreeNodeData[]): Set<string> {
    if (!this.searchState.term) return new Set<string>();
    
    const expandedIds = new Set<string>();
    const term = this.searchState.term.toLowerCase();
    
    const collectParentIds = (nodeList: TreeNodeData[], parentIds: string[] = []): void => {
      nodeList.forEach(node => {
        const currentPath = [...parentIds, node.id];
        
        // 현재 노드가 검색어와 일치하는 경우, 모든 상위 폴더들을 확장 목록에 추가
        if (node.name.toLowerCase().includes(term)) {
          parentIds.forEach(parentId => expandedIds.add(parentId));
        }
        
        // 자식 노드들 재귀 처리
        if (node.children && node.children.length > 0) {
          collectParentIds(node.children, currentPath);
        }
      });
    };
    
    collectParentIds(nodes);
    return expandedIds;
  }

  /**
   * 노드로 이동 (네비게이션)
   */
  navigateToNode(nodeId: string, nodes: TreeNodeData[]): {
    parentIds: string[];
    success: boolean;
  } {
    console.log(`🔍 이동하기 버튼 클릭 - 대상: ${nodeId}`);
    
    // 이동 모드 플래그 설정
    this.searchState.isNavigating = true;
    
    const parentIds = this.findAllParentIds(nodeId, nodes);
    
    if (parentIds.length > 0 || this.findNodeInData(nodes, nodeId)) {
      console.log(`🎯 최종 상위 폴더 목록 (${nodeId}):`, parentIds);
      
      // 검색 모드 종료
      this.setSearchTerm('');
      this.searchState.isSearchExpanded = false;
      
      this.notifyStateChange();
      
      return { parentIds, success: true };
    }
    
    return { parentIds: [], success: false };
  }

  /**
   * 모든 상위 노드 ID 찾기
   */
  private findAllParentIds(targetNodeId: string, nodes: TreeNodeData[]): string[] {
    const parentIds: string[] = [];
    
    // 타겟 노드 찾기
    const targetNode = this.findNodeInData(nodes, targetNodeId);
    if (!targetNode) {
      console.warn(`🚨 타겟 노드를 찾을 수 없음: ${targetNodeId}`);
      return [];
    }
    
    console.log(`🎯 타겟 노드 정보:`, {
      id: targetNode.id,
      name: targetNode.name,
      level: targetNode.level,
      parentId: targetNode.parentId,
      isFolder: targetNode.isFolder
    });
    
    // parentId를 따라 올라가면서 모든 상위 노드 수집
    let currentParentId = targetNode.parentId;
    while (currentParentId) {
      parentIds.push(currentParentId);
      console.log(`🎯 상위 폴더 추가: ${currentParentId}`);
      
      // 상위 노드 찾기
      const parentNode = this.findNodeInData(nodes, currentParentId);
      if (parentNode) {
        console.log(`🎯 상위 노드 정보:`, {
          id: parentNode.id,
          name: parentNode.name,
          level: parentNode.level,
          parentId: parentNode.parentId
        });
        currentParentId = parentNode.parentId; // 다음 상위로 이동
      } else {
        console.warn(`🚨 상위 노드를 찾을 수 없음: ${currentParentId}`);
        break;
      }
    }
    
    return parentIds;
  }

  /**
   * 노드 데이터에서 특정 노드 찾기
   */
  private findNodeInData(nodes: TreeNodeData[], nodeId: string): TreeNodeData | null {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = this.findNodeInData(node.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  }

  /**
   * 검색 결과 상세 정보 생성
   */
  generateSearchResults(nodes: TreeNodeData[]): SearchResult[] {
    if (!this.searchState.term) return [];
    
    const results: SearchResult[] = [];
    const term = this.searchState.term.toLowerCase();
    
    const collectResults = (nodeList: TreeNodeData[], path: string[] = []): void => {
      nodeList.forEach(node => {
        const currentPath = [...path, node.name];
        
        if (node.name.toLowerCase().includes(term)) {
          results.push({
            nodeId: node.id,
            path: currentPath,
            matchType: 'name',
            snippet: this.generateSnippet(node.name, term)
          });
        }
        
        // FMEA 데이터에서도 검색
        if (node.fmeaData) {
          const fmeaFields = [
            node.fmeaData.potentialFailureModes,
            node.fmeaData.potentialCausesOfFailure,
            node.fmeaData.potentialEffectsOfFailure,
            node.fmeaData.notes
          ];
          
          fmeaFields.forEach(field => {
            if (field && field.toLowerCase().includes(term)) {
              results.push({
                nodeId: node.id,
                path: currentPath,
                matchType: 'content',
                snippet: this.generateSnippet(field, term)
              });
            }
          });
        }
        
        if (node.children) {
          collectResults(node.children, currentPath);
        }
      });
    };
    
    collectResults(nodes);
    return results;
  }

  /**
   * 검색어 하이라이트 스니펫 생성
   */
  private generateSnippet(text: string, term: string): string {
    const termIndex = text.toLowerCase().indexOf(term.toLowerCase());
    if (termIndex === -1) return text.substring(0, 100);
    
    const start = Math.max(0, termIndex - 30);
    const end = Math.min(text.length, termIndex + term.length + 30);
    
    let snippet = text.substring(start, end);
    if (start > 0) snippet = '...' + snippet;
    if (end < text.length) snippet = snippet + '...';
    
    return snippet;
  }

  /**
   * 검색 초기화
   */
  resetSearch(): void {
    this.searchState = {
      term: '',
      isSearchExpanded: false,
      isSearching: false,
      isNavigating: false,
      originalExpandedIds: new Set<string>()
    };
    this.notifyStateChange();
  }

  /**
   * 상태 변경 알림
   */
  private notifyStateChange(): void {
    console.log('🔍 Search state changed:', this.searchState);
    this.onStateChange?.(this.searchState);
  }

  // Getter 메서드들
  getSearchState(): SearchState {
    return { 
      ...this.searchState,
      originalExpandedIds: new Set(this.searchState.originalExpandedIds)
    };
  }

  getSearchTerm(): string {
    return this.searchState.term;
  }

  isSearchActive(): boolean {
    return this.searchState.term !== '';
  }

  isSearchExpanded(): boolean {
    return this.searchState.isSearchExpanded;
  }

  setOriginalExpandedIds(expandedIds: Set<string>): void {
    this.searchState.originalExpandedIds = new Set(expandedIds);
  }

  getOriginalExpandedIds(): Set<string> {
    return new Set(this.searchState.originalExpandedIds);
  }

  /**
   * 상태 변경 콜백 설정
   */
  setOnStateChange(callback: ((state: SearchState) => void) | undefined): void {
    this.onStateChange = callback;
  }
}

// Hook for using RiskStepSearchManager
export function useRiskStepSearchManager(
  onStateChange?: (state: SearchState) => void
): [RiskStepSearchManager] {
  const managerRef = useRef<RiskStepSearchManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new RiskStepSearchManager(onStateChange);
  }
  
  return [managerRef.current];
} 