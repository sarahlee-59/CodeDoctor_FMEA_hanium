import React, { useState, useEffect, useMemo } from 'react';
import { useRiskDetail } from '../_model/useRiskDetail';
import { useRiskStepTreeDataManager } from '../processMap/managers/RiskStepTreeDataManager';
import { useTreeViewToastManager } from './managers/TreeViewToastManager';
import {
  extractIndexNo, 
  getNextIndexNo, 
  initializeMaxIndexNo 
} from '../../../shared/utils/idGenerator';
import { 
  getFlatItemsForRisk,
  addFlatItem,
  updateFlatItem,
  deleteFlatItem
} from '../../../entities/risk/api';
import type { FlatItem, FMEAItem, StepGroup } from '../../../entities/risk/model';
import type { TreeNodeData } from '../_types/types';
import Button from '../../../shared/ui/Button';
import Dropdown from '../../../shared/ui/Dropdown';
import Popup from '../../../shared/ui/Popup';
import { FiPlus, FiEdit2, FiTrash2, FiFilter, FiSearch, FiDownload, FiUpload, FiBarChart2, FiAlertTriangle, FiCheckCircle, FiXCircle } from 'react-icons/fi';


interface FMEATableViewProps {
  failureModes: FMEAItem[];
  onUpdate: (updatedModes: FMEAItem[]) => void;
  riskId?: number; // Risk ID 추가
  steps?: StepGroup[]; // Steps 데이터 추가
}

interface FormData {
  stepNumber: string;
  selectedParentId: string | null; // 선택된 부모 폴더 ID
  selectedParentPath: string; // 선택된 경로 표시용
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  notes: string;
}

// 내부적으로 사용할 ID가 추가된 FMEAItem 타입
interface FMEAItemWithId extends FMEAItem {
  _id: string;
}

