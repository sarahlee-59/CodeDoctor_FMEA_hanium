import React, { useMemo, useState } from 'react';
import { FiAlertTriangle, FiBarChart2, FiCheckCircle, FiEdit2, FiEye, FiFilter, FiInfo, FiPlus, FiTrash2, FiUpload, FiXCircle } from 'react-icons/fi';
import type { FlatItem } from '../../../entities/flatItem';
import {
  addFMEAItem,
  deleteFMEAItem,
  getFMEATableItems,
  updateFMEAItem,
  recalculateAllRanks,
  getMajorProcessName,
  getStepName
} from '../../../entities/fmeaData';
import type { FMEATableItem, FMEAItem } from '../../../entities/fmeaData';
import Button from '../../../shared/ui/Button';
import Dropdown from '../../../shared/ui/Dropdown';
import Popup from '../../../shared/ui/Popup';
import FMEAInfoModal from './FMEAInfoModal';
import type { TreeNodeData } from '../_types/types';

interface FMEATableViewProps {
  riskGroupId?: number;
  flatItems?: FlatItem[];
}

const FMEATableView: React.FC<FMEATableViewProps> = ({ riskGroupId, flatItems = [] }) => {
  
  // FMEA 테이블 데이터 가져오기
  const fmeaTableItems = useMemo(() => {
    if (!riskGroupId || !flatItems.length) return [];
    return getFMEATableItems(riskGroupId, flatItems);
  }, [riskGroupId, flatItems]);

  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit' | 'view';
    data?: FMEATableItem;
  }>({
    isOpen: false,
    mode: 'add'
  });
  
  const [sortOrder, setSortOrder] = useState<'major-process' | 'created-newest' | 'created-oldest'>('major-process');

  // 정렬 옵션 정의
  const sortOptions = [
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
    if (!flatItems.length) return [];
    
    // FlatItem을 TreeNodeData로 변환하는 함수
    const convertFlatItemsToTreeData = (flatItems: FlatItem[]): TreeNodeData[] => {
      const itemMap = new Map<string, TreeNodeData>();
      
      // 모든 아이템을 Map에 추가
      flatItems.forEach(item => {
        itemMap.set(item.id, {
          ...item,
          children: [],
          isOpen: true,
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
    if (!nodeId || !flatItems.length) return '루트';
    
    const buildPath = (itemId: string): string[] => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return [];
      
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
    setModalConfig({
      isOpen: true,
      mode: 'add'
    });
  };

  // 새 FMEA 항목 추가
  const handleAdd = (fmeaData: Partial<FMEAItem>, uiState: { selectedParentId: string | null }) => {
    if (!riskGroupId) return;

    // 공백만 입력된 경우 확인 팝업 표시
    const trimmedName = fmeaData.potentialFailureModes?.trim() || '';
    const isOnlyWhitespace = fmeaData.potentialFailureModes !== '' && trimmedName === '';
    
    if (isOnlyWhitespace) {
      setShowWhitespaceConfirm(true);
      return;
    }
    
    // FMEA 항목 추가 (flatItemId 설정)
    const newFMEAData = {
      ...fmeaData,
      flatItemId: uiState.selectedParentId || '',
      riskGroupId: riskGroupId
    };
    
    addFMEAItem(riskGroupId, newFMEAData, flatItems);
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks(riskGroupId);
    
    setModalConfig({
      isOpen: false,
      mode: 'add'
    });
  };

  // FMEA 항목 수정
  const handleEdit = (id: string) => {
    const item = fmeaTableItems.find(item => item.id === id);
    if (!item) return;
    
    setModalConfig({
      isOpen: true,
      mode: 'edit',
      data: item
    });
  };

  // FMEA 항목 업데이트
  const handleUpdate = (fmeaData: Partial<FMEAItem>, uiState: { selectedParentId: string | null }) => {
    if (!riskGroupId) return;

    const editingItem = modalConfig.data;
    if (!editingItem) return;

    // FMEA 항목 업데이트
    updateFMEAItem(editingItem.id, {
      ...fmeaData,
      flatItemId: uiState.selectedParentId || editingItem.flatItemId
    });
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks(riskGroupId);
    
    setModalConfig({
      isOpen: false,
      mode: 'add'
    });
  };

  // FMEA 항목 정보 보기
  const handleViewInfo = (id: string) => {
    const item = fmeaTableItems.find(item => item.id === id);
    if (!item) return;
    
    console.log('? FMEA Item Info:', {
      fmeaItem: item,
      flatItems: flatItems,
      riskGroupId: riskGroupId
    });
  };

  // FMEA 항목 삭제
  const handleDelete = (id: string) => {
    if (!riskGroupId) return;
    
    const item = fmeaTableItems.find(item => item.id === id);
    if (!item) return;
    
    setItemToDelete({
      id: item.id,
      name: item.potentialFailureModes || 'Unknown Failure Mode'
    });
    setShowDeleteConfirm(true);
  };

  // 삭제 확인
  const confirmDelete = () => {
    if (!itemToDelete || !riskGroupId) return;
    
    // FMEA 항목 삭제
    deleteFMEAItem(itemToDelete.id);
    
    // 모든 항목의 rank 재계산
    recalculateAllRanks(riskGroupId);
    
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

  // FMEA 항목 상세 모달 표시
  const handleShowItemDetailModal = (item: FMEATableItem) => {
    setModalConfig({
      isOpen: true,
      mode: 'view',
      data: item
    });
  };

  // 정렬된 FMEA 항목 목록
  const sortedFMEAItems = useMemo(() => {
    return [...fmeaTableItems].sort((a, b) => {
      if (sortOrder === 'created-newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortOrder === 'created-oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      // major-process 정렬
      const aMajorProcess = getMajorProcessName(a.flatItemId, flatItems);
      const bMajorProcess = getMajorProcessName(b.flatItemId, flatItems);
      if (aMajorProcess !== bMajorProcess) {
        return aMajorProcess.localeCompare(bMajorProcess);
      }
      // 같은 Major Process 내에서는 생성 순서로 정렬
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [fmeaTableItems, sortOrder, flatItems]);

  // 데이터가 있는지 확인
  const hasData = sortedFMEAItems.length > 0;

  // 디버깅 정보
  console.log('? FMEATableView - Render Info:', {
    fmeaTableItems: fmeaTableItems?.length || 0,
    sortedFMEAItems: sortedFMEAItems?.length || 0,
    flatItems: flatItems?.length || 0,
    hasData,
    riskGroupId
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
          riskGroupId={riskGroupId}
          flatItems={flatItems}
          onSubmit={handleAdd}
          onUpdate={handleUpdate}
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

                      <th className="px-6 py-4 text-center text-xs font-semibold text-slate-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-slate-800 divide-y divide-slate-700">
                    {sortedFMEAItems.map((item, index) => (
                      <tr 
                        key={item.id} 
                        className={`hover:bg-slate-700 transition-colors cursor-pointer ${index % 2 === 0 ? 'bg-slate-800' : 'bg-slate-750'}`}
                        onClick={() => handleShowItemDetailModal(item)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-100 border-r border-slate-600">
                          {index + 1}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          {getMajorProcessName(item.flatItemId, flatItems)}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          {getStepName(item.flatItemId, flatItems)}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="font-medium">
                                {item.potentialFailureModes?.length > 100 
                                  ? `${item.potentialFailureModes.substring(0, 100)}...` 
                                  : item.potentialFailureModes || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="break-words">
                                {item.potentialCausesOfFailure?.length > 100 
                                  ? `${item.potentialCausesOfFailure.substring(0, 100)}...` 
                                  : item.potentialCausesOfFailure || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs">
                            <div className="max-h-[115px] overflow-hidden">
                              <span className="break-words">
                                {item.potentialEffectsOfFailure?.length > 100 
                                  ? `${item.potentialEffectsOfFailure.substring(0, 100)}...` 
                                  : item.potentialEffectsOfFailure || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-blue-300 border-r border-slate-600">
                          {item.avgO || '-'}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-red-300 border-r border-slate-600">
                          {item.avgS || '-'}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-yellow-300 border-r border-slate-600">
                          {item.avgD || '-'}
                        </td>
                        <td className="px-6 py-4 text-center text-sm font-semibold text-purple-300 border-r border-slate-600">
                          {item.avgRPN || '-'}
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-center space-x-2">
                            <button
                              onClick={() => handleViewInfo(item.id)}
                              className="p-2 text-green-400 hover:text-green-300 hover:bg-slate-700 rounded-lg transition-colors"
                              title="View DB Info"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(item.id)}
                              className="p-2 text-blue-400 hover:text-blue-300 hover:bg-slate-700 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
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
                          {riskGroupId ? 'No failure modes have been added yet.' : 'Please select a Risk Group to view FMEA data.'}
          </p>
          {riskGroupId && (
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