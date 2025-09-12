import React, { useEffect, useRef, useState } from 'react';
import type { TreeNodeData } from '../../../entities/risk/model';
import { TOAST_MESSAGES, type ToastType } from '../../../shared/utils/toastMessages';
import { TreeViewDragManager } from './managers/TreeViewDragManager';
import { TreeViewToastManager } from '../fmeaTable/managers/TreeViewToastManager';
import DragDropModal from '../../../shared/ui/DragDropModal';
import TreeNode from './TreeNode';
import TreeToasts from './TreeToasts';

interface CustomTreeViewProps {
  data: TreeNodeData[];
  onNodeClick?: (node: TreeNodeData) => void;
  onNodeEdit?: (nodeId: string, newName: string) => void;
  onNodeDelete?: (nodeId: string) => void;
  onNodeAdd?: (parentId: string, isFolder: boolean) => void;
  onNodeMove?: (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => void;
  onFmeaEdit?: (nodeId: string, fmeaData: NonNullable<TreeNodeData['fmeaData']>) => void;
  onFmeaEditStart?: (nodeId: string) => void;
  onFmeaEditCancel?: (nodeId: string) => void;
  selectedNodeId?: string | null;
  editingNodeId?: string | null;
  editingFmeaNodeId?: string | null;
  editingValue?: string;
  expandedIds?: Set<string>;
  onToggleExpand?: (nodeId: string) => void;
  showFailureModeToast?: boolean;
  isPopupOpen?: boolean; // 🎯 팝업이 열린 상태인지 여부
  searchTerm?: string; // 🎯 검색어 추가
  isSearchMode?: boolean; // 🎯 검색 모드 여부
  onNavigateToNode?: (nodeId: string) => void; // 🎯 노드 이동 함수
  // 🎯 AI 제목 추천 관련 props 추가
  onSuggestTitleForNode?: (nodeId: string) => Promise<{ ok: boolean; message?: string }>;
  // 🎯 AI 제안 모달 열기 함수 추가
  onOpenAISuggestion?: (node: TreeNodeData) => void;
  // 🎯 AI 모달에서 변경사항 적용 후 호출될 콜백
  onAfterApply?: (opts?: { expandId?: string }) => void;
}

export interface CustomTreeViewRef {
  showSuccessToast: (message: string, type?: ToastType) => void;
}

const CustomTreeView = React.forwardRef<CustomTreeViewRef, CustomTreeViewProps>(({
  data,
  onNodeClick,
  onNodeEdit,
  onNodeDelete,
  onNodeAdd,
  onNodeMove,
  onFmeaEdit,
  onFmeaEditStart,
  onFmeaEditCancel,
  selectedNodeId,
  editingNodeId,
  editingFmeaNodeId,
  editingValue,
  expandedIds = new Set(),
  onToggleExpand,
  showFailureModeToast = true,
  isPopupOpen = false,
  searchTerm = '',
  isSearchMode = false,
  onNavigateToNode,
  onSuggestTitleForNode,
  onOpenAISuggestion,
  onAfterApply
}, ref) => {
  // 🎯 Toast Manager 초기화
  const toastManagerRef = useRef<TreeViewToastManager | null>(null);
  if (!toastManagerRef.current) {
    toastManagerRef.current = new TreeViewToastManager();
  }
  const toastManager = toastManagerRef.current;

  // 🎯 Drag Manager 초기화
  const dragManagerRef = useRef<TreeViewDragManager | null>(null);
  if (!dragManagerRef.current) {
    dragManagerRef.current = new TreeViewDragManager();
  }
  const dragManager = dragManagerRef.current;

  // 🎯 강제 리렌더링을 위한 상태
  const [, forceUpdate] = useState({});
  const triggerRerender = () => forceUpdate({});


  


  // Toast Manager 초기화 및 콜백 설정
  useEffect(() => {
    toastManager.initialize();
    toastManager.setOnStateChange(triggerRerender);
    return () => {
      toastManager.cleanup();
    };
  }, [toastManager]);

  // Drag Manager 초기화 및 콜백 설정
  useEffect(() => {
    dragManager.initialize();
    dragManager.setData(data);
    dragManager.setCallbacks({
      onNodeMove,
      onShowToast: (message, type) => toastManager.showSuccessToast(message, type),
      onStateChange: triggerRerender
    });
    dragManager.setOnStateChange(triggerRerender);
    return () => {
      dragManager.cleanup();
    };
  }, [dragManager, data, onNodeMove, toastManager]);

  // 🎯 ref를 통해 외부에서 토스트 함수에 접근할 수 있도록 설정
  React.useImperativeHandle(ref, () => ({
    showSuccessToast: (message: string, type?: ToastType) => {
      toastManager.showSuccessToast(message, type);
    }
  }));






  // 🎯 CRUD 작업 성공 토스트와 함께 처리하는 핸들러들
  const handleNodeEditWithToast = (nodeId: string, newName: string) => {
    if (onNodeEdit) {
      onNodeEdit(nodeId, newName);
    }
  };

  const handleNodeDeleteWithToast = (nodeId: string) => {
    if (onNodeDelete) {
      onNodeDelete(nodeId);
    }
  };

  const handleNodeAddWithToast = (parentId: string, isFolder: boolean) => {
    if (onNodeAdd) {
      onNodeAdd(parentId, isFolder);
    }
  };



  const handleNodeClick = (node: TreeNodeData) => {
    // 기존 onNodeClick 호출
    if (onNodeClick) {
      onNodeClick(node);
    }

    // Failure Mode인 경우 Toast로 표시 (토글이 활성화된 경우에만)
    if (!node.isFolder && node.fmeaData && showFailureModeToast) {
      const currentFmeaToast = toastManager.getFMEAToastState();
      
      // 같은 노드를 다시 클릭한 경우 토스트 토글
      if (currentFmeaToast.show && currentFmeaToast.nodeId === node.id) {
        toastManager.closeFMEAToast();
      } else {
        // 다른 노드이거나 토스트가 닫힌 상태인 경우 새로 열기
        toastManager.showFMEAToast(node.fmeaData, node.name, node.id);
      }
    }
  };



  return (
    <div className="bg-slate-800 shadow-sm overflow-hidden h-full flex flex-col relative" style={{ borderRadius: 0 }}>


      <div className="flex-1 overflow-y-auto">
        {Array.isArray(data) && data.length > 0 ? data.map((node) => (
          <TreeNode
            key={node.id}
            node={node}
            level={node.level || 0}
            onNodeClick={handleNodeClick}
            onNodeEdit={handleNodeEditWithToast}
            onNodeDelete={handleNodeDeleteWithToast}
            onNodeAdd={handleNodeAddWithToast}
            onNodeMove={(draggedId, targetId, position) => {
              dragManager.handleMoveWithConfirmation(draggedId, targetId, position);
            }}
            onFmeaEdit={onFmeaEdit}
            onFmeaEditStart={onFmeaEditStart}
            onFmeaEditCancel={onFmeaEditCancel}
            selectedNodeId={selectedNodeId}
            editingNodeId={editingNodeId}
            editingFmeaNodeId={editingFmeaNodeId}
            editingValue={editingValue}
            isExpanded={expandedIds.has(node.id)}
            onToggleExpand={onToggleExpand}
            expandedIds={expandedIds}
            isPopupOpen={isPopupOpen}
            searchTerm={searchTerm}
            isSearchMode={isSearchMode}
            onNavigateToNode={onNavigateToNode}
            onSuggestTitleForNode={onSuggestTitleForNode}
            onOpenAISuggestion={onOpenAISuggestion}
            onAfterApply={onAfterApply}
          />
        )) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
            <div className="mb-4">
              <span className="text-4xl">📁</span>
            </div>
            <p className="mb-4 text-slate-300">데이터가 없습니다.</p>
            <p className="text-sm text-slate-400">Risk Group을 Import하거나 데이터를 추가해주세요.</p>
          </div>
        )}
      </div>

      {/* FMEA Toast - 우측 하단 */}
      <TreeToasts toastManager={toastManager} />

      {/* 🎯 드래그 앤 드롭 확인 팝업 */}
      <DragDropModal
        isOpen={dragManager.getShowMoveConfirmModal()}
        pendingMove={dragManager.getPendingMove()}
        onConfirm={() => dragManager.confirmMove()}
        onCancel={() => dragManager.cancelMove()}
      />


    </div>
  );
});

CustomTreeView.displayName = 'CustomTreeView';

export default CustomTreeView; 