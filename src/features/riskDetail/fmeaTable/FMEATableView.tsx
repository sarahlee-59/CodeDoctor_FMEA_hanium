import React, { useMemo, useState } from 'react';
import { FiAlertTriangle, FiBarChart2, FiCheckCircle, FiEdit2, FiEye, FiFilter, FiInfo, FiPlus, FiTrash2, FiUpload, FiXCircle } from 'react-icons/fi';
import {
  addFlatItem,
  deleteFlatItem,
  getFlatItemsForRiskGroup,
  updateFlatItem
} from '../../../entities/flatItem';
import type { FlatItem, FMEAItem } from '../../../entities/flatItem';
import Button from '../../../shared/ui/Button';
import Dropdown from '../../../shared/ui/Dropdown';
import Popup from '../../../shared/ui/Popup';
import FMEAInfoModal from './FMEAInfoModal';
import type { TreeNodeData } from '../_types/types';

interface FormData {
  stepNumber: string;
  selectedParentId: string | null;
  selectedParentPath: string;
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  notes: string;
}

interface FMEATableViewProps {
  failureModes: FMEAItem[];
  onUpdate: (updatedModes: FMEAItem[]) => void;
  riskId?: number;
  flatItems?: FlatItem[];
}

// 내부적으로 사용할 ID가 추가된 FMEAItem 타입
interface FMEAItemWithId extends FMEAItem {
  _id: string;
}

const FMEATableView: React.FC<FMEATableViewProps> = ({ failureModes, onUpdate, riskId, flatItems }) => {
  
  // 고유 ID를 생성하는 함수 (기존 방식 - 내부 UI용)
  const generateUniqueId = () => `fm-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  
  // FlatItem에서 Failure Mode들만 필터링하여 FMEAItem으로 변환
  const convertFlatItemsToFMEAItems = (): FMEAItem[] => {
    if (!riskId) return [];
    
    const flatItems = getFlatItemsForRiskGroup(riskId);
    console.log('? FMEATableView - FlatItems for riskId:', riskId, flatItems);
    
    // FlatItem에서 폴더가 아닌 모든 항목들을 가져오기 (fmeaData가 없어도 포함)
    const failureModeItems = flatItems.filter(item => !item.isFolder);
    console.log('? FMEATableView - Failure mode items:', failureModeItems);
    
    // 만약 FlatItem에 데이터가 없다면, flatItems 데이터를 사용하여 기본 FMEA 항목 생성
    if (failureModeItems.length === 0 && flatItems && flatItems.length > 0) {
      console.log('? FMEATableView - No FlatItem data, using flatItems data:', flatItems);
      return flatItems.filter(item => !item.isFolder).map((item, index) => ({
        itemId: item.id,
        stepNumber: item.stepOrder?.toString() || '0',
        majorProcesses: findMajorProcessName(item, flatItems),
        step: findStepName(item, flatItems),
        substep: '',
        potentialFailureModes: item.fmeaData?.potentialFailureModes || '',
        potentialCausesOfFailure: item.fmeaData?.potentialCausesOfFailure || '',
        potentialEffectsOfFailure: item.fmeaData?.potentialEffectsOfFailure || '',
        avgO: item.fmeaData?.avgO || 1,
        avgS: item.fmeaData?.avgS || 1,
        avgD: item.fmeaData?.avgD || 1,
        avgRPN: item.fmeaData?.avgRPN || 1,
        rankNumber: item.fmeaData?.rankNumber || 0,
        notes: item.fmeaData?.notes || '',
        stepOrder: item.stepOrder || (index + 1)
      }));
    }
    
    return failureModeItems.map(item => ({
      itemId: item.id,
      stepNumber: item.stepOrder?.toString() || '0',
      majorProcesses: findMajorProcessName(item, flatItems),
      step: findStepName(item, flatItems),
      substep: '',
      potentialFailureModes: item.fmeaData?.potentialFailureModes || '',
      potentialCausesOfFailure: item.fmeaData?.potentialCausesOfFailure || '',
      potentialEffectsOfFailure: item.fmeaData?.potentialEffectsOfFailure || '',
      avgO: item.fmeaData?.avgO || 1,
      avgS: item.fmeaData?.avgS || 1,
      avgD: item.fmeaData?.avgD || 1,
      avgRPN: item.fmeaData?.avgRPN || 1,
      rankNumber: item.fmeaData?.rankNumber || 0,
      notes: item.fmeaData?.notes || '',
      stepOrder: item.stepOrder || 0 // Ensure stepOrder is passed to FMEAItem
    }));
  };

  // Major Process 이름 찾기 (level 0)
  const findMajorProcessName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 0) return item.name;
    
    let current = item;
    while (current.parentId && current.level > 0) {
      const parent = allItems.find(p => p.id === current.parentId);
      if (!parent) break;
      current = parent;
    }
    return current.name;
  };

  // Step 이름 찾기 (level 1)
  const findStepName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 1) return item.name;
    
    let current = item;
    while (current.parentId && current.level > 1) {
      const parent = allItems.find(p => p.id === current.parentId);
      if (!parent) break;
      current = parent;
    }
    return current.name;
  };

  // 모든 Failure Mode에 고유 ID 부여
  const allFailureModes = useMemo(() => {
    const result = convertFlatItemsToFMEAItems().map(item => ({
      ...item,
      _id: (item as FMEAItemWithId)._id || item.itemId || generateUniqueId()
    })) as FMEAItemWithId[];
    
    console.log('? FMEATableView - failureModesWithIds:', result.length, result);
    return result;
  }, [failureModes]);

  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit' | 'view';
    data?: FMEAItemWithId;
  }>({
    isOpen: false,
    mode: 'add'
  });
  
  const [sortOrder, setSortOrder] = useState<'step-number' | 'rank-number' | 'major-process' | 'created-newest' | 'created-oldest'>('step-number');

  // 정렬 옵션 정의
  const sortOptions = [
    { value: 'step-number', label: 'Step Number' },
    { value: 'rank-number', label: 'Rank Number' },
    { value: 'major-process', label: 'Major Process Groups' },
    { value: 'created-newest', label: '최근 생성순' },
    { value: 'created-oldest', label: '오래된 생성순' }
  ];

  const [showTreeSelector, setShowTreeSelector] = useState(false);
  const [showWhitespaceConfirm, setShowWhitespaceConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);

  // 트리 구조를 TreeNodeData로 변환
  const getTreeStructure = (): TreeNodeData[] => {
    if (!riskId) return [];
    
    const flatItems = getFlatItemsForRiskGroup(riskId);
    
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
    
    const flatItems = getFlatItemsForRiskGroup(riskId);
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
    // 다음 stepOrder 계산
    let nextStepOrder = 1;
    if (riskId) {
      const flatItems = getFlatItemsForRiskGroup(riskId);
      const failureModeItems = flatItems.filter(item => !item.isFolder && item.fmeaData);
      
      if (failureModeItems.length > 0) {
        // 기존 Failure Mode들의 stepOrder 중 최대값 + 1
        const maxStepOrder = Math.max(...failureModeItems.map(item => item.stepOrder || 0));
        nextStepOrder = maxStepOrder + 1;
      }
    }
    
    setModalConfig({
      isOpen: true,
      mode: 'add'
    });
  };

  // RPN 계산 함수
  const calculateRPN = (o: number, s: number, d: number) => {
    return o * s * d;
  };

  // 모든 항목의 rank 재계산
  const recalculateAllRanks = () => {
    if (!riskId) return;
    
    const flatItems = getFlatItemsForRiskGroup(riskId);
    const failureModeItems = flatItems.filter(item => !item.isFolder && item.fmeaData);
    
    // RPN 순으로 정렬
    const sortedByRPN = failureModeItems.sort((a, b) => {
      const rpnA = (a.fmeaData?.avgO || 1) * (a.fmeaData?.avgS || 1) * (a.fmeaData?.avgD || 1);
      const rpnB = (b.fmeaData?.avgO || 1) * (b.fmeaData?.avgS || 1) * (b.fmeaData?.avgD || 1);
      return rpnB - rpnA; // 높은 RPN이 먼저
    });
    
    // Rank 번호 부여
    sortedByRPN.forEach((item, index) => {
      updateFlatItem(item.id, {
        fmeaData: {
          ...item.fmeaData,
          rankNumber: index + 1
        }
      });
    });
  };

  const handleAdd = (formData: FormData) => {
    if (!riskId) return;

    // ? 공백만 입력된 경우 확인 팝업 표시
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
      const flatItems = getFlatItemsForRiskGroup(riskId);
      const parent = flatItems.find(item => item.id === formData.selectedParentId);
      if (parent) {
        level = parent.level + 1; // 부모 level + 1
      }
    }
    
    // FlatItem 추가
    const newFlatItem = addFlatItem(
      riskId,
      formData.potentialFailureModes || 'New Failure Mode',
      formData.selectedParentId || '',
      false // isFolder - Failure Mode는 폴더가 아님
    );
    
    // stepOrder 설정
    const nextStepOrder = parseInt(formData.stepNumber, 10) || 1;
    updateFlatItem(newFlatItem.id, {
      stepOrder: nextStepOrder
    });
    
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
    
    setModalConfig({
      isOpen: false,
      mode: 'add'
    });
  };

  const handleEdit = (id: string) => {
    const mode = allFailureModes.find(item => item._id === id);
    if (!mode || !riskId) return;
    
    setModalConfig({
      isOpen: true,
      mode: 'edit',
      data: mode
    });
  };

  const handleUpdate = (formData: FormData) => {
    if (!riskId) return;

    const editingMode = modalConfig.data;
    if (!editingMode || !editingMode.itemId) return;

    const newRPN = calculateRPN(formData.avgO, formData.avgS, formData.avgD);
    
    // 선택된 부모의 level을 확인하여 level 결정
    let level = 0;
    
    if (formData.selectedParentId) {
      const flatItems = getFlatItemsForRiskGroup(riskId);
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
    
    setModalConfig({
      isOpen: false,
      mode: 'add'
    });
  };

  const handleViewInfo = (id: string) => {
    const mode = allFailureModes.find(item => item._id === id);
    if (!mode || !riskId) return;
    
    // 해당 Failure Mode의 전체 DB 정보 찾기
    const flatItems = getFlatItemsForRiskGroup(riskId);
    const failureModeItem = flatItems.find(item => item.id === mode.itemId);
    
    console.log('? FMEA Failure Mode DB Info:', {
      fmeaItem: mode,
      flatItem: failureModeItem,
      stepOrder: mode.stepOrder, // Changed from indexOrder
      fullFlatItems: flatItems,
      riskId: riskId
    });
    
    // 추가로 steps 데이터도 확인
    if (steps) {
      console.log('? Steps Data:', steps);
    }
  };

  const handleDelete = (id: string) => {
    if (!riskId) return;
    
    const mode = allFailureModes.find(item => item._id === id);
    if (!mode) return;
    
    setItemToDelete({
      id: mode._id,
      name: mode.potentialFailureModes || 'Unknown Failure Mode'
    });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (!itemToDelete || !riskId) return;
    
    const mode = allFailureModes.find(item => item._id === itemToDelete.id);
    if (!mode || !mode.itemId) return;
    
    // FlatItem 삭제
    deleteFlatItem(mode.itemId);
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks();
    
    // 상위 컴포넌트에 업데이트된 데이터 전달
    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);
    
    setShowDeleteConfirm(false);
    setItemToDelete(null);
  };

  const handleCancel = () => {
    setModalConfig({
      isOpen: false,
      mode: 'add'
    });
    setShowTreeSelector(false);
  };

  const handleShowItemDetailModal = (item: FMEAItemWithId) => {
    setModalConfig({
      isOpen: true,
      mode: 'view',
      data: item
    });
  };

  // 정렬된 Failure Mode 목록
  const sortedFailureModes = useMemo(() => {
    return [...allFailureModes].sort((a, b) => {
      if (sortOrder === 'step-number') {
        const aNum = a.stepOrder || 0;
        const bNum = b.stepOrder || 0;
        return aNum - bNum;
      }
      if (sortOrder === 'rank-number') {
        return (a.rankNumber || 0) - (b.rankNumber || 0);
      }
      if (sortOrder === 'created-newest') {
        return 0; // 기본 정렬 (변경 없음)
      }
      if (sortOrder === 'created-oldest') {
        return 0; // 기본 정렬 (변경 없음)
      }
      // major-process 정렬
      const aName = a.majorProcesses || '';
      const bName = b.majorProcesses || '';
      if (aName !== bName) {
        return aName.localeCompare(bName);
      }
      // 같은 Major Process 내에서는 Step Number로 정렬
      const aNum = a.stepOrder || 0;
      const bNum = b.stepOrder || 0;
      return aNum - bNum;
    });
  }, [allFailureModes, sortOrder]);

  // 데이터가 있는지 확인
  const hasData = sortedFailureModes.length > 0;
  const currentFailureModes = sortedFailureModes;

  // 디버깅 정보
  console.log('? FMEATableView - Render Info:', {
    failureModes: failureModes?.length || 0,
    allFailureModes: allFailureModes?.length || 0,
    sortedFailureModes: sortedFailureModes?.length || 0,
    steps: steps?.length || 0,
    hasData,
    riskId
  });

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-800">
      {/* 헤더 및 컨트롤 - 항상 표시 */}
      <div className="bg-slate-800 border-b border-slate-600 shadow-lg">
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
            
            <Button
              variant="primary"
              onClick={handleShowAddForm}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <FiPlus className="w-5 h-5" />
              <span>Add New FMEA Record</span>
            </Button>
          </div>
        </div>
      </div>

      {/* FMEA 모달 */}
      <FMEAInfoModal
        mode={modalConfig.mode}
        isOpen={modalConfig.isOpen}
        onClose={handleCancel}
        data={modalConfig.data}
        riskId={riskId}
        steps={steps}
        onSubmit={handleAdd}
        onUpdate={handleUpdate}
        getFlatItemsForRiskGroup={getFlatItemsForRiskGroup}
        getTreeStructure={getTreeStructure}
        getNodePath={getNodePath}
      />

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
                        className={`hover:bg-slate-700 transition-colors cursor-pointer ${index % 2 === 0 ? 'bg-slate-800' : 'bg-slate-750'}`}
                        onClick={() => handleShowItemDetailModal(item)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-100 border-r border-slate-600">
                          {item.stepOrder || '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          {item.majorProcesses}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          {item.step}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="font-medium">
                                {item.potentialFailureModes.length > 100 
                                  ? `${item.potentialFailureModes.substring(0, 100)}...` 
                                  : item.potentialFailureModes}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="break-words">
                                {item.potentialCausesOfFailure.length > 100 
                                  ? `${item.potentialCausesOfFailure.substring(0, 100)}...` 
                                  : item.potentialCausesOfFailure}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="break-words">
                                {item.potentialEffectsOfFailure.length > 100 
                                  ? `${item.potentialEffectsOfFailure.substring(0, 100)}...` 
                                  : item.potentialEffectsOfFailure}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-blue-300 border-r border-slate-600">
                          {item.avgO}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-red-300 border-r border-slate-600">
                          {item.avgS}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-yellow-300 border-r border-slate-600">
                          {item.avgD}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-purple-300 border-r border-slate-600">
                          {item.avgRPN}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-green-300 border-r border-slate-600">
                          {item.rankNumber}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-center space-x-2">
                            <button
                              onClick={() => handleViewInfo(item._id)}
                              className="p-2 text-green-400 hover:text-green-300 hover:bg-slate-700 rounded-lg transition-colors"
                              title="View DB Info"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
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
          <div className="text-center">
            <div className="p-4 bg-slate-700 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <FiAlertTriangle className="w-8 h-8 text-yellow-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-200 mb-2">No FMEA Data Available</h3>
            <p className="text-slate-400 mb-4">
              {riskId ? 'No failure modes have been added yet.' : 'Please select a Risk Group to view FMEA data.'}
            </p>
            {riskId && (
              <Button
                variant="primary"
                onClick={handleShowAddForm}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white mx-auto"
              >
                <FiPlus className="w-5 h-5" />
                <span>Add First FMEA Record</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* 삭제 확인 팝업 */}
      <Popup
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete FMEA Record"
        message={`Are you sure you want to delete "${itemToDelete?.name}"? This action cannot be undone.`}
        onConfirm={confirmDelete}
        confirmText="Delete"
        confirmVariant="danger"
      />

      {/* 공백 확인 팝업 */}
      <Popup
        isOpen={showWhitespaceConfirm}
        onClose={() => setShowWhitespaceConfirm(false)}
        title="Invalid Input"
        message="Potential Failure Modes cannot contain only whitespace characters. Please enter valid content."
        onConfirm={() => setShowWhitespaceConfirm(false)}
        confirmText="OK"
        confirmVariant="primary"
      />
    </div>
  );
};

export default FMEATableView; 