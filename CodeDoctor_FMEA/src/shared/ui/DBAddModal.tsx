import React, { useState } from 'react';
import { getFlatItemsForRisk } from '../../entities/risk/api';

interface DBAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  fmeaData: any;
  riskId: number;
  onAddToDatabase: (fmeaData: any, selectedLocation: any) => void;
}

interface SelectedLocation {
  majorProcessId: string;
  majorProcessName: string;
  stepId: string;
  stepName: string;
  substepId?: string;
  substepName?: string;
}

interface TreeNodeData {
  id: string;
  name: string;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  order: number;
  children?: TreeNodeData[];
}

const DBAddModal: React.FC<DBAddModalProps> = ({
  isOpen,
  onClose,
  fmeaData,
  riskId,
  onAddToDatabase
}) => {
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation | null>(null);
  const [showTreeSelector, setShowTreeSelector] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // 🎯 트리 구조 생성 (FMEA Table과 동일한 로직)
  const getTreeStructure = (): TreeNodeData[] => {
    if (!riskId) return [];
    const flatItems = getFlatItemsForRisk(riskId);

    const convertFlatItemsToTreeData = (items: any[]): TreeNodeData[] => {
      const itemMap = new Map<string, TreeNodeData>();
      items.forEach(item => {
        itemMap.set(item.id, {
          ...item,
          children: [],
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

  // 🎯 노드 경로 생성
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

  // 🎯 트리 노드 렌더링 컴포넌트 (FMEA Table과 동일)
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
            ${node.isFolder ? 'cursor-pointer hover:bg-slate-600 hover:shadow-sm' : 'cursor-default'}
            ${isSelected ? 'bg-slate-600 border-l-4 border-blue-400 shadow-sm' : ''}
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
              <div className="p-1.5 bg-yellow-600 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="#FDC400">
                  <path d="M1.75 2A.75.75 0 0 0 1 2.75v10.5c0 .414.336.75.75.75h12.5a.75.75 0 0 0 .75-.75v-8.5A.75.75 0 0 0 14.25 4H7.414l-1.167-1.167A.75.75 0 0 0 5.75 2.5H1.75z" />
                </svg>
              </div>
            ) : (
              <div className="p-1.5 bg-slate-600 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400">
                  <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V6.621a1.5 1.5 0 0 0-.44-1.06L9.94 1.94A1.5 1.5 0 0 0 8.878 1.5H3.5zM4 4a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2A.5.5 0 0 1 4 4zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 6zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 8z" />
                </svg>
              </div>
            )}
          </div>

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
                    <span className="text-slate-200">{titlePart}</span>
                  </>
                );
              }
              return <span className="text-slate-200">{node.name}</span>;
            })()}
          </div>
        </div>

        {isExpanded && node.children && node.children.length > 0 && (
          <div>
            {node.children.map(child => (
              <TreeSelectorNode
                key={child.id}
                node={child}
                level={level + 1}
                onSelect={onSelect}
                selectedId={selectedId}
                expandedNodes={expandedNodes}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  // 🎯 위치 선택 핸들러
  const handleLocationSelect = (nodeId: string | null, path: string) => {
    if (!nodeId) {
      setSelectedLocation(null);
      return;
    }

    const flatItems = getFlatItemsForRisk(riskId);
    const selectedNode = flatItems.find(item => item.id === nodeId);
    
    if (!selectedNode) return;

    // 노드 레벨에 따라 위치 정보 설정
    if (selectedNode.level === 0) {
      // Major Process 선택 - 해당 폴더 안에 넣기
      setSelectedLocation({
        majorProcessId: nodeId,
        majorProcessName: selectedNode.name,
        stepId: nodeId, // Major Process ID를 stepId로 사용 (폴더 안에 넣기)
        stepName: selectedNode.name, // Major Process 이름을 stepName으로 사용
        substepId: undefined,
        substepName: undefined
      });
    } else if (selectedNode.level === 1) {
      // Step 선택
      const majorProcess = flatItems.find(item => item.id === selectedNode.parentId);
      setSelectedLocation({
        majorProcessId: majorProcess?.id || '',
        majorProcessName: majorProcess?.name || '',
        stepId: nodeId,
        stepName: selectedNode.name,
        substepId: undefined,
        substepName: undefined
      });
    } else if (selectedNode.level === 2) {
      // Substep 선택
      const step = flatItems.find(item => item.id === selectedNode.parentId);
      const majorProcess = step ? flatItems.find(item => item.id === step.parentId) : null;
      setSelectedLocation({
        majorProcessId: majorProcess?.id || '',
        majorProcessName: majorProcess?.name || '',
        stepId: step?.id || '',
        stepName: step?.name || '',
        substepId: nodeId,
        substepName: selectedNode.name
      });
    }

    setShowTreeSelector(false);
  };

  // 🎯 데이터베이스에 추가 핸들러
  const handleAddToDatabase = () => {
    if (!selectedLocation) {
      alert('위치를 선택해주세요.');
      return;
    }

    if (!selectedLocation.stepId) {
      alert('Step을 선택해주세요.');
      return;
    }

    onAddToDatabase(fmeaData, selectedLocation);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-lg shadow-xl w-11/12 h-5/6 max-w-6xl overflow-hidden border border-slate-600">
        {/* 헤더 */}
        <div className="bg-slate-700 border-b border-slate-600 p-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-100">📊 Add FMEA to Database</h2>
          <button
            onClick={onClose}
            className="text-slate-300 hover:text-slate-100 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex h-full">
          {/* 왼쪽: 폴더 선택 */}
          <div className="flex-1 border-r border-slate-600 p-4">
            <div className="mb-4">
              <h3 className="text-lg font-medium text-slate-100 mb-2">📍 Select Location</h3>
              <p className="text-sm text-slate-300">
                FMEA Failure Mode를 추가할 위치를 선택하세요.
              </p>
            </div>
            
            {/* 위치 선택 버튼 */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setShowTreeSelector(!showTreeSelector)}
                className="flex-1 px-4 py-3 text-left border border-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-700 hover:bg-slate-600 transition-colors text-slate-200"
              >
                <span className="text-sm">
                  {selectedLocation ? getNodePath(selectedLocation.stepId || selectedLocation.majorProcessId) : '위치를 선택하세요'}
                </span>
              </button>
            </div>

            {/* 폴더 선택 트리 (FMEA Table과 동일한 UI) */}
            {showTreeSelector && (
              <div className="border border-slate-500 rounded-lg bg-slate-700 shadow-lg max-h-96 overflow-y-auto">
                <div className="p-4 border-b border-slate-600 bg-gradient-to-r from-slate-600 to-slate-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
                      </svg>
                      <span className="text-sm font-semibold text-slate-200">폴더 선택</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowTreeSelector(false)}
                      className="p-1 hover:bg-slate-600 rounded transition-colors"
                    >
                      <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* 루트 옵션 */}
                <div
                  className={`
                    flex items-center py-3 px-4 cursor-pointer hover:bg-slate-600 border-b border-slate-600 transition-colors
                    ${!selectedLocation ? 'bg-blue-900 border-l-4 border-blue-400' : ''}
                  `}
                  onClick={() => {
                    setSelectedLocation(null);
                    setShowTreeSelector(false);
                  }}
                >
                  <div className="mr-3">
                    <div className="p-2 bg-blue-900 rounded-lg">
                      <svg className="w-4 h-4 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-slate-200">루트 (최상위)</span>
                </div>

                {/* 트리 노드들 */}
                <div className="p-3">
                  {getTreeStructure().map(node => (
                    <TreeSelectorNode
                      key={node.id}
                      node={node}
                      level={0}
                      onSelect={handleLocationSelect}
                      selectedId={selectedLocation?.stepId || selectedLocation?.majorProcessId || null}
                      expandedNodes={expandedNodes}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 오른쪽: 선택된 위치 및 FMEA 데이터 미리보기 */}
          <div className="w-96 p-4 bg-slate-700">
            <div className="space-y-4">
              {/* 선택된 위치 정보 */}
              <div className="bg-slate-600 rounded-lg p-4 border border-slate-500">
                <h4 className="font-medium text-slate-100 mb-3">📍 Selected Location</h4>
                {selectedLocation ? (
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium text-blue-400">Major Process:</span>
                      <div className="text-slate-200">{selectedLocation.majorProcessName}</div>
                    </div>
                    <div>
                      <span className="font-medium text-green-400">Step:</span>
                      <div className="text-slate-200">{selectedLocation.stepName}</div>
                    </div>
                    {selectedLocation.substepName && (
                      <div>
                        <span className="font-medium text-purple-400">Substep:</span>
                        <div className="text-slate-200">{selectedLocation.substepName}</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-slate-400 text-sm">
                    트리에서 위치를 선택하세요
                  </div>
                )}
              </div>

              {/* FMEA 데이터 미리보기 */}
              <div className="bg-slate-600 rounded-lg p-4 border border-slate-500">
                <h4 className="font-medium text-slate-100 mb-3">📋 FMEA Data Preview</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium text-slate-200">Failure Mode:</span>
                    <div className="text-slate-200">{fmeaData.potentialFailureModes}</div>
                  </div>
                  <div>
                    <span className="font-medium text-slate-200">Causes:</span>
                    <div className="text-slate-200">{fmeaData.potentialCausesOfFailure}</div>
                  </div>
                  <div>
                    <span className="font-medium text-slate-200">Effects:</span>
                    <div className="text-slate-200">{fmeaData.potentialEffectsOfFailure}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center">
                      <div className="font-medium text-yellow-400">O: {fmeaData.avgO}</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium text-red-400">S: {fmeaData.avgS}</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium text-green-400">D: {fmeaData.avgD}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 액션 버튼 */}
              <div className="space-y-2">
                <button
                  onClick={handleAddToDatabase}
                  disabled={!selectedLocation?.stepId}
                  className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-500 text-white font-medium rounded-lg transition-colors disabled:cursor-not-allowed"
                >
                  💾 Add to Database
                </button>
                <button
                  onClick={onClose}
                  className="w-full px-4 py-3 bg-slate-500 hover:bg-slate-600 text-white font-medium rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DBAddModal;
