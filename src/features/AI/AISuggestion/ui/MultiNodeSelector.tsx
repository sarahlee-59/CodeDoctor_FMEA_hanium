import React, { useState } from 'react';
import type { TreeNodeData, MultiNodeSelection } from '../../../../entities/aiRecommendation';

interface MultiNodeSelectorProps {
  nodes: TreeNodeData[];
  selectedNodeIds: string[];
  onSelectionChange: (nodeIds: string[]) => void;
  mode: 'perNode' | 'crossProcess';
  onModeChange: (mode: 'perNode' | 'crossProcess') => void;
}

const MultiNodeSelector: React.FC<MultiNodeSelectorProps> = ({
  nodes,
  selectedNodeIds,
  onSelectionChange,
  mode,
  onModeChange
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // 검색 필터링
  const filteredNodes = nodes.filter(node =>
    node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    node.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // 노드 선택/해제
  const toggleNodeSelection = (nodeId: string) => {
    if (selectedNodeIds.includes(nodeId)) {
      onSelectionChange(selectedNodeIds.filter(id => id !== nodeId));
    } else {
      onSelectionChange([...selectedNodeIds, nodeId]);
    }
  };

  // 모든 노드 선택/해제
  const toggleAllNodes = () => {
    if (selectedNodeIds.length === filteredNodes.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(filteredNodes.map(node => node.id));
    }
  };

  // 노드 확장/축소
  const toggleNodeExpansion = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  // 노드 렌더링
  const renderNode = (node: TreeNodeData, level: number = 0) => {
    const isSelected = selectedNodeIds.includes(node.id);
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.id} className="select-none">
        <div
          className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors ${
            level > 0 ? 'ml-4' : ''
          }`}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
        >
          {/* 확장/축소 버튼 */}
          {hasChildren && (
            <button
              onClick={() => toggleNodeExpansion(node.id)}
              className="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-gray-700"
            >
              {isExpanded ? '▼' : '▶'}
            </button>
          )}
          
          {/* 체크박스 */}
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleNodeSelection(node.id)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          
          {/* 노드 정보 */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900 truncate">
                {node.name}
              </span>
              {node.type && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                  {node.type}
                </span>
              )}
            </div>
            {node.description && (
              <p className="text-sm text-gray-500 truncate">
                {node.description}
              </p>
            )}
          </div>
        </div>

        {/* 자식 노드들 */}
        {hasChildren && isExpanded && (
          <div className="ml-4">
            {node.children!.map(child => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* 검색 및 모드 선택 */}
      <div className="flex gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="노드 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => onModeChange('perNode')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === 'perNode'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            개별 노드
          </button>
          <button
            onClick={() => onModeChange('crossProcess')}
            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === 'crossProcess'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            프로세스 간
          </button>
        </div>
      </div>

      {/* 선택 요약 */}
      <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
        <div className="text-sm text-gray-600">
          {selectedNodeIds.length}개 노드 선택됨
        </div>
        <div className="flex gap-2">
          <button
            onClick={toggleAllNodes}
            className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
          >
            {selectedNodeIds.length === filteredNodes.length ? '전체 해제' : '전체 선택'}
          </button>
          <button
            onClick={() => onSelectionChange([])}
            className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            선택 초기화
          </button>
        </div>
      </div>

      {/* 노드 목록 */}
      <div className="border border-gray-200 rounded-lg max-h-64 overflow-y-auto">
        {filteredNodes.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            {searchTerm ? '검색 결과가 없습니다.' : '선택 가능한 노드가 없습니다.'}
          </div>
        ) : (
          <div className="p-2">
            {filteredNodes.map(node => renderNode(node))}
          </div>
        )}
      </div>

      {/* 모드 설명 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <span className="text-blue-500">💡</span>
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">
              {mode === 'perNode' ? '개별 노드 모드' : '프로세스 간 모드'}
            </p>
            <p>
              {mode === 'perNode'
                ? '선택된 각 노드에 대해 개별적으로 실패모드를 분석합니다.'
                : '선택된 노드들 간의 상호작용과 프로세스 흐름을 고려하여 실패모드를 분석합니다.'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiNodeSelector;
