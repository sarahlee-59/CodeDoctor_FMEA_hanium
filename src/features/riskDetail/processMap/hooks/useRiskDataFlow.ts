import { useState, useEffect } from 'react';
import { useRiskStepTreeDataManager } from '../managers/RiskStepTreeDataManager';
import { 
  getFlatItemsForRiskGroup,
  getFlatItemsFromStorage,
  saveFlatItemsToStorage
} from '../../../../entities/flatItem';
import type { FlatItem } from '../../../../entities/flatItem';
import type { TreeNodeData } from '../_types/types';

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

// ? 자동 번호 부여 함수 (name은 수정하지 않고 order만 관리, Level 1부터는 계층적 번호 생성)
const assignAutoNumbers = (nodes: TreeNodeData[], parentNumber: string = ''): TreeNodeData[] => {
  return nodes.map((node, index) => {
    if (!node.isFolder) {
      return {
        ...node,
        order: index, // ? order만 업데이트
        children: node.children && node.children.length > 0 
          ? assignAutoNumbers(node.children, parentNumber)
          : []
      };
    }
    
    // ? Level 0 (Major Process): 배열 인덱스 기반
    if (node.level === 0) {
      const updatedNode = {
        ...node,
        order: index, // ? 배열 인덱스를 order로 설정
        children: node.children && node.children.length > 0 
          ? assignAutoNumbers(node.children, String(index + 1))
          : []
      };
      return updatedNode;
    }
    
    // ? Level 1+ (Step, Failure Mode): 계층적 번호 생성
    let currentNumber: string;
    if (node.level === 1) {
      // Level 1: "부모번호.인덱스" 형태
      currentNumber = `${parentNumber}.${index + 1}`; // 예: "1.1", "1.2"
    } else {
      // Level 2+: "부모번호.인덱스" 형태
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
  
  // 부모-자식 관계 설정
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
      
      // propFlatItems가 있으면 사용, 없으면 저장된 데이터 사용
      if (propFlatItems && propFlatItems.length > 0) {
        setFlatItems(propFlatItems);
      } else if (storedFlatItems.length > 0) {
        const treeData = convertFlatItemsToTreeData(storedFlatItems);
        const numberedTreeData = assignAutoNumbers(treeData);
        const numberedFlatItems = convertTreeDataToFlatItems(numberedTreeData, riskGroupId);
        
        setFlatItems(numberedFlatItems);
      } else {
        setFlatItems([]);
      }
    };
    
    loadFlatItems();
  }, [riskGroupId, propFlatItems, dataRefreshTrigger]);

  // ? 데이터 업데이트 콜백 함수 - RT-Update 상태에 따라 제어
  const handleDataUpdate = () => {
    if (rtUpdateEnabled) {
      console.log('? TreeView에서 데이터 변경됨 - ProcessFlowChart 실시간 새로고침');
      refreshData();
    } else {
      console.log('?? RT-Update 비활성화 - 실시간 새로고침 건너뛰기');
    }
  };

  return {
    flatItems,
    rtUpdateEnabled,
    setRtUpdateEnabled,
    refreshData,
    handleDataUpdate
  };
};
