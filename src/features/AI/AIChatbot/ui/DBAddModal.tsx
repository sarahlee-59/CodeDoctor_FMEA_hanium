import React, { useState, useEffect } from 'react';
import { FiBarChart2, FiCheckCircle, FiFilter, FiXCircle, FiPlus } from 'react-icons/fi';
import type { FlatItem } from '../../../../entities/flatItem';

interface UIFormState {
  selectedParentId: string | null;
  selectedParentPath: string;
}

interface DBAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: any;
  onAdd: (data: any) => void;
  riskGroupId?: number;
  flatItems?: FlatItem[];
  getTreeStructure?: () => FlatItem[];
  getNodePath?: (nodeId: string | null) => string;
}

const DBAddModal: React.FC<DBAddModalProps> = ({
  isOpen,
  onClose,
  data,
  onAdd,
  getTreeStructure,
  getNodePath
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [uiState, setUIState] = useState<UIFormState>({
    selectedParentId: null,
    selectedParentPath: '루트'
  });
  const [showTreeSelector, setShowTreeSelector] = useState(false);
  const [treeData, setTreeData] = useState<FlatItem[]>([]);
  const [expandedNodes] = useState<Set<string>>(new Set());

  // 트리 데이터 로드 (getTreeStructure가 변경될 때만)
  useEffect(() => {
    if (getTreeStructure) {
      const treeData = getTreeStructure();
      setTreeData(treeData);
    }
  }, [getTreeStructure]);

  const handleAdd = async () => {
    try {
      setIsAdding(true);
      await onAdd({ ...data, selectedLocation: uiState });
    } catch (error) {
      console.error('데이터베이스 추가 중 오류:', error);
    } finally {
      setIsAdding(false);
    }
  };

  // 트리 노드 선택
  const handleNodeSelect = (nodeId: string | null, path: string) => {
    setUIState(prev => ({
      ...prev,
      selectedParentId: nodeId,
      selectedParentPath: path
    }));
    setShowTreeSelector(false);
  };

  // 자식 노드들을 찾는 함수
  const getChildNodes = (parentId: string | null): FlatItem[] => {
    return treeData.filter(item => item.parentId === parentId);
  };

  // 트리 노드 렌더링 (FlatItem 기반으로 수정)
  const TreeSelectorNode: React.FC<{
    node: FlatItem;
    level: number;
    onSelect: (nodeId: string | null, path: string) => void;
    selectedId: string | null;
    expandedNodes: Set<string>;
  }> = ({ node, level, onSelect, selectedId, expandedNodes }) => {
    const [isExpanded, setIsExpanded] = useState(expandedNodes.has(node.id));
    const isSelected = selectedId === node.id;
    const childNodes = getChildNodes(node.id);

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
          {node.isFolder && childNodes.length > 0 && (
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
        {isExpanded && childNodes.length > 0 && (
          <div className="ml-4 border-l border-slate-600">
            {childNodes.map((child) => (
              <TreeSelectorNode
                key={child.id}
                node={child}
                level={level + 1}
                onSelect={onSelect}
                selectedId={uiState.selectedParentId}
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 border-b border-slate-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-600 rounded-lg">
                <FiPlus className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-200">
                  AI 생성 데이터 추가
                </h2>
                <p className="text-sm text-slate-400">
                  AI가 생성한 FMEA 데이터를 데이터베이스에 추가합니다
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <FiXCircle className="w-5 h-5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* AI 생성 데이터 미리보기 */}
          <div className="mb-6">
            <h3 className="text-md font-semibold text-slate-200 mb-3 flex items-center">
              <FiCheckCircle className="w-4 h-4 mr-2 text-green-400" />
              AI 생성 데이터
            </h3>
            
            <div className="bg-slate-700 border border-slate-600 rounded-lg p-4">
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-slate-300">프로세스:</span>
                  <span className="ml-2 text-slate-200">
                    {data.step || data.majorProcesses || 'AI Generated Step'}
                  </span>
                </div>
                
                {data.potentialFailureModes && (
                  <div>
                    <span className="text-sm font-medium text-slate-300">실패모드:</span>
                    <span className="ml-2 text-slate-200">{data.potentialFailureModes}</span>
                  </div>
                )}
                
                {(data.avgO || data.avgS || data.avgD) && (
                  <div className="flex space-x-4">
                    {data.avgO && (
                      <div className="text-center">
                        <div className="text-lg font-bold text-yellow-400">{data.avgO}</div>
                        <div className="text-xs text-slate-400">O</div>
                      </div>
                    )}
                    {data.avgS && (
                      <div className="text-center">
                        <div className="text-lg font-bold text-red-400">{data.avgS}</div>
                        <div className="text-xs text-slate-400">S</div>
                      </div>
                    )}
                    {data.avgD && (
                      <div className="text-center">
                        <div className="text-lg font-bold text-green-400">{data.avgD}</div>
                        <div className="text-xs text-slate-400">D</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 위치 선택 */}
          <div className="mb-6">
            <h3 className="text-md font-semibold text-slate-200 mb-3 flex items-center">
              <FiFilter className="w-4 h-4 mr-2 text-blue-400" />
              추가 위치 선택
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  부모 위치
                </label>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setShowTreeSelector(!showTreeSelector)}
                    className="flex-1 px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 hover:bg-slate-600 transition-colors text-left flex items-center justify-between"
                  >
                    <span className="truncate">{uiState.selectedParentPath}</span>
                    <FiBarChart2 className="w-4 h-4 text-slate-400" />
                  </button>
                </div>
              </div>
            </div>

            {/* 트리 선택기 (FMEAInfoModal에서 그대로 가져옴) */}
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
                    ${uiState.selectedParentId === null ? 'bg-slate-700 border-l-4 border-blue-500' : ''}
                  `}
                  onClick={() => {
                    setUIState({
                      ...uiState,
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
                      selectedId={uiState.selectedParentId}
                      expandedNodes={expandedNodes}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 주의사항 */}
          <div className="bg-yellow-900/20 border border-yellow-600/30 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-yellow-400 text-lg">⚠️</span>
              <div className="text-sm text-yellow-200">
                <p className="font-medium mb-1">주의사항</p>
                <p>추가된 데이터는 나중에 수정하거나 삭제할 수 있습니다.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-700 border-t border-slate-600 px-6 py-4">
          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-600 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleAdd}
              disabled={isAdding}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isAdding ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  추가 중...
                </>
              ) : (
                <>
                  <FiPlus className="w-4 h-4" />
                  데이터베이스에 추가
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DBAddModal;
