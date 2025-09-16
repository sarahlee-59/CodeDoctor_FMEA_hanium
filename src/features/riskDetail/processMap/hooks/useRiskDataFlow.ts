import { useState, useEffect } from 'react';
import { useRiskStepTreeDataManager } from '../managers/RiskStepTreeDataManager';
import { 
  getFlatItemsForRiskGroup,
  getFlatItemsFromStorage,
  saveFlatItemsToStorage
} from '../../../../entities/flatItem';
import type { FlatItem } from '../../../../entities/flatItem';
import type { TreeNodeData } from '../_types/types';
import { applyConsistentPrefixToFlatItems } from '../../../../shared/utils/prefixManager';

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

// ? 노드 번호 할당 함수 (name을 수정하지 않고 order만 설정, Level 1이하는 자동 번호 할당)
const assignAutoNumbers = (nodes: TreeNodeData[], parentNumber: string = ''): TreeNodeData[] => {
  return nodes.map((node, index) => {
    if (!node.isFolder) {
      return {
        ...node,
        order: index, // ? order를 인덱스로
        children: node.children && node.children.length > 0 
          ? assignAutoNumbers(node.children, parentNumber)
          : []
      };
    }
    
    // ? Level 0 (Major Process): 배열 인덱스 사용
    if (node.level === 0) {
      const updatedNode = {
        ...node,
        order: index + 1, // ? 배열 인덱스 + 1을 order로 설정 (1부터 시작)
        children: node.children && node.children.length > 0 
          ? assignAutoNumbers(node.children, String(index + 1))
          : []
      };
      return updatedNode;
    }
    
    // ? Level 1+ (Step, Failure Mode): 부모 번호 사용
    let currentNumber: string;
    if (node.level === 1) {
      // Level 1: "부모번호.인덱스" 형식
      currentNumber = `${parentNumber}.${index + 1}`; // 예: "1.1", "1.2"
    } else {
      // Level 2+: "부모번호.인덱스" 형식
      currentNumber = `${parentNumber}.${index + 1}`; // 예: "1.1.1", "1.1.2"
    }
    
    const updatedNode = {
      ...node,
      order: index, // ? 배열 인덱스를 order로 설정
      children: node.children && node.children.length > 0 
        ? assignAutoNumbers(node.children, currentNumber)
        : []
    };
    
    return updatedNode;
  });
};

// ? FlatItem을 TreeNodeData로 변환하는 함수
const convertFlatItemsToTreeData = (flatItems: FlatItem[]): TreeNodeData[] => {
  const itemMap = new Map<string, TreeNodeData>();
  
  flatItems.forEach(item => {
    itemMap.set(item.id, {
      ...item,
      children: [],
      isOpen: false,
      isSelected: false,
      isEditing: false,
      newContent: false
    });
  });
  
  // 부모-자식 관계 구성
  const rootNodes: TreeNodeData[] = [];
  
  flatItems.forEach(item => {
    const node = itemMap.get(item.id);
    if (node) {
      if (item.parentId) {
        const parent = itemMap.get(item.parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(node);
        }
      } else {
        rootNodes.push(node);
      }
    }
  });
  
  return rootNodes;
};

// ? TreeNodeData를 FlatItem으로 변환하는 함수
const convertTreeDataToFlatItems = (treeData: TreeNodeData[], riskGroupId: number): FlatItem[] => {
  const flatItems: FlatItem[] = [];
  
  const processNode = (node: TreeNodeData, level: number, parentId: string | null = null): void => {
    const flatItem: FlatItem = {
      id: node.id,
      riskGroupId,
      name: node.name,
      level,
      isFolder: node.isFolder || false,
      parentId,
      order: 0,
      stepOrder: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    flatItems.push(flatItem);
    
    if (node.children && node.children.length > 0) {
      node.children.forEach((child, index) => {
        processNode(child, level + 1, node.id);
      });
    }
  };
  
  treeData.forEach((node, index) => {
    processNode(node, 0);
  });
  
  return flatItems;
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
        // 🎯 접두사 일관성 적용
        const consistentFlatItems = applyConsistentPrefixToFlatItems(propFlatItems);
        setFlatItems(consistentFlatItems);
      } else if (storedFlatItems.length > 0) {
        // 🎯 저장된 데이터에도 접두사 일관성 적용
        const consistentStoredItems = applyConsistentPrefixToFlatItems(storedFlatItems);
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
      console.log('🔄 TreeView에서 데이터 변경 감지 - ProcessFlowChart 업데이트 트리거');
      refreshData();
    } else {
      console.log('⏸️ RT-Update 비활성화 - 업데이트 트리거 무시됨');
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