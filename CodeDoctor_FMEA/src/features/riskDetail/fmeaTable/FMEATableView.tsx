import React, { useMemo, useState } from 'react';
import {
  FiAlertTriangle,
  FiBarChart2,
  FiCheckCircle,
  FiEdit2,
  FiFilter,
  FiPlus,
  FiTrash2,
  FiUpload,
  FiXCircle
} from 'react-icons/fi';
import {
  addFlatItem,
  deleteFlatItem,
  getFlatItemsForRisk,
  updateFlatItem
} from '../../../entities/risk/api';
import type { FlatItem, FMEAItem, StepGroup } from '../../../entities/risk/model';
import Button from '../../../shared/ui/Button';
import Dropdown from '../../../shared/ui/Dropdown';
import MotionModal from '../../../shared/ui/MotionModal';
import {
  extractIndexNo,
  getNextIndexNo,
  initializeMaxIndexNo
} from '../../../shared/utils/idGenerator';
import type { TreeNodeData } from '../_types/types';

interface FMEATableViewProps {
  failureModes: FMEAItem[];
  onUpdate: (updatedModes: FMEAItem[]) => void;
  riskId?: number;
  steps?: StepGroup[];
}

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

interface FMEAItemWithId extends FMEAItem {
  _id: string;
}

const FMEATableView: React.FC<FMEATableViewProps> = ({ failureModes, onUpdate, riskId, steps }) => {
  // 고유 ID 생성 (UI용)
  const generateUniqueId = () => `fm-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  // FlatItem -> FMEAItem 변환
  const convertFlatItemsToFMEAItems = (): FMEAItem[] => {
    if (!riskId) return [];

    const flatItems = getFlatItemsForRisk(riskId);
    const failureModeItems = flatItems.filter(item => !item.isFolder);

    if (failureModeItems.length === 0 && steps && steps.length > 0) {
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

  const findMajorProcessName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 0) return item.name;
    let currentItem: FlatItem | undefined = item;
    while (currentItem?.parentId) {
      const parent = allItems.find(i => i.id === currentItem!.parentId);
      if (!parent) break;
      if (parent.level === 0) return parent.name;
      currentItem = parent;
    }
    return '';
  };

  const findStepName = (item: FlatItem, allItems: FlatItem[]): string => {
    if (item.level === 1) return item.name;
    if (item.parentId) {
      const parent = allItems.find(i => i.id === item.parentId);
      if (parent && parent.level === 1) return parent.name;
    }
    return '';
  };

  const currentFailureModes = convertFlatItemsToFMEAItems();

  const allFailureModes = useMemo(() => {
    const internalModes = currentFailureModes;
    const propModes = failureModes || [];
    return internalModes.length > 0 ? internalModes : propModes;
  }, [currentFailureModes, failureModes]);

  const failureModesWithIds = useMemo(() => {
    return allFailureModes.map(item => ({
      ...item,
      _id: (item as FMEAItemWithId)._id || item.itemId || generateUniqueId()
    })) as FMEAItemWithId[];
  }, [allFailureModes]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [sortOrder, setSortOrder] = useState<
    'step-number' | 'rank-number' | 'major-process' | 'created-newest' | 'created-oldest'
  >('step-number');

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

  const getTreeStructure = (): TreeNodeData[] => {
    if (!riskId) return [];
    const flatItems = getFlatItemsForRisk(riskId);

    const convertFlatItemsToTreeData = (items: FlatItem[]): TreeNodeData[] => {
      const itemMap = new Map<string, TreeNodeData>();
      items.forEach(item => {
        itemMap.set(item.id, {
          ...item,
          children: [],
          isOpen: true,
          isSelected: false,
          isEditing: false
        });
      });

      const rootItems: TreeNodeData[] = [];
      items.forEach(item => {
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

      const sortByOrder = (nodes: TreeNodeData[]) => {
        nodes.sort((a, b) => a.order - b.order);
        nodes.forEach(n => {
          if (n.children && n.children.length > 0) sortByOrder(n.children);
        });
      };

      sortByOrder(rootItems);
      return rootItems;
    };

    return convertFlatItemsToTreeData(flatItems);
  };

  const getNodePath = (nodeId: string | null): string => {
    if (!nodeId || !riskId) return '루트';
    const flatItems = getFlatItemsForRisk(riskId);

    const buildPath = (itemId: string): string[] => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return [];
      const fullName = item.name;
      if (item.parentId) return [...buildPath(item.parentId), fullName];
      return [fullName];
    };

    const pathArray = buildPath(nodeId);
    return pathArray.length > 0 ? pathArray.join(' > ') : '루트';
  };

  const handleShowAddForm = () => {
    if (riskId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const failureModeItems = flatItems.filter(item => !item.isFolder && item.fmeaData);
      if (failureModeItems.length > 0) {
        const failureModeIds = failureModeItems.map(item => item.id);
        initializeMaxIndexNo(failureModeIds, riskId);
      }
    }

    const nextIndexNo = getNextIndexNo(riskId);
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
        const aNum = a.itemId ? extractIndexNo(a.itemId) || 0 : 0;
        const bNum = b.itemId ? extractIndexNo(b.itemId) || 0 : 0;
        return aNum - bNum;
      } else if (sortOrder === 'rank-number') {
        return Number(a.rankNumber) - Number(b.rankNumber);
      } else if (sortOrder === 'major-process') {
        const majorComparison = a.majorProcesses.localeCompare(b.majorProcesses);
        if (majorComparison !== 0) return majorComparison;
        const aNum = a.itemId ? extractIndexNo(a.itemId) || 0 : 0;
        const bNum = b.itemId ? extractIndexNo(b.itemId) || 0 : 0;
        return aNum - bNum;
      } else if (sortOrder === 'created-newest' || sortOrder === 'created-oldest') {
        if (!riskId) return 0;
        const flatItems = getFlatItemsForRisk(riskId);
        const aFlatItem = flatItems.find(item => item.id === a.itemId);
        const bFlatItem = flatItems.find(item => item.id === b.itemId);
        if (!aFlatItem || !bFlatItem) return 0;
        const aTime = new Date(aFlatItem.createdAt || '').getTime();
        const bTime = new Date(bFlatItem.createdAt || '').getTime();
        return sortOrder === 'created-newest' ? bTime - aTime : aTime - bTime;
      }
      return 0;
    });
  }, [failureModesWithIds, sortOrder, riskId]);

  const calculateRPN = (o: number, s: number, d: number) => o * s * d;

  const recalculateAllRanks = () => {
    if (!riskId) return;
    const allItems = getFlatItemsForRisk(riskId);
    const failureModeItems = allItems.filter(item => !item.isFolder && item.fmeaData);
    const sortedByRPN = [...failureModeItems].sort(
      (a, b) => (b.fmeaData?.avgRPN || 0) - (a.fmeaData?.avgRPN || 0)
    );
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

    const trimmedName = formData.potentialFailureModes.trim();
    const isOnlyWhitespace = formData.potentialFailureModes !== '' && trimmedName === '';
    if (isOnlyWhitespace) {
      setShowWhitespaceConfirm(true);
      return;
    }

    const newRPN = calculateRPN(formData.avgO, formData.avgS, formData.avgD);

    let level = 0;
    if (formData.selectedParentId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const parent = flatItems.find(item => item.id === formData.selectedParentId);
      if (parent) level = parent.level + 1;
    }

    const newFlatItem = addFlatItem(
      riskId,
      formData.selectedParentId,
      formData.potentialFailureModes || 'New Failure Mode',
      false,
      level
    );

    updateFlatItem(newFlatItem.id, {
      fmeaData: {
        potentialFailureModes: formData.potentialFailureModes,
        potentialCausesOfFailure: formData.potentialCausesOfFailure,
        potentialEffectsOfFailure: formData.potentialEffectsOfFailure,
        avgO: formData.avgO,
        avgS: formData.avgS,
        avgD: formData.avgD,
        avgRPN: newRPN,
        rankNumber: 0,
        notes: formData.notes
      }
    });

    recalculateAllRanks();

    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);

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

    let level = 0;
    if (formData.selectedParentId) {
      const flatItems = getFlatItemsForRisk(riskId);
      const parent = flatItems.find(item => item.id === formData.selectedParentId);
      if (parent) level = parent.level + 1;
    }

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
        rankNumber: 0,
        notes: formData.notes
      },
      updatedAt: new Date().toISOString()
    });

    recalculateAllRanks();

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
    setItemToDelete({
      id: modeToDelete.itemId,
      name: modeToDelete.potentialFailureModes || 'Untitled'
    });
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (!itemToDelete || !riskId) return;
    deleteFlatItem(itemToDelete.id);
    recalculateAllRanks();
    const updatedFailureModes = convertFlatItemsToFMEAItems();
    onUpdate(updatedFailureModes);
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

  const getExpandedNodesForPath = (nodeId: string | null, editingFailureModeId?: string | null): Set<string> => {
    const expandedNodes = new Set<string>();
    if (!nodeId || !riskId) return expandedNodes;

    const flatItems = getFlatItemsForRisk(riskId);
    const addParentsToExpanded = (itemId: string) => {
      const item = flatItems.find(i => i.id === itemId);
      if (!item) return;
      if (item.parentId) {
        expandedNodes.add(item.parentId);
        addParentsToExpanded(item.parentId);
      }
    };

    addParentsToExpanded(nodeId);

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

  const TreeSelectorNode: React.FC<{
    node: TreeNodeData;
    level: number;
    onSelect: (nodeId: string | null, path: string) => void;
    selectedId: string | null;
    expandedNodes: Set<string>;
    editingFailureModeId?: string | null;
  }> = ({ node, level, onSelect, selectedId, expandedNodes, editingFailureModeId }) => {
    const [isExpanded, setIsExpanded] = useState(expandedNodes.has(node.id));
    const isSelected = selectedId === node.id;

    const isEditingFailureMode =
      !node.isFolder &&
      editingFailureModeId &&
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
            if (node.isFolder) {
              const path = getNodePath(node.id);
              onSelect(node.id, path);
            }
          }}
        >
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
                  <path d="M7 10l5 5 5-5z" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="transition-transform">
                  <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
                </svg>
              )}
            </button>
          )}
          {!node.isFolder && <div className="w-7 flex-shrink-0" />}

          <div className="mr-3">
            {node.isFolder ? (
              <div className="p-1.5 bg-yellow-900 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="#FDC400">
                  <path d="M1.75 2A.75.75 0 0 0 1 2.75v10.5c0 .414.336.75.75.75h12.5a.75.75 0 0 0 .75-.75v-8.5A.75.75 0 0 0 14.25 4H7.414l-1.167-1.167A.75.75 0 0 0 5.75 2.5H1.75z" />
                </svg>
              </div>
            ) : (
              <div className="flex items-center">
                <div className="p-1.5 bg-slate-700 rounded-lg">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    className={`${isEditingFailureMode ? 'text-yellow-400' : 'text-slate-400'}`}
                  >
                    <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V6.621a1.5 1.5 0 0 0-.44-1.06L9.94 1.94A1.5 1.5 0 0 0 8.878 1.5H3.5zM4 4a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2A.5.5 0 0 1 4 4zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 6zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 8z" />
                  </svg>
                </div>
                {isEditingFailureMode && (
                  <span className="ml-2 px-2 py-1 text-xs bg-yellow-900 text-yellow-200 rounded-full font-medium">편집중</span>
                )}
              </div>
            )}
          </div>

          <div
            className={`text-sm ${node.isFolder ? 'font-semibold text-slate-100' : 'font-normal text-slate-300'} ${
              isEditingFailureMode ? 'font-semibold text-yellow-300' : ''
            }`}
          >
            {(() => {
              const hyphenIndex = node.name.indexOf(' - ');
              if (hyphenIndex > 0) {
                const indexPart = node.name.substring(0, hyphenIndex).trim();
                const titlePart = node.name.substring(hyphenIndex + 3).trim();
                return (
                  <>
                    <span className="font-bold text-slate-100">{indexPart}</span>
                    <span className="text-slate-400 mx-1">-</span>
                    <span>{titlePart}</span>
                  </>
                );
              }
              return node.name;
            })()}
            {!node.isFolder && (
              <span className="ml-2 text-xs text-slate-400 bg-slate-700 px-2 py-0.5 rounded-full">Failure Mode</span>
            )}
          </div>
        </div>

        {isExpanded && node.children && (
          <div className="ml-4 border-l border-slate-600">
            {node.children.map(child => (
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

    let originalParentId: string | null = null;
    let originalParentPath = '';

    if (isEdit && editingId) {
      const editingMode = failureModesWithIds.find(item => item._id === editingId);
      if (editingMode && riskId) {
        const flatItems = getFlatItemsForRisk(riskId);
        const failureModeItem = flatItems.find(item => item.id === editingMode.itemId);
        originalParentId = failureModeItem?.parentId || null;
        originalParentPath = getNodePath(originalParentId);
      }
    }

    const isLocationChanged = isEdit && formData.selectedParentId !== originalParentId;

    return (
      <MotionModal open={true} onClose={handleCancel} maxWidth="4xl" mobileSheet closeOnBackdrop={false}>
        {/* 헤더 */}
        <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <FiBarChart2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xl font-semibold">{isEdit ? 'Edit FMEA Record' : 'Add New FMEA Record'}</h4>
                <p className="text-blue-100 text-sm mt-1">
                  {isEdit ? 'Update failure mode analysis data' : 'Create a new failure mode analysis entry'}
                </p>
              </div>
            </div>
            <button
              onClick={handleCancel}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors active:scale-95"
              title="닫기"
            >
              <FiXCircle className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* 바디 */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-2">Step Number (Auto Generated)</label>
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
                <label className="block text-sm font-semibold text-slate-200 mb-2">위치 선택 (Location Selection) *</label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowTreeSelector(!showTreeSelector)}
                    className="flex-1 px-4 py-3 text-left border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-700 hover:bg-slate-600 transition-colors text-slate-200"
                  >
                    <span className="text-sm text-slate-200">{formData.selectedParentPath || '위치를 선택하세요'}</span>
                  </button>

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
                    {formData.selectedParentPath} {'>'} [{isEdit ? 'FMEA Record 이동' : '새 FMEA Record'}]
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

              <div className="p-3">
                {getTreeStructure().map(node => (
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
              <label className="block text-sm font-semibold text-slate-200 mb-2">Potential Failure Modes *</label>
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
              <label className="block text-sm font-semibold text-slate-200 mb-2">Potential Causes of Failure</label>
              <textarea
                value={formData.potentialCausesOfFailure}
                onChange={(e) => setFormData({ ...formData, potentialCausesOfFailure: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                placeholder="List the potential causes of this failure..."
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-200 mb-2">Potential Effects of Failure</label>
              <textarea
                value={formData.potentialEffectsOfFailure}
                onChange={(e) => setFormData({ ...formData, potentialEffectsOfFailure: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
                placeholder="Describe the potential effects of this failure..."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-gradient-to-br from-blue-900 to-blue-800 p-4 rounded-lg border border-blue-700">
              <label className="block text-sm font-semibold text-blue-200 mb-2">Occurrence (O)</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.01}
                value={formData.avgO}
                onChange={(e) => setFormData({ ...formData, avgO: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-blue-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-700 text-slate-200"
              />
            </div>

            <div className="bg-gradient-to-br from-red-900 to-red-800 p-4 rounded-lg border border-red-700">
              <label className="block text-sm font-semibold text-red-200 mb-2">Severity (S)</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.01}
                value={formData.avgS}
                onChange={(e) => setFormData({ ...formData, avgS: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-red-600 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 bg-slate-700 text-slate-200"
              />
            </div>

            <div className="bg-gradient-to-br from-yellow-900 to-yellow-800 p-4 rounded-lg border border-yellow-700">
              <label className="block text-sm font-semibold text-yellow-200 mb-2">Detectability (D)</label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.01}
                value={formData.avgD}
                onChange={(e) => setFormData({ ...formData, avgD: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-yellow-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 bg-slate-700 text-slate-200"
              />
            </div>

            <div className="bg-gradient-to-br from-purple-900 to-purple-800 p-4 rounded-lg border border-purple-700">
              <label className="block text-sm font-semibold text-purple-200 mb-2">RPN (Auto Calculated)</label>
              <input
                type="number"
                value={calculateRPN(formData.avgO, formData.avgS, formData.avgD)}
                readOnly
                className="w-full px-3 py-2 border border-purple-600 rounded-md bg-purple-900 font-semibold text-purple-200"
              />
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-semibold text-slate-200 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none bg-slate-700 text-slate-200 placeholder-slate-400"
              placeholder="Additional notes or comments..."
            />
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-600">
            <Button variant="secondary" onClick={handleCancel} className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200">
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
      </MotionModal>
    );
  };

  const hasData = (steps && steps.length > 0) || (failureModesWithIds && failureModesWithIds.length > 0);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-800">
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
                  onChange={(value) =>
                    setSortOrder(value as 'step-number' | 'rank-number' | 'major-process' | 'created-newest' | 'created-oldest')
                  }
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

      {showAddForm && renderForm(false)}
      {editingId !== null && renderForm(true)}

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
                        className={`hover:bg-slate-700 transition-colors ${editingId === item._id ? 'bg-slate-600' : ''} ${
                          index % 2 === 0 ? 'bg-slate-800' : ''
                        }`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-100 border-r border-slate-600">
                          {item.itemId ? extractIndexNo(item.itemId) || '-' : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <span className="font-medium">{item.majorProcesses}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">{item.step}</td>
                        <td className="px-6 py-4 text-sm text-slate-100 border-r border-slate-600">
                          <div className="max-w-xs">
                            <span className="font-medium">{item.potentialFailureModes}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs break-words">{item.potentialCausesOfFailure}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-300 border-r border-slate-600">
                          <div className="max-w-xs break-words">{item.potentialEffectsOfFailure}</div>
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

      {/* 공백 입력 확인 모달 */}
      <MotionModal open={showWhitespaceConfirm} onClose={() => setShowWhitespaceConfirm(false)} maxWidth="md">
        <div className="p-5">
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-2 bg-amber-900 rounded-lg">
              <FiAlertTriangle className="w-6 h-6 text-amber-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-100">Cancel FMEA Record Creation</h3>
          </div>
          <p className="text-slate-300">입력한 제목이 공백입니다. 작성을 취소할까요?</p>
          <div className="flex justify-end gap-3 mt-6">
            <button
              className="px-5 py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors active:scale-95"
              onClick={() => setShowWhitespaceConfirm(false)}
            >
              Continue Editing
            </button>
            <button
              className="px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors active:scale-95"
              onClick={() => {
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
            >
              Confirm
            </button>
          </div>
        </div>
      </MotionModal>

      {/* 삭제 확인 모달 */}
      <MotionModal
        open={showDeleteConfirm && !!itemToDelete}
        onClose={() => {
          setShowDeleteConfirm(false);
          setItemToDelete(null);
        }}
        maxWidth="md"
      >
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-red-900 rounded-lg">
              <FiTrash2 className="w-6 h-6 text-red-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-100">Delete FMEA Record</h3>
          </div>
          <div className="mb-6">
            <p className="text-slate-300">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-100">"{itemToDelete?.name}"</span>?
            </p>
            <p className="text-sm text-slate-400 mt-2">This action cannot be undone.</p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              className="px-5 py-2 rounded-lg bg-slate-700 text-slate-200 hover:bg-slate-600 transition-colors active:scale-95"
              onClick={() => {
                setShowDeleteConfirm(false);
                setItemToDelete(null);
              }}
            >
              Cancel
            </button>
            <button
              className="px-5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors active:scale-95"
              onClick={confirmDelete}
            >
              Delete Record
            </button>
          </div>
        </div>
      </MotionModal>
    </div>
  );
};

export default FMEATableView;
