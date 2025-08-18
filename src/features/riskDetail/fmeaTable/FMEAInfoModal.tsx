import React, { useState, useEffect } from 'react';
import { FiBarChart2, FiCheckCircle, FiFilter, FiXCircle } from 'react-icons/fi';
import Button from '../../../shared/ui/Button';
import type { FMEAItem, FlatItem, StepGroup } from '../../../entities/risk/model';
import type { TreeNodeData } from '../_types/types';

// 내부적으로 사용할 ID가 추가된 FMEAItem 타입
interface FMEAItemWithId extends FMEAItem {
  _id: string;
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

interface FMEAInfoModalProps {
  mode: 'add' | 'edit' | 'view';
  isOpen: boolean;
  onClose: () => void;
  data?: FMEAItemWithId;
  riskId?: number;
  steps?: StepGroup[];
  onSubmit?: (data: FormData) => void;
  onUpdate?: (data: FormData) => void;
  getFlatItemsForRiskGroup?: (riskId: number) => FlatItem[];
  getTreeStructure?: () => TreeNodeData[];
  getNodePath?: (nodeId: string | null) => string;
}

const FMEAInfoModal: React.FC<FMEAInfoModalProps> = ({
  mode,
  isOpen,
  onClose,
  data,
  riskId,
  steps,
  onSubmit,
  onUpdate,
  getFlatItemsForRiskGroup,
  getTreeStructure,
  getNodePath
}) => {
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
  const [treeData, setTreeData] = useState<TreeNodeData[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // 모드에 따른 제목과 설명
  const getModalTitle = () => {
    switch (mode) {
      case 'add': return 'Add New FMEA Record';
      case 'edit': return 'Edit FMEA Record';
      case 'view': return 'FMEA Item Details';
      default: return 'FMEA Record';
    }
  };

  const getModalDescription = () => {
    switch (mode) {
      case 'add': return 'Create a new failure mode analysis entry';
      case 'edit': return 'Update failure mode analysis data';
      case 'view': return 'View detailed failure mode analysis information';
      default: return '';
    }
  };

  // 모드에 따른 읽기 전용 여부
  const isReadOnly = mode === 'view';

  // 데이터가 변경될 때 폼 초기화
  useEffect(() => {
    if (data && (mode === 'edit' || mode === 'view')) {
      // 부모 정보 찾기
      let selectedParentId: string | null = null;
      let selectedParentPath = '루트';

      if (riskId && getFlatItemsForRiskGroup && getNodePath) {
        const flatItems = getFlatItemsForRiskGroup(riskId);
        const failureModeItem = flatItems.find(flatItem => flatItem.id === data.itemId);
        selectedParentId = failureModeItem?.parentId || null;
        selectedParentPath = getNodePath(selectedParentId);
      }

      setFormData({
        stepNumber: data.stepNumber,
        selectedParentId,
        selectedParentPath,
        potentialFailureModes: data.potentialFailureModes,
        potentialCausesOfFailure: data.potentialCausesOfFailure,
        potentialEffectsOfFailure: data.potentialEffectsOfFailure,
        avgO: data.avgO,
        avgS: data.avgS,
        avgD: data.avgD,
        notes: data.notes
      });
    } else if (mode === 'add') {
      // Add 모드일 때 기본값으로 초기화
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
    }
  }, [data, mode, riskId, getFlatItemsForRiskGroup, getNodePath]);

  // 트리 데이터 로드
  useEffect(() => {
    if (getTreeStructure) {
      setTreeData(getTreeStructure());
    }
  }, [getTreeStructure]);

  // RPN 계산
  const calculateRPN = (o: number, s: number, d: number) => {
    return o * s * d;
  };

  // 폼 제출 처리
  const handleSubmit = () => {
    if (mode === 'add' && onSubmit) {
      onSubmit(formData);
    } else if (mode === 'edit' && onUpdate) {
      onUpdate(formData);
    }
    onClose();
  };

  // 트리 노드 선택
  const handleNodeSelect = (nodeId: string | null, path: string) => {
    setFormData(prev => ({
      ...prev,
      selectedParentId: nodeId,
      selectedParentPath: path
    }));
    setShowTreeSelector(false);
  };

  // 트리 노드 렌더링
  const TreeSelectorNode: React.FC<{
    node: TreeNodeData;
    level: number;
    onSelect: (nodeId: string | null, path: string) => void;
    selectedId: string | null;
    expandedNodes: Set<string>;
  }> = ({ node, level, onSelect, selectedId, expandedNodes }) => {
    const [isExpanded, setIsExpanded] = useState(expandedNodes.has(node.id));
    const isSelected = selectedId === node.id;

    return (
      <div>
        <div
          className={`
            flex items-center py-2 px-3 select-none rounded-lg mx-2 transition-all duration-200
            ${node.isFolder ? 'cursor-pointer hover:bg-slate-700 hover:shadow-sm' : 'cursor-default'}
            ${isSelected ? 'bg-slate-700 border-l-4 border-blue-500 shadow-sm' : ''}
            ${!node.isFolder ? 'text-slate-400' : ''}
          `}
          style={{ paddingLeft: `${level * 24 + 12}px` }}
          onClick={() => {
            if (node.isFolder) {
              const path = getNodePath ? getNodePath(node.id) : node.name;
              onSelect(node.id, path);
            }
          }}
        >
          {/* 확장/축소 버튼 */}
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
              <div className="p-1.5 bg-slate-700 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400">
                  <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V6.621a1.5 1.5 0 0 0-.44-1.06L9.94 1.94A1.5 1.5 0 0 0 8.878 1.5H3.5zM4 4a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2A.5.5 0 0 1 4 4zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 6zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 8z"/>
                </svg>
              </div>
            )}
          </div>
          
          {/* 노드 이름 */}
          <div className={`text-sm ${node.isFolder ? 'font-semibold text-slate-100' : 'font-normal text-slate-300'}`}>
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
                selectedId={formData.selectedParentId}
                expandedNodes={expandedNodes}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden border border-slate-700">
        {/* 헤더 */}
        <div className="bg-slate-800 text-white p-6 border-b border-slate-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                <FiBarChart2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xl font-semibold">
                  {getModalTitle()}
                </h4>
                <p className="text-blue-100 text-sm mt-1">
                  {getModalDescription()}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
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
                  Step Number {mode === 'add' ? '(Auto Generated)' : ''}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.stepNumber}
                    readOnly
                    className={`w-full px-4 py-3 border border-slate-600 rounded-lg font-mono ${
                      isReadOnly ? 'bg-slate-600 text-slate-200' : 'bg-slate-700 cursor-not-allowed text-slate-300'
                    }`}
                    title={isReadOnly ? 'Step Number' : 'Step Number is auto-generated via UCID system and cannot be edited'}
                  />
                  {mode === 'add' && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <FiCheckCircle className="w-5 h-5 text-green-400" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-2">
                  위치 선택 (Location Selection) *
                </label>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => !isReadOnly && setShowTreeSelector(!showTreeSelector)}
                    className={`flex-1 px-4 py-3 text-left border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-slate-200 ${
                      isReadOnly 
                        ? 'bg-slate-600 cursor-default' 
                        : 'bg-slate-700 hover:bg-slate-600 cursor-pointer'
                    }`}
                  >
                    <span className="text-sm text-slate-200">
                      {formData.selectedParentPath || '위치를 선택하세요'}
                    </span>
                  </button>
                  
                  {/* 초기화 버튼 */}
                  {!isReadOnly && formData.selectedParentId && (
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
                      선택된 위치:
                    </div>
                  </div>
                  <div className="text-sm text-green-200 font-medium">
                    {formData.selectedParentPath} {'>'} [{mode === 'add' ? '새 FMEA Record' : mode === 'edit' ? 'FMEA Record 수정' : 'FMEA Record'}]
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 트리 선택기 */}
          {!isReadOnly && showTreeSelector && (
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
                    onSelect={handleNodeSelect}
                    selectedId={formData.selectedParentId}
                    expandedNodes={expandedNodes}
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
                onChange={(e) => !isReadOnly && setFormData({ ...formData, potentialFailureModes: e.target.value })}
                rows={3}
                className={`w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none placeholder-slate-400 ${
                  isReadOnly ? 'bg-slate-600 text-slate-200 cursor-default' : 'bg-slate-700 text-slate-200'
                }`}
                placeholder={isReadOnly ? '' : "Describe the potential failure mode..."}
                required={!isReadOnly}
                readOnly={isReadOnly}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-200 mb-2">
                Potential Causes of Failure
              </label>
              <textarea
                value={formData.potentialCausesOfFailure}
                onChange={(e) => !isReadOnly && setFormData({ ...formData, potentialCausesOfFailure: e.target.value })}
                rows={3}
                className={`w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-blue-500 transition-colors resize-none placeholder-slate-400 ${
                  isReadOnly ? 'bg-slate-600 text-slate-200 cursor-default' : 'bg-slate-700 text-slate-200'
                }`}
                placeholder={isReadOnly ? '' : "List the potential causes of this failure..."}
                readOnly={isReadOnly}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-200 mb-2">
                Potential Effects of Failure
              </label>
              <textarea
                value={formData.potentialEffectsOfFailure}
                onChange={(e) => !isReadOnly && setFormData({ ...formData, potentialEffectsOfFailure: e.target.value })}
                rows={3}
                className={`w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none placeholder-slate-400 ${
                  isReadOnly ? 'bg-slate-600 text-slate-200 cursor-default' : 'bg-slate-700 text-slate-200'
                }`}
                placeholder={isReadOnly ? '' : "Describe the potential effects of this failure..."}
                readOnly={isReadOnly}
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
                onChange={(e) => !isReadOnly && setFormData({ ...formData, avgO: parseFloat(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border border-blue-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-200 ${
                  isReadOnly ? 'bg-slate-600 cursor-default' : 'bg-slate-700'
                }`}
                readOnly={isReadOnly}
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
                onChange={(e) => !isReadOnly && setFormData({ ...formData, avgS: parseFloat(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border border-red-600 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-200 ${
                  isReadOnly ? 'bg-slate-600 cursor-default' : 'bg-slate-700'
                }`}
                readOnly={isReadOnly}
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
                onChange={(e) => !isReadOnly && setFormData({ ...formData, avgD: parseFloat(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border border-yellow-600 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 text-slate-200 ${
                  isReadOnly ? 'bg-slate-600 cursor-default' : 'bg-slate-700'
                }`}
                readOnly={isReadOnly}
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
              onChange={(e) => !isReadOnly && setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className={`w-full px-4 py-3 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none placeholder-slate-400 ${
                isReadOnly ? 'bg-slate-600 text-slate-200 cursor-default' : 'bg-slate-700 text-slate-200'
              }`}
              placeholder={isReadOnly ? '' : "Additional notes or comments..."}
              readOnly={isReadOnly}
            />
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-600">
            {mode === 'view' ? (
              <Button
                variant="secondary"
                onClick={onClose}
                className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200"
              >
                Close
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={onClose}
                  className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {mode === 'add' ? 'Add Record' : 'Update Record'}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FMEAInfoModal;