const FMEATableView: React.FC<FMEATableViewProps> = ({ failureModes, onUpdate, riskId, steps }) => {

  
  // 고유 ID를 생성하는 함수 (기존 방식 - 내부 UI용)
  const generateUniqueId = () => `fm-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  
  // FlatItem에서 Failure Mode들만 필터링하여 FMEAItem으로 변환
  const convertFlatItemsToFMEAItems = (): FMEAItem[] => {
    if (!riskId) return [];
    
    const flatItems = getFlatItemsForRisk(riskId);
    console.log('🔍 FMEATableView - FlatItems for riskId:', riskId, flatItems);
    
    // FlatItem에서 폴더가 아닌 모든 항목들을 가져오기 (fmeaData가 없어도 포함)
    const failureModeItems = flatItems.filter(item => !item.isFolder);
    console.log('🔍 FMEATableView - Failure mode items:', failureModeItems);
    
    // 만약 FlatItem에 데이터가 없다면, steps 데이터를 사용하여 기본 FMEA 항목 생성
    if (failureModeItems.length === 0 && steps && steps.length > 0) {
      console.log('🔍 FMEATableView - No FlatItem data, using steps data:', steps);
      return steps.flatMap(stepGroup => 
        stepGroup.steps.map(step => ({
          itemId: step.id,
          stepNumber: step.stepNumber?.toString() || '0',
          majorProcesses: stepGroup.name,
          step: step.name,
          substep: '',
          potentialFailureModes: '',
          potentialCausesOfFailure: '',
          potentialEffectsOfFailure: '',
          avgO: 1,
          avgS: 1,
          avgD: 1,
          avgRPN: 1,
          rankNumber: 0,
          notes: ''
        }))
      );
    }
    
    return failureModeItems.map(item => ({
      itemId: item.id,
      stepNumber: extractIndexNo(item.id)?.toString() || '0',
      majorProcesses: findMajorProcessName(item, flatItems),
      step: findStepName(item, flatItems),
      substep: '',
      potentialFailureModes: item.fmeaData?.potentialFailureModes || item.name || '',
      potentialCausesOfFailure: item.fmeaData?.potentialCausesOfFailure || '',
      potentialEffectsOfFailure: item.fmeaData?.potentialEffectsOfFailure || '',
      avgO: item.fmeaData?.avgO || 1,
      avgS: item.fmeaData?.avgS || 1,
      avgD: item.fmeaData?.avgD || 1,
      avgRPN: item.fmeaData?.avgRPN || 1,
      rankNumber: item.fmeaData?.rankNumber || 0,
      notes: item.fmeaData?.notes || ''
    }));
  };

  // FlatItem에서 Major Process 이름 찾기
  const findMajorProcessName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 0) return item.name;
    
    let currentItem = item;
    while (currentItem.parentId) {
      const parent = allItems.find(i => i.id === currentItem.parentId);
      if (!parent) break;
      
      if (parent.level === 0) {
        // 번호를 포함한 전체 이름 반환
        return parent.name;
      }
      currentItem = parent;
    }
    return '';
  };

  // FlatItem에서 Step 이름 찾기
  const findStepName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 1) return item.name;
    
    if (item.parentId) {
      const parent = allItems.find(i => i.id === item.parentId);
      if (parent && parent.level === 1) {
        // 번호를 포함한 전체 이름 반환
        return parent.name;
      }
    }
    return '';
  };

  // 실시간으로 FlatItem에서 데이터 로드
  const currentFailureModes = convertFlatItemsToFMEAItems();
  console.log('🔍 FMEATableView - currentFailureModes:', currentFailureModes.length, currentFailureModes);
  
  // props로 전달된 failureModes와 내부 데이터를 병합
  const allFailureModes = useMemo(() => {
    const internalModes = currentFailureModes;
    const propModes = failureModes || [];
    
    // 내부 데이터가 있으면 내부 데이터 우선, 없으면 props 데이터 사용
    return internalModes.length > 0 ? internalModes : propModes;
  }, [currentFailureModes, failureModes]);
  
  // 각 아이템에 고유 ID 부여 (itemId가 없는 경우에만)
  const failureModesWithIds = useMemo(() => {
    const result = allFailureModes.map(item => ({
      ...item,
      _id: (item as FMEAItemWithId)._id || item.itemId || generateUniqueId()
    })) as FMEAItemWithId[];
    
    console.log('🔍 FMEATableView - failureModesWithIds:', result.length, result);
    return result;
  }, [allFailureModes]);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [sortOrder, setSortOrder] = useState<'step-number' | 'rank-number' | 'major-process' | 'created-newest' | 'created-oldest'>('step-number');

  // 정렬 옵션 정의
  const sortOptions = [
    { value: 'step-number', label: 'Step Number' },
    { value: 'rank-number', label: 'Rank Number' },
    { value: 'major-process', label: 'Major Process Groups' },
    { value: 'created-newest', label: '최근 생성순' },
    { value: 'created-oldest', label: '오래된 생성순' }
  ];

  const [formData, setFormData] = useState<FormData>({
    stepNumber: '',
    selectedParentId: null,
    selectedParentPath: '루트',
    potentialFailureModes: '',
    potentialCausesOfFailure: '',
    potentialEffectsOfFailure: '',
    avgO: 1,
    avgS: 1,
    avgD: 1,
    notes: ''
  });

  const [showTreeSelector, setShowTreeSelector] = useState(false);
  const [showWhitespaceConfirm, setShowWhitespaceConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);

  // 트리 구조를 TreeNodeData로 변환
  const getTreeStructure = (): TreeNodeData[] => {
    if (!riskId) return [];
    
    const flatItems = getFlatItemsForRisk(riskId);
    
    // FlatItem을 TreeNodeData로 변환하는 함수 (RiskStepsView에서 가져옴)
    const convertFlatItemsToTreeData = (flatItems: FlatItem[]): TreeNodeData[] => {
      const itemMap = new Map<string, TreeNodeData>();
      
      // 모든 아이템을 Map에 추가
      flatItems.forEach(item => {
        itemMap.set(item.id, {
          ...item,
          children: [],
          isOpen: true, // 트리 선택기에서는 모든 노드 열기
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
      
      // 각 레벨에서 order 순으로 정렬
      const sortByOrder = (items: TreeNodeData[]) => {
        items.sort((a, b) => a.order - b.order);
        items.forEach(item => {
          if (item.children && item.children.length > 0) {
            sortByOrder(item.children);
          }
        });
      };
      
      sortByOrder(rootItems);
      return rootItems;
    };

    return convertFlatItemsToTreeData(flatItems);
  };

  // 선택된 노드의 전체 경로 생성
  const getNodePath = (nodeId: string | null): string => {
    if (!nodeId || !riskId) return '루트';
    
    const flatItems = getFlatItemsForRisk(riskId);
    const buildPath = (itemId: string): string[] => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return [];
      
      // 번호를 포함한 전체 이름 사용 (번호 제거하지 않음)
      const fullName = item.name;
      
      if (item.parentId) {
        return [...buildPath(item.parentId), fullName];
      } else {
        return [fullName];
      }
    };
    
    const pathArray = buildPath(nodeId);
    return pathArray.length > 0 ? pathArray.join(' > ') : '루트';
  };

  // 새 항목 추가 시 다음 step number를 미리 표시
  const handleShowAddForm = () => {
    // localStorage의 maxIndexNo를 실제 데이터와 동기화
    if (riskId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const failureModeItems = flatItems.filter(item => !item.isFolder && item.fmeaData);
      
      if (failureModeItems.length > 0) {
        // 기존 Failure Mode ID들로 maxIndexNo 초기화
        const failureModeIds = failureModeItems.map(item => item.id);
        initializeMaxIndexNo(failureModeIds, riskId);
      }
    }
    
    // 동기화된 후 다음 번호 가져오기
    const nextIndexNo = getNextIndexNo(riskId);
    
    // Form 데이터 초기화 및 다음 step number 설정
    setFormData({
      stepNumber: nextIndexNo.toString(),
      selectedParentId: null,
      selectedParentPath: '루트',
      potentialFailureModes: '',
      potentialCausesOfFailure: '',
      potentialEffectsOfFailure: '',
      avgO: 1,
      avgS: 1,
      avgD: 1,
      notes: ''
    });
    setShowAddForm(true);
  };

  const sortedFailureModes = useMemo(() => {
    return [...failureModesWithIds].sort((a, b) => {
      if (sortOrder === 'step-number') {
        const aNum = a.itemId ? (extractIndexNo(a.itemId) || 0) : 0;
        const bNum = b.itemId ? (extractIndexNo(b.itemId) || 0) : 0;
        return aNum - bNum;
      } else if (sortOrder === 'rank-number') {
        const aRank = parseInt(a.rankNumber.toString(), 10);
        const bRank = parseInt(b.rankNumber.toString(), 10);
        return aRank - bRank;
      } else if (sortOrder === 'major-process') {
        // Major Process로 그룹핑 정렬
        const aMajor = a.majorProcesses;
        const bMajor = b.majorProcesses;
        
        // 먼저 Major Process 이름으로 정렬
        const majorComparison = aMajor.localeCompare(bMajor);
        if (majorComparison !== 0) {
          return majorComparison;
        }
        
        // 같은 Major Process 내에서는 Step Number로 정렬
        const aNum = a.itemId ? (extractIndexNo(a.itemId) || 0) : 0;
        const bNum = b.itemId ? (extractIndexNo(b.itemId) || 0) : 0;
        return aNum - bNum;
      } else if (sortOrder === 'created-newest' || sortOrder === 'created-oldest') {
        // 생성 시간 기준 정렬 - FlatItem에서 createdAt 가져오기
        if (!riskId) return 0;
        
        const flatItems = getFlatItemsForRisk(riskId);
        const aFlatItem = flatItems.find(item => item.id === a.itemId);
        const bFlatItem = flatItems.find(item => item.id === b.itemId);
        
        if (!aFlatItem || !bFlatItem) return 0;
        
        const aTime = new Date(aFlatItem.createdAt || '').getTime();
        const bTime = new Date(bFlatItem.createdAt || '').getTime();
        
        if (sortOrder === 'created-newest') {
          // 가장 최근 생성된 것부터 (내림차순)
          return bTime - aTime;
        } else {
          // 가장 오래된 것부터 (오름차순)
          return aTime - bTime;
        }
      }
      return 0;
    });
  }, [failureModesWithIds, sortOrder, riskId]);

  const calculateRPN = (o: number, s: number, d: number) => {
    return o * s * d;
  };



  // RPN 기반으로 모든 Failure Mode의 Rank 재계산 및 업데이트
  const recalculateAllRanks = () => {
    if (!riskId) return;
    
    const allItems = getFlatItemsForRisk(riskId);
    const failureModeItems = allItems.filter(item => !item.isFolder && item.fmeaData);
    
    // RPN으로 정렬하여 rank 계산
    const sortedByRPN = [...failureModeItems].sort((a, b) => (b.fmeaData?.avgRPN || 0) - (a.fmeaData?.avgRPN || 0));
    
    // 각 항목의 rank 업데이트
    sortedByRPN.forEach((item, index) => {
      if (item.fmeaData) {
        updateFlatItem(item.id, {
          fmeaData: {
            ...item.fmeaData,
            rankNumber: index + 1
          }
        });
      }
    });
  };

  const handleAdd = () => {
    if (!riskId) return;

    // 🎯 공백만 입력된 경우 확인 팝업 표시
    const trimmedName = formData.potentialFailureModes.trim();
    const isOnlyWhitespace = formData.potentialFailureModes !== '' && trimmedName === '';
    
    if (isOnlyWhitespace) {
      setShowWhitespaceConfirm(true);
      return;
    }
    
    const newRPN = calculateRPN(formData.avgO, formData.avgS, formData.avgD);
    
    // 선택된 부모의 level을 확인하여 새 Failure Mode의 level 결정
    let level = 0; // 기본값 (루트 레벨)
    
    if (formData.selectedParentId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const parent = flatItems.find(item => item.id === formData.selectedParentId);
      if (parent) {
        level = parent.level + 1; // 부모 level + 1
      }
    }
    
    // FlatItem 추가
    const newFlatItem = addFlatItem(
      riskId,
      formData.selectedParentId,
      formData.potentialFailureModes || 'New Failure Mode',
      false, // isFolder - Failure Mode는 폴더가 아님
      level
    );
    
    // FMEA 데이터 업데이트
    updateFlatItem(newFlatItem.id, {
      fmeaData: {
        potentialFailureModes: formData.potentialFailureModes,
        potentialCausesOfFailure: formData.potentialCausesOfFailure,
        potentialEffectsOfFailure: formData.potentialEffectsOfFailure,
        avgO: formData.avgO,
        avgS: formData.avgS,
        avgD: formData.avgD,
        avgRPN: newRPN,
        rankNumber: 0, // 임시값, 아래에서 재계산
        notes: formData.notes
      }
    });
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks();
    
    // 상위 컴포넌트에 업데이트된 데이터 전달
    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);
    
    // 폼 초기화
    setFormData({
      stepNumber: '',
      selectedParentId: null,
      selectedParentPath: '루트',
      potentialFailureModes: '',
      potentialCausesOfFailure: '',
      potentialEffectsOfFailure: '',
      avgO: 1,
      avgS: 1,
      avgD: 1,
      notes: ''
    });
    setShowAddForm(false);
  };

  const handleEdit = (id: string) => {
    const mode = failureModesWithIds.find(item => item._id === id);
    if (!mode || !riskId) return;
    
    // 해당 Failure Mode의 부모 정보 찾기
    const flatItems = getFlatItemsForRisk(riskId);
    const failureModeItem = flatItems.find(item => item.id === mode.itemId);
    
    const selectedParentId = failureModeItem?.parentId || null;
    const selectedParentPath = getNodePath(selectedParentId);
    
    setFormData({
      stepNumber: mode.stepNumber,
      selectedParentId,
      selectedParentPath,
      potentialFailureModes: mode.potentialFailureModes,
      potentialCausesOfFailure: mode.potentialCausesOfFailure,
      potentialEffectsOfFailure: mode.potentialEffectsOfFailure,
      avgO: mode.avgO,
      avgS: mode.avgS,
      avgD: mode.avgD,
      notes: mode.notes
    });
    setEditingId(id);
  };

  const handleUpdate = () => {
    if (editingId === null || !riskId) return;

    const editingMode = failureModesWithIds.find(item => item._id === editingId);
    if (!editingMode || !editingMode.itemId) return;

    const newRPN = calculateRPN(formData.avgO, formData.avgS, formData.avgD);
    
    // 선택된 부모의 level을 확인하여 level 결정
    let level = 0;
    
    if (formData.selectedParentId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const parent = flatItems.find(item => item.id === formData.selectedParentId);
      if (parent) {
        level = parent.level + 1;
      }
    }
    
    // FlatItem 업데이트
    updateFlatItem(editingMode.itemId, {
      name: formData.potentialFailureModes || 'Updated Failure Mode',
      parentId: formData.selectedParentId,
      level,
      fmeaData: {
        potentialFailureModes: formData.potentialFailureModes,
        potentialCausesOfFailure: formData.potentialCausesOfFailure,
        potentialEffectsOfFailure: formData.potentialEffectsOfFailure,
        avgO: formData.avgO,
        avgS: formData.avgS,
        avgD: formData.avgD,
        avgRPN: newRPN,
        rankNumber: 0, // 임시값, 아래에서 재계산
        notes: formData.notes
      },
      updatedAt: new Date().toISOString()
    });
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks();
    
    // 상위 컴포넌트에 업데이트된 데이터 전달
    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);
    
    setEditingId(null);
    setFormData({
      stepNumber: '',
      selectedParentId: null,
      selectedParentPath: '루트',
      potentialFailureModes: '',
      potentialCausesOfFailure: '',
      potentialEffectsOfFailure: '',
      avgO: 1,
      avgS: 1,
      avgD: 1,
      notes: ''
    });
  };

  const handleDelete = (id: string) => {
    if (!riskId) return;
    
    const modeToDelete = failureModesWithIds.find(item => item._id === id);
    if (!modeToDelete || !modeToDelete.itemId) return;
    
    // 삭제 확인 팝업 표시
    setItemToDelete({ 
      id: modeToDelete.itemId, 
      name: modeToDelete.potentialFailureModes || 'Untitled' 
    });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (!itemToDelete || !riskId) return;
    
    // FlatItem DB에서 삭제
    deleteFlatItem(itemToDelete.id);
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks();
    
    // 상위 컴포넌트에 업데이트된 데이터 전달
    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);
    
    // 팝업 닫기
    setShowDeleteConfirm(false);
    setItemToDelete(null);
  };

  const handleCancel = () => {
    setEditingId(null);
    setShowAddForm(false);
    setShowTreeSelector(false);
    setFormData({
      stepNumber: '',
      selectedParentId: null,
      selectedParentPath: '루트',
      potentialFailureModes: '',
      potentialCausesOfFailure: '',
      potentialEffectsOfFailure: '',
      avgO: 1,
      avgS: 1,
      avgD: 1,
      notes: ''
    });
  };

  // 선택된 노드까지의 모든 부모 경로 찾기 및 해당 폴더까지 완전 확장
  const getExpandedNodesForPath = (nodeId: string | null, editingFailureModeId?: string | null): Set<string> => {
    const expandedNodes = new Set<string>();
    
    if (!nodeId || !riskId) return expandedNodes;
    
    const flatItems = getFlatItemsForRisk(riskId);
    const addParentsToExpanded = (itemId: string) => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return;
      
      if (item.parentId) {
        expandedNodes.add(item.parentId); // 부모 노드를 확장 목록에 추가
        addParentsToExpanded(item.parentId); // 재귀적으로 상위 부모들도 추가
      }
    };
    
    addParentsToExpanded(nodeId);
    
    // 수정 중인 Failure Mode가 있는 경우, 해당 부모 폴더도 확장
    if (editingFailureModeId && editingId !== null) {
      const editingMode = failureModesWithIds.find(item => item._id === editingId);
      if (editingMode) {
        const editingModeItem = flatItems.find(item => item.id === editingMode.itemId);
        if (editingModeItem?.parentId) {
          expandedNodes.add(editingModeItem.parentId);
          addParentsToExpanded(editingModeItem.parentId);
        }
      }
    }
    
    return expandedNodes;
  };

  // 트리 노드 렌더링 컴포넌트
  const TreeSelectorNode: React.FC<{
    node: TreeNodeData;
    level: number;
    onSelect: (nodeId: string | null, path: string) => void;
    selectedId: string | null;
    expandedNodes: Set<string>;
    editingFailureModeId?: string | null;
  }> = ({ node, level, onSelect, selectedId, expandedNodes, editingFailureModeId }) => {
    // 해당 노드가 확장 목록에 있으면 확장된 상태로 시작
    const [isExpanded, setIsExpanded] = useState(expandedNodes.has(node.id));
    const isSelected = selectedId === node.id;
    
    // 수정 중인 Failure Mode인지 확인
    const isEditingFailureMode = !node.isFolder && editingFailureModeId && 
      failureModesWithIds.some(fm => fm._id === editingFailureModeId && fm.itemId === node.id);
    
    return (
      <div>
        <div
          className={`
            flex items-center py-2 px-3 select-none rounded-lg mx-2 transition-all duration-200
            ${node.isFolder ? 'cursor-pointer hover:bg-slate-700 hover:shadow-sm' : 'cursor-default'}
            ${isSelected ? 'bg-slate-700 border-l-4 border-blue-500 shadow-sm' : ''}
            ${isEditingFailureMode ? 'bg-yellow-900 border-l-4 border-yellow-500 shadow-sm' : ''}
            ${!node.isFolder ? 'text-slate-400' : ''}
          `}
          style={{ paddingLeft: `${level * 24 + 12}px` }}
          onClick={() => {
            // 폴더만 선택 가능
            if (node.isFolder) {
              const path = getNodePath(node.id);
              onSelect(node.id, path);
            }
          }}
        >
          {/* 확장/축소 버튼 (폴더에만 표시) */}
          {node.isFolder && node.children && node.children.length > 0 && (
            <button
              className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded mr-2 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
            >
              {isExpanded ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="transition-transform">
                  <path d="M7 10l5 5 5-5z"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="transition-transform">
                  <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                </svg>
              )}
            </button>
          )}
          {!node.isFolder && <div className="w-7 flex-shrink-0" />}
          
          {/* 아이콘 */}
          <div className="mr-3">
            {node.isFolder ? (
              <div className="p-1.5 bg-yellow-900 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="#FDC400">
                  <path d="M1.75 2A.75.75 0 0 0 1 2.75v10.5c0 .414.336.75.75.75h12.5a.75.75 0 0 0 .75-.75v-8.5A.75.75 0 0 0 14.25 4H7.414l-1.167-1.167A.75.75 0 0 0 5.75 2.5H1.75z"/>
                </svg>
              </div>
            ) : (
              <div className="flex items-center">
                <div className="p-1.5 bg-slate-700 rounded-lg">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className={`${isEditingFailureMode ? 'text-yellow-400' : 'text-slate-400'}`}>
                    <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V6.621a1.5 1.5 0 0 0-.44-1.06L9.94 1.94A1.5 1.5 0 0 0 8.878 1.5H3.5zM4 4a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2A.5.5 0 0 1 4 4zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 6zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 8z"/>
                  </svg>
                </div>
                {isEditingFailureMode && (
                  <span className="ml-2 px-2 py-1 text-xs bg-yellow-900 text-yellow-200 rounded-full font-medium">편집중</span>
                )}
              </div>
            )}
          </div>
          
          {/* 노드 이름 */}
          <div className={`text-sm ${node.isFolder ? 'font-semibold text-slate-100' : 'font-normal text-slate-300'} ${isEditingFailureMode ? 'font-semibold text-yellow-300' : ''}`}>
            {(() => {
              // 하이픈을 기준으로 문자열 분리 (더 확실한 방법)
              const hyphenIndex = node.name.indexOf(' - ');
              
              if (hyphenIndex > 0) {
                // 하이픈 앞의 모든 텍스트를 인덱스로 처리 (공백 문자 제거)
                const indexPart = node.name.substring(0, hyphenIndex).trim();
                const titlePart = node.name.substring(hyphenIndex + 3).trim(); // ' - ' 이후 부분
                
                return (
                  <>
                    <span className="font-bold text-slate-100">{indexPart}</span>
                    <span className="text-slate-400 mx-1">-</span>
                    <span>{titlePart}</span>
                  </>
                );
              }
              
              // 하이픈이 없는 경우 원래 텍스트 그대로 표시
              return node.name;
            })()}
            {!node.isFolder && (
              <span className="ml-2 text-xs text-slate-400 bg-slate-700 px-2 py-0.5 rounded-full">
                Failure Mode
              </span>
            )}
          </div>
        </div>
        
        {/* 자식 노드들 */}
        {isExpanded && node.children && (
          <div className="ml-4 border-l border-slate-600">
            {node.children.map((child) => (
              <TreeSelectorNode
                key={child.id}
                node={child}
                level={level + 1}
                onSelect={onSelect}
                selectedId={selectedId}
                expandedNodes={expandedNodes}
                editingFailureModeId={editingFailureModeId}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderForm = (isEdit: boolean) => {
    const treeData = getTreeStructure();
    const expandedNodes = getExpandedNodesForPath(formData.selectedParentId, isEdit ? editingId : null);

    // Edit 모드에서 원래 위치 정보 가져오기
    let originalParentId: string | null = null;
    let originalParentPath: string = '';
    
    if (isEdit && editingId) {
      const editingMode = failureModesWithIds.find(item => item._id === editingId);
      if (editingMode && riskId) {
        const flatItems = getFlatItemsForRisk(riskId);
        const failureModeItem = flatItems.find(item => item.id === editingMode.itemId);
        originalParentId = failureModeItem?.parentId || null;
        originalParentPath = getNodePath(originalParentId);
      }
    }
    
    // 위치가 변경되었는지 확인
    const isLocationChanged = isEdit && (formData.selectedParentId !== originalParentId);

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-slate-700">
          {/* 헤더 */}
          <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 text-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                  <FiBarChart2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xl font-semibold">
                    {isEdit ? 'Edit FMEA Record' : 'Add New FMEA Record'}
                  </h4>
                  <p className="text-blue-100 text-sm mt-1">
                    {isEdit ? 'Update failure mode analysis data' : 'Create a new failure mode analysis entry'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCancel}
                className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
                title="닫기"
              >
                <FiXCircle className="w-6 h-6" />
              </button>
            </div>
          </div>
        
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-200 mb-2">
                    Step Number (Auto Generated)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formData.stepNumber}
                      readOnly
                      className="w-full px-4 py-3 border border-slate-600 rounded-lg bg-slate-700 cursor-not-allowed text-slate-300 font-mono"
                      title="Step Number is auto-generated via UCID system and cannot be edited"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <FiCheckCircle className="w-5 h-5 text-green-400" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-200 mb-2">
                    위치 선택 (Location Selection) *
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowTreeSelector(!showTreeSelector)}
                      className="flex-1 px-4 py-3 text-left border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-700 hover:bg-slate-600 transition-colors text-slate-200"
                    >
                      <span className="text-sm text-slate-200">
                        {formData.selectedParentPath || '위치를 선택하세요'}
                      </span>
                    </button>
                                         {/* Edit 모드에서 위치가 변경된 경우에만 undo 버튼 표시 */}
                     {isEdit && isLocationChanged && (
                       <button
                         type="button"
                         onClick={() => {
                           setFormData({
                             ...formData,
                             selectedParentId: originalParentId,
                             selectedParentPath: originalParentPath || '루트'
                           });
                         }}
                         className="px-4 py-3 text-blue-400 hover:text-blue-300 border border-blue-600 rounded-lg hover:bg-blue-900 flex items-center space-x-2 transition-colors"
                         title="원래 위치로 되돌리기"
                       >
                         <FiUpload className="w-4 h-4 rotate-90" />
                         <span className="text-sm font-medium">되돌리기</span>
                       </button>
                     )}
                     {/* Add 모드이거나 Edit 모드에서 위치가 변경되지 않은 경우 초기화 버튼 표시 */}
                     {((!isEdit && formData.selectedParentId) || (isEdit && !isLocationChanged && formData.selectedParentId)) && (
                       <button
                         type="button"
                         onClick={() => {
                           setFormData({
                             ...formData,
                             selectedParentId: null,
                             selectedParentPath: '루트'
                           });
                         }}
                         className="px-4 py-3 text-slate-400 hover:text-slate-300 border border-slate-600 rounded-lg hover:bg-slate-700 transition-colors"
                         title="선택 해제"
                       >
                         <FiXCircle className="w-5 h-5" />
                       </button>
                     )}
                  </div>
                </div>
              </div>

                             {/* 선택된 위치 표시 */}
               {formData.selectedParentId !== null && (
                 <div className="md:col-span-2">
                   <div className="p-4 bg-gradient-to-r from-slate-700 to-slate-800 border border-slate-600 rounded-lg">
                     <div className="flex items-center space-x-2 mb-2">
                       <FiCheckCircle className="w-5 h-5 text-green-400" />
                       <div className="text-sm font-semibold text-green-300">
                         {isEdit && isLocationChanged ? '새로 이동시킬 위치:' : '선택된 위치:'}
                       </div>
                     </div>
                     <div className="text-sm text-green-200 font-medium">
                       {formData.selectedParentPath} {'>'}  [{isEdit ? 'FMEA Record 이동' : '새 FMEA Record'}]
                     </div>
                     {isEdit && isLocationChanged && (
                       <div className="mt-2 text-xs text-slate-400">
                         <span className="font-medium">기존 위치:</span> {originalParentPath || '루트'}
                       </div>
                     )}
                   </div>
                 </div>
               )}
            </div>

                         {/* 트리 선택기 */}
             {showTreeSelector && (
               <div className="mt-6 border border-slate-600 rounded-lg bg-slate-800 shadow-lg max-h-60 overflow-y-auto">
                 <div className="p-4 border-b border-slate-600 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600">
                   <div className="flex items-center justify-between">
                     <div className="flex items-center space-x-2">
                       <FiFilter className="w-5 h-5 text-slate-300" />
                       <span className="text-sm font-semibold text-slate-200">폴더 선택</span>
                     </div>
                     <button
                       type="button"
                       onClick={() => setShowTreeSelector(false)}
                       className="p-1 hover:bg-slate-700 rounded transition-colors"
                     >
                       <FiXCircle className="w-5 h-5 text-slate-400" />
                     </button>
                   </div>
                 </div>
            
                 {/* 루트 선택 옵션 */}
                 <div
                   className={`
                     flex items-center py-3 px-4 cursor-pointer hover:bg-slate-700 border-b border-slate-600 transition-colors
                     ${formData.selectedParentId === null ? 'bg-slate-700 border-l-4 border-blue-500' : ''}
                   `}
                   onClick={() => {
                     setFormData({
                       ...formData,
                       selectedParentId: null,
                       selectedParentPath: '루트'
                     });
                     setShowTreeSelector(false);
                   }}
                 >
                   <div className="mr-3">
                     <div className="p-2 bg-slate-700 rounded-lg">
                       <FiBarChart2 className="w-4 h-4 text-blue-400" />
                     </div>
                   </div>
                   <span className="text-sm font-medium text-slate-200">루트 (최상위)</span>
                 </div>
            
                {/* 트리 구조 */}
                <div className="p-3">
                  {treeData.map((node) => (
                    <TreeSelectorNode
                      key={node.id}
                      node={node}
                      level={0}
                      onSelect={(nodeId, path) => {
                        setFormData({
                          ...formData,
                          selectedParentId: nodeId,
                          selectedParentPath: path
                        });
                        setShowTreeSelector(false);
                      }}
                      selectedId={formData.selectedParentId}
                      expandedNodes={expandedNodes}
                      editingFailureModeId={isEdit ? editingId : null}
                    />
                  ))}
                </div>
              </div>
            )}

                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
               <div className="md:col-span-2">
                 <label className="block text-sm font-semibold text-slate-200 mb-2">
                   Potential Failure Modes *
                 </label>
                 <textarea
                   value={formData.potentialFailureModes}
                   onChange={(e) => setFormData({ ...formData, potentialFailureModes: e.target.value })}
                   rows={3}
                   className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                   placeholder="Describe the potential failure mode..."
                   required
                 />
               </div>

               <div className="md:col-span-2">
                 <label className="block text-sm font-semibold text-slate-200 mb-2">
                   Potential Causes of Failure
                 </label>
                 <textarea
                   value={formData.potentialCausesOfFailure}
                   onChange={(e) => setFormData({ ...formData, potentialCausesOfFailure: e.target.value })}
                   rows={3}
                   className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                   placeholder="List the potential causes of this failure..."
                 />
               </div>

               <div className="md:col-span-2">
                 <label className="block text-sm font-semibold text-slate-200 mb-2">
                   Potential Effects of Failure
                 </label>
                 <textarea
                   value={formData.potentialEffectsOfFailure}
                   onChange={(e) => setFormData({ ...formData, potentialEffectsOfFailure: e.target.value })}
                   rows={3}
                   className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                   placeholder="Describe the potential effects of this failure..."
                 />
               </div>
             </div>

                         {/* O, S, D, RPN을 카드 형태로 배치 */}
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
               <div className="bg-gradient-to-br from-blue-900 to-blue-800 p-4 rounded-lg border border-blue-700">
                 <label className="block text-sm font-semibold text-blue-200 mb-2">
                   Occurrence (O)
                 </label>
                 <input
                   type="number"
                   min="0"
                   max="10"
                   step="0.01"
                   value={formData.avgO}
                   onChange={(e) => setFormData({ ...formData, avgO: parseFloat(e.target.value) || 0 })}
                   className="w-full px-3 py-2 border border-blue-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-700 text-slate-200"
                 />
               </div>

               <div className="bg-gradient-to-br from-red-900 to-red-800 p-4 rounded-lg border border-red-700">
                 <label className="block text-sm font-semibold text-red-200 mb-2">
                   Severity (S)
                 </label>
                 <input
                   type="number"
                   min="0"
                   max="10"
                   step="0.01"
                   value={formData.avgS}
                   onChange={(e) => setFormData({ ...formData, avgS: parseFloat(e.target.value) || 0 })}
                   className="w-full px-3 py-2 border border-red-600 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 bg-slate-700 text-slate-200"
                 />
               </div>

               <div className="bg-gradient-to-br from-yellow-900 to-yellow-800 p-4 rounded-lg border border-yellow-700">
                 <label className="block text-sm font-semibold text-yellow-200 mb-2">
                   Detectability (D)
                 </label>
                 <input
                   type="number"
                   min="0"
                   max="10"
                   step="0.01"
                   value={formData.avgD}
                   onChange={(e) => setFormData({ ...formData, avgD: parseFloat(e.target.value) || 0 })}
                   className="w-full px-3 py-2 border border-yellow-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 bg-slate-700 text-slate-200"
                 />
               </div>

               <div className="bg-gradient-to-br from-purple-900 to-purple-800 p-4 rounded-lg border border-purple-700">
                 <label className="block text-sm font-semibold text-purple-200 mb-2">
                   RPN (Auto Calculated)
                 </label>
                 <input
                   type="number"
                   value={calculateRPN(formData.avgO, formData.avgS, formData.avgD)}
                   readOnly
                   className="w-full px-3 py-2 border border-purple-600 rounded-md bg-purple-900 font-semibold text-purple-200"
                 />
               </div>
             </div>

            {/* Notes를 더 큰 영역으로 */}
            <div className="mt-6">
              <label className="block text-sm font-semibold text-slate-200 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                placeholder="Additional notes or comments..."
              />
            </div>

            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-600">
              <Button
                variant="secondary"
                onClick={handleCancel}
                className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={isEdit ? handleUpdate : handleAdd}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isEdit ? 'Update Record' : 'Add Record'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 데이터가 없을 때는 빈 상태 메시지만 표시하고, 헤더와 컨트롤은 항상 표시
  // steps 데이터가 있거나 failureModesWithIds가 있으면 데이터가 있는 것으로 간주
  const hasData = (steps && steps.length > 0) || (failureModesWithIds && failureModesWithIds.length > 0);
  
  // 디버깅을 위한 로그
  console.log('🔍 FMEATableView - Debug Info:', {
    steps: steps?.length || 0,
    failureModesWithIds: failureModesWithIds?.length || 0,
    hasData,
    riskId,
    showAddForm,
    editingId
  });

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-800">
      {/* 헤더 및 컨트롤 - 항상 표시 */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 border-b border-slate-600 shadow-lg">
        <div className="px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-slate-700 rounded-lg">
                  <FiBarChart2 className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-100">FMEA Table</h3>
                  <p className="text-sm text-slate-400">Failure Mode and Effects Analysis</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 ml-8">
                <label className="text-sm font-medium text-slate-300">Sort By:</label>
                <Dropdown
                  options={sortOptions}
                  value={sortOrder}
                  onChange={(value) => setSortOrder(value as 'step-number' | 'rank-number' | 'major-process' | 'created-newest' | 'created-oldest')}
                  className="w-48"
                />
              </div>
            </div>
            
            {!showAddForm && editingId === null && (
              <Button
                variant="primary"
                onClick={handleShowAddForm}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <FiPlus className="w-5 h-5" />
                <span>Add New FMEA Record</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 추가 폼 */}
      {showAddForm && renderForm(false)}

      {/* 편집 폼 */}
      {editingId !== null && renderForm(true)}

      {/* 테이블 또는 빈 상태 */}
      {hasData ? (
        <div className="flex-1 overflow-hidden">
          <div className="h-full overflow-auto">
            <div className="bg-slate-800 rounded-lg shadow-sm border border-slate-700 m-6">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-700">
                  <thead className="bg-slate-700">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        Step #
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        Major Process
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        Step
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        Failure Mode
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600 w-[200px]">
                        Cause
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600 w-[200px]">
                        Effect
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        O
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        S
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        D
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        RPN
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider border-r border-slate-600">
                        Rank
                      </th>
                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-slate-800 divide-y divide-slate-700">
                    {sortedFailureModes.map((item, index) => (
                      <tr 
                        key={item._id} 
                        className={`hover:bg-slate-700 transition-colors ${editingId === item._id ? 'bg-slate-600' : ''} ${index % 2 === 0 ? 'bg-slate-800' : 'bg-slate-750'}`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-100 border-r border-slate-600">
                          {item.itemId ? (extractIndexNo(item.itemId) || '-') : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <span className="font-medium">{item.majorProcesses}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          {item.step}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <div className="max-w-xs">
                            <span className="font-medium">{item.potentialFailureModes}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs break-words">
                            {item.potentialCausesOfFailure}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs break-words">
                            {item.potentialEffectsOfFailure}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center border-r border-slate-600">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900 text-blue-200">
                            {item.avgO.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center border-r border-slate-600">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900 text-red-200">
                            {item.avgS.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center border-r border-slate-600">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-900 text-yellow-200">
                            {item.avgD.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center border-r border-slate-600">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-purple-900 text-purple-200">
                            {item.avgRPN.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center border-r border-slate-600">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-700 text-slate-200">
                            #{item.rankNumber}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          {editingId !== item._id && (
                            <div className="flex justify-center space-x-2">
                              <button
                                onClick={() => handleEdit(item._id)}
                                className="p-2 text-blue-400 hover:text-blue-300 hover:bg-slate-700 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <FiEdit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(item._id)}
                                className="p-2 text-red-400 hover:text-red-300 hover:bg-slate-700 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center py-16">
            <div className="p-4 bg-slate-700 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <FiAlertTriangle className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-100 mb-2">No FMEA data available</h3>
            <p className="text-slate-400 mb-6 max-w-md">
              Start building your failure mode analysis by creating your first FMEA record.
            </p>
            <Button
              variant="primary"
              onClick={handleShowAddForm}
              className="flex items-center space-x-2 mx-auto bg-blue-600 hover:bg-blue-700 text-white"
            >
              <FiPlus className="w-5 h-5" />
              <span>Create First FMEA Record</span>
            </Button>
          </div>
        </div>
      )}

      {/* 🎯 공백 입력 확인 팝업 */}
      <Popup
        isOpen={showWhitespaceConfirm}
        message="Cancel FMEA Record Creation"
        onConfirm={() => {
          // 생성 취소 - 폼 초기화
          setFormData({
            stepNumber: '',
            selectedParentId: null,
            selectedParentPath: '루트',
            potentialFailureModes: '',
            potentialCausesOfFailure: '',
            potentialEffectsOfFailure: '',
            avgO: 1,
            avgS: 1,
            avgD: 1,
            notes: ''
          });
          setShowAddForm(false);
          setShowWhitespaceConfirm(false);
        }}
        onCancel={() => {
          // 편집 계속 - 팝업만 닫기
          setShowWhitespaceConfirm(false);
        }}
        confirmText="Confirm"
        cancelText="Continue Editing"
      />

      {/* 삭제 확인 팝업 */}
      {showDeleteConfirm && itemToDelete && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            // 백드롭 클릭 시 팝업 닫기 안함 (실수 방지)
            e.stopPropagation();
          }}
        >
          <div className="bg-slate-800 rounded-xl shadow-2xl p-6 w-96 max-w-lg mx-4 border border-slate-700">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-900 rounded-lg">
                  <FiTrash2 className="w-6 h-6 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-slate-100">
                  Delete FMEA Record
                </h3>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-slate-300">
                Are you sure you want to delete the FMEA Record <span className="font-semibold text-slate-100">"{itemToDelete.name}"</span>?
              </p>
              <p className="text-sm text-slate-400 mt-2">
                This action cannot be undone.
              </p>
            </div>
            
            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setItemToDelete(null);
                }}
                className="bg-slate-700 hover:bg-slate-600 text-slate-200"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete Record
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FMEATableView; 