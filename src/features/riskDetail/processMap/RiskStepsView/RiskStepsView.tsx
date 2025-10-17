import React, { useEffect, useRef, useState } from 'react';
import type { RiskStepNode } from '../../_types/types';
import DragDropModal from '../../../../shared/ui/DragDropModal';
import { type ToastType } from '../../../../shared/utils/toastMessages';
import { TreeViewToastManager } from '../../fmeaTable/managers/TreeViewToastManager';
import { TreeViewDragManager } from '../managers/TreeViewDragManager';
import RiskStepNodeComponent from './RiskStepNode';
import FMEADataToast from './FMEADataToast';
import { getFMEAItemByFlatItemId } from '../../../../entities/fmeaData';

interface RiskStepsViewProps {
  data: RiskStepNode[];
  onNodeClick?: (node: RiskStepNode) => void;
  onNodeEdit?: (nodeId: string, newName: string) => void;
  onNodeDelete?: (nodeId: string) => void;
  onNodeAdd?: (parentId: string, isFolder: boolean) => void;
  onNodeMove?: (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => void;
  onFmeaEdit?: (nodeId: string, fmeaData: any) => void;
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
}

export interface RiskStepsViewRef {
  showSuccessToast: (message: string, type?: ToastType) => void;
}

const RiskStepsView = React.forwardRef<RiskStepsViewRef, RiskStepsViewProps>(({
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
  onNavigateToNode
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

  // Toast Manager 초기화 및 정리
  useEffect(() => {
    toastManager.initialize();
    toastManager.setOnStateChange(triggerRerender);
    return () => {
      toastManager.cleanup();
    };
  }, [toastManager]);

  // Drag Manager 초기화 및 정리
  useEffect(() => {
    dragManager.initialize();

    // 🎯 TreeViewDragManager expects FlatItem[], but we have RiskStepNode[] (hierarchical tree)
    // Convert tree to flat array for drag manager
    const convertTreeToFlatArray = (nodes: RiskStepNode[], parentId: string | null = null): any[] => {
      const result: any[] = [];
      nodes.forEach(node => {
        result.push({
          id: node.id,
          name: node.name,
          level: node.level,
          parentId: node.parentId || parentId,
          isFolder: node.isFolder,
          order: node.order,
          riskGroupId: node.riskGroupId,
          createdAt: node.createdAt,
          updatedAt: node.updatedAt
        });
        if (node.children && node.children.length > 0) {
          result.push(...convertTreeToFlatArray(node.children, node.id));
        }
      });
      return result;
    };

    const flatData = convertTreeToFlatArray(data);
    console.log('🔄 [VIEW] Converting tree to flat for drag manager', {
      treeDataLength: data.length,
      flatDataLength: flatData.length
    });

    dragManager.setData(flatData);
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

  // 🎯 ref를 통해 부모 컴포넌트에서 토스트 함수를 호출할 수 있도록 설정
  React.useImperativeHandle(ref, () => ({
    showSuccessToast: (message: string, type?: ToastType) => {
      toastManager.showSuccessToast(message, type);
    }
  }));

  // 🎯 CRUD 작업 시 토스트를 함께 처리하는 함수들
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

  const handleNodeClick = (node: RiskStepNode) => {
    // onNodeClick 호출
    if (onNodeClick) {
      onNodeClick(node);
    }

    // Failure Mode가 있는 노드를 클릭했을 때 Toast를 표시
    if (!node.isFolder && showFailureModeToast) {
      // 🎯 FlatItem에 이미 fmeaData가 포함되어 있는 경우 직접 사용
      // AI Prediction으로 추가된 항목도 포함됨
      let fmeaData = node.fmeaData;

      // 🎯 fmeaData가 없는 경우에만 API에서 조회 (FlatItem ID로 검색)
      if (!fmeaData) {
        fmeaData = getFMEAItemByFlatItemId(node.id);
      }

      const currentFmeaToast = toastManager.getFMEAToastState();

      // 같은 노드를 다시 클릭했을 때 토스트 닫기
      if (currentFmeaToast.show && currentFmeaToast.nodeId === node.id) {
        toastManager.closeFMEAToast();
      } else {
        // 다른 노드이거나 토스트가 닫혀있을 때 새로 표시
        // fmeaData가 없어도 기본 정보 표시 (undefined/NaN으로 표시)
        toastManager.showFMEAToast(fmeaData || undefined, node.name, node.id);
      }
    }
  };



  return (
    <div className="bg-slate-800 shadow-sm overflow-hidden h-full flex flex-col relative" style={{ borderRadius: 0 }}>

          


      <div className="flex-1 overflow-y-auto">
        {Array.isArray(data) && data.length > 0 ? data.map((node) => (
          <RiskStepNodeComponent
            key={node.id}
            node={node}
            level={0}
            data={data} // 🎯 전체 트리 데이터 전달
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
          />
        )) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
            <div className="mb-4">
              <span className="text-4xl">?</span>
            </div>
            <p className="mb-4 text-slate-300">데이터가 없습니다.</p>
            <p className="text-sm text-slate-400">Risk Group을 Import하거나 데이터를 추가해주세요.</p>
          </div>
        )}
      </div>

      {/* FMEA Toast - 데이터 표시 */}
      <FMEADataToast toastManager={toastManager} />

      {/* 드래그 앤 드롭 확인 모달 */}
      <DragDropModal
        isOpen={dragManager.getShowMoveConfirmModal()}
        pendingMove={dragManager.getPendingMove()}
        onConfirm={() => dragManager.confirmMove()}
        onCancel={() => dragManager.cancelMove()}
      />
    </div>
  );
});

RiskStepsView.displayName = 'RiskStepsView';

export default RiskStepsView; 