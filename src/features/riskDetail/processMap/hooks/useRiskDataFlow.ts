import { useState, useEffect } from 'react';
import {
  getFlatItemsForRiskGroup
} from '../../../../entities/flatItem';
import type { FlatItem } from '../../../../entities/flatItem';
import type { RiskStepNode } from '../../_types/types';
// import { applyConsistentPrefixToFlatItems } from '../../../../shared/utils/prefixManager';

interface UseRiskDataFlowProps {
  riskGroupId: number;
  flatItems: FlatItem[];
}

interface UseRiskDataFlowReturn {
  flatItems: FlatItem[];
  rtUpdateEnabled: boolean;
  setRtUpdateEnabled: (enabled: boolean) => void;
  refreshData: () => void;
  handleDataUpdate: () => void;
}

// ? 노드 번호 할당 함수 (사용하지 않음)
// const assignAutoNumbers = (nodes: FlatItem[], parentNumber: string = ''): FlatItem[] => {
//   return nodes.map((node, index) => {
//     if (!node.isFolder) {
//       return {
//         ...node,
//         order: index // ? order를 인덱스로
//       };
//     }
    
//     // ? Level 0 (Major Process): 배열 인덱스 사용
//     if (node.level === 0) {
//       const updatedNode = {
//         ...node,
//         order: index + 1 // ? 배열 인덱스 + 1을 order로 설정 (1부터 시작)
//       };
//       return updatedNode;
//     }
    
//     // ? Level 1+ (Step, Failure Mode): 부모 번호 사용
//     let currentNumber: string;
//     if (node.level === 1) {
//       // Level 1: "부모번호.인덱스" 형식
//       currentNumber = `${parentNumber}.${index + 1}`; // 예: "1.1", "1.2"
//     } else {
//       // Level 2+: "부모번호.인덱스" 형식
//       currentNumber = `${parentNumber}.${index + 1}`; // 예: "1.1.1", "1.1.2"
//     }
    
//     const updatedNode = {
//       ...node,
//       order: index // ? 배열 인덱스를 order로 설정
//     };
    
//     return updatedNode;
//   });
// };

// ? FlatItem을 RiskStepNode로 변환하는 함수 (트리 구조 생성)
const convertFlatItemsToTreeData = (flatItems: FlatItem[]): RiskStepNode[] => {
  const itemMap = new Map<string, RiskStepNode>();
  
  // 모든 아이템을 Map에 추가하고 RiskStepNode로 변환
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
  const rootNodes: RiskStepNode[] = [];
  flatItems.forEach(item => {
    const treeNode = itemMap.get(item.id)!;
    
    if (item.parentId === null) {
      rootNodes.push(treeNode);
    } else {
      const parent = itemMap.get(item.parentId);
      if (parent) {
        if (!parent.children) parent.children = [];
        parent.children.push(treeNode);
      }
    }
  });
  
  // 각 레벨에서 order 순으로 정렬
  const sortByOrder = (nodes: RiskStepNode[]) => {
    nodes.sort((a, b) => a.order - b.order);
    nodes.forEach(node => {
      if (node.children && node.children.length > 0) {
        sortByOrder(node.children);
      }
    });
  };
  
  sortByOrder(rootNodes);
  return rootNodes;
};

// ? RiskStepNode를 FlatItem으로 변환하는 함수
const convertTreeDataToFlatItems = (treeData: RiskStepNode[], riskGroupId: number): FlatItem[] => {
  const result: FlatItem[] = [];
  
  const flatten = (nodes: RiskStepNode[], parentId: string | null = null, level: number = 0): void => {
    nodes.forEach((node, index) => {
      const flatItem: FlatItem = {
        id: node.id,
        riskGroupId,
        name: node.name,
        level,
        parentId,
        isFolder: node.isFolder,
        order: node.order !== undefined ? node.order : index,
        fmeaData: node.fmeaData,
        createdAt: node.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      result.push(flatItem);
      
      // children이 있으면 재귀적으로 처리
      if (node.children && node.children.length > 0) {
        flatten(node.children, node.id, level + 1);
      }
    });
  };
  
  flatten(treeData);
  return result;
};

export const useRiskDataFlow = ({ riskGroupId, flatItems: propFlatItems }: UseRiskDataFlowProps): UseRiskDataFlowReturn => {
  const [flatItems, setFlatItems] = useState<FlatItem[]>([]);
  const [dataRefreshTrigger, setDataRefreshTrigger] = useState(0);
  const [rtUpdateEnabled, setRtUpdateEnabled] = useState(true);

  const refreshData = () => {
    setDataRefreshTrigger(prev => prev + 1);
  };

  // ? FlatItem 데이터 로드 - useEffect로 실시간 업데이트
  useEffect(() => {
    const loadFlatItems = () => {
      let storedFlatItems = getFlatItemsForRiskGroup(riskGroupId);
      
      // propFlatItems가 있는 경우, 새로 전달된 데이터를 사용
      if (propFlatItems && propFlatItems.length > 0) {
        // ⚠️ 접두사 일관성 적용 비활성화: applyConsistentPrefixToFlatItems 함수가 root만 반환하는 버그가 있음
        const consistentFlatItems = propFlatItems; // applyConsistentPrefixToFlatItems(propFlatItems);
        setFlatItems(consistentFlatItems);
      } else if (storedFlatItems.length > 0) {
        // ⚠️ 접두사 일관성 적용 비활성화: applyConsistentPrefixToFlatItems 함수가 root만 반환하는 버그가 있음
        const consistentStoredItems = storedFlatItems; // applyConsistentPrefixToFlatItems(storedFlatItems);
        const treeData = convertFlatItemsToTreeData(consistentStoredItems);
        // 🎯 assignAutoNumbers 호출 제거 - 접두사 일관성만 적용
        const flatItems = convertTreeDataToFlatItems(treeData, riskGroupId);

        setFlatItems(flatItems);
      } else {
        setFlatItems([]);
      }
    };
    
    loadFlatItems();
  }, [riskGroupId, propFlatItems, dataRefreshTrigger]);

  // ? 데이터 업데이트 핸들러 - RT-Update 모드에 따라 처리
  const handleDataUpdate = () => {
    if (rtUpdateEnabled) {
      refreshData();
    }
  };

  // 🎯 삭제 이벤트 리스너 추가
  useEffect(() => {
    const handleFlatItemDeleted = (event: CustomEvent) => {
      const { deletedItemId, riskGroupId: eventRiskGroupId } = event.detail;
      console.log('🗑️ useRiskDataFlow에서 삭제 이벤트 수신:', { deletedItemId, eventRiskGroupId });
      
      // 현재 riskGroupId와 일치하는 경우에만 처리
      if (eventRiskGroupId && eventRiskGroupId === riskGroupId) {
        console.log('🗑️ useRiskDataFlow에서 데이터 새로고침');
        refreshData();
      }
    };

    window.addEventListener('flatItemDeleted', handleFlatItemDeleted as EventListener);
    
    return () => {
      window.removeEventListener('flatItemDeleted', handleFlatItemDeleted as EventListener);
    };
  }, [riskGroupId, refreshData]);

  return {
    flatItems,
    rtUpdateEnabled,
    setRtUpdateEnabled,
    refreshData,
    handleDataUpdate
  };
};