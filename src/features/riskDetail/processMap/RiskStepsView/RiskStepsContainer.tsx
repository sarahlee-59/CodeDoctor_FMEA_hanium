/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FiFolder, FiX, FiSearch } from 'react-icons/fi';
import { CreateConfirmModal, DeleteConfirmModal, UpdateConfirmModal } from '../../../../shared/ui/Modal';
import {
  generateStepGroupId,
  generateStepId
} from '../../../../shared/utils/flatItemIdGenerator';
import type { RiskStepsViewProps, RiskStepNode } from '../../_types/types';
import RiskStepsView, { type RiskStepsViewRef } from './RiskStepsView';
import { RiskStepEditManager, type EditManagerCallbacks } from '../managers/RiskStepEditManager';

import { useRiskStepSearchManager } from '../managers/RiskStepSearchManager';
import { useRiskStepTreeDataManager } from '../managers/RiskStepTreeDataManager';
import { getFMEAItemById } from '../../../../entities/fmeaData';
import { addFlatItem, getFlatItemsForRiskGroup, deleteFlatItem } from '../../../../entities/flatItem/api';
import { MajorProcessModal } from '../../../../features/AI/AISuggestion';
import { applyConsistentPrefixToFlatItems } from '../../../../shared/utils/prefixManager';

const RiskStepsContainer: React.FC<RiskStepsViewProps> = ({ 
  flatItems, 
  riskGroupId, 
  isDataLoaded = false,
  onFlatItemUpdate: _onFlatItemUpdate, 
  selectedItem: _selectedItem, 
  onItemSelect: _onItemSelect, 
  onDataUpdate,
  rtUpdateEnabled: _rtUpdateEnabled = true
}) => {
  // Core state
  const [data, setData] = useState<RiskStepNode[]>([]);
  
  // data가 유효한지 확인하는 헬퍼 함수
  const isValidData = (data: any): data is RiskStepNode[] => {
    return Array.isArray(data) && data.length >= 0;
  };
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [, forceUpdate] = useState(0); // 강제 리렌더링용
  
  // AI 모달 상태
  const [showAIRecommendationModal, setShowAIRecommendationModal] = useState(false);
  


  // Manager instances
  const [treeDataManager] = useRiskStepTreeDataManager(riskGroupId || null, (event) => {
    console.log('Tree data changed:', event);
    if (onDataUpdate) {
      onDataUpdate();
    }
  });

  const [searchManager] = useRiskStepSearchManager((searchState) => {
    console.log('Search state changed:', searchState);
  });



  const editManagerCallbacks: EditManagerCallbacks = {
    onNodeCreate: (nodeId: string, finalTitle: string) => {
      console.log('? onNodeCreate 시작:', nodeId, finalTitle);
      
      // 임시 노드를 실제 노드로 변환
      const updateNodeInTree = (nodes: RiskStepNode[]): RiskStepNode[] => {
        return nodes.map(node => {
          if (node.id === nodeId) {
            // 실제 ID 생성
            const realId = node.isFolder ? 
              generateStepGroupId() : 
              generateStepId(riskGroupId!);
            
            console.log('? ID 변환:', nodeId, '->', realId);
            
            const updatedNode = {
              ...node,
              id: realId,
              name: finalTitle,
              newContent: undefined // newContent 플래그 제거
            };
            
            // FlatItem으로 저장
            console.log('? FlatItem 저장 시작:', realId);
            const saved = treeDataManager.updateNode(realId, updatedNode);
            console.log('? FlatItem 저장 결과:', saved);
            
            return updatedNode;
          } else if (node.children) {
            return {
              ...node,
              children: updateNodeInTree(node.children)
            };
          }
          return node;
        });
      };
      
      const updatedData = updateNodeInTree(data);
      const numberedData = treeDataManager.assignAutoNumbers(updatedData);
      setData(numberedData);
      
      console.log('? 전체 트리 데이터 저장 시작');
      const saveResult = treeDataManager.saveTreeData(numberedData);
      console.log('? 전체 트리 데이터 저장 결과:', saveResult);
      
      // 새로운 노드 추가 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('? 상위 컴포넌트 업데이트 호출');
          onDataUpdate();
        }, 100);
      }
    },
    onNodeUpdate: (nodeId: string, newName: string) => {
      console.log('? onNodeUpdate 시작:', nodeId, newName);
      
      // 노드 이름 업데이트
      const updateNodeName = (nodes: RiskStepNode[]): RiskStepNode[] => {
        return nodes.map(node => {
          if (node.id === nodeId) {
            // 자동 부여된 번호 부분 추출
            const autoNumberMatch = node.name.match(/^(\d+(?:\.\d+)*)\s*-\s*/);
            const numberPart = autoNumberMatch ? autoNumberMatch[0] : '';
            const cleanValue = newName.trim() || 'Untitled';
            const updatedName = numberPart ? `${numberPart}${cleanValue}` : cleanValue;
            
            console.log('? 노드 이름 업데이트:', node.name, '->', updatedName);
            
            const updatedNode = { ...node, name: updatedName };
            
            // FlatItem 업데이트
            console.log('? FlatItem 업데이트 시작:', nodeId);
            const updateResult = treeDataManager.updateNode(nodeId, { name: updatedName });
            console.log('? FlatItem 업데이트 결과:', updateResult);
            
            return updatedNode;
          } else if (node.children) {
            return { ...node, children: updateNodeName(node.children) };
          }
          return node;
        });
      };

      const updatedData = updateNodeName(data);
      const numberedData = treeDataManager.assignAutoNumbers(updatedData);
      setData(numberedData);
      
      console.log('? 전체 트리 데이터 저장 시작');
      const saveResult = treeDataManager.saveTreeData(numberedData);
      console.log('? 전체 트리 데이터 저장 결과:', saveResult);
      
      // 노드 업데이트 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('? 상위 컴포넌트 업데이트 호출 (업데이트)');
          onDataUpdate();
        }, 100);
      }
    },
    onNodeDelete: (nodeId: string) => {
      console.log('Deleting node:', nodeId);
      
      // RiskStepNode에서 노드 제거
      const deleteNodeFromTree = (nodes: RiskStepNode[]): RiskStepNode[] => {
        return nodes.filter(node => node.id !== nodeId).map(node => ({
          ...node,
          children: node.children ? deleteNodeFromTree(node.children) : []
        }));
      };
      
      // FlatItem에서도 삭제 (자식 노드들도 재귀적으로 삭제)
      deleteFlatItem(nodeId);
      
      const newData = deleteNodeFromTree(data);
      const numberedData = treeDataManager.assignAutoNumbers(newData);
      setData(numberedData);
      treeDataManager.saveTreeData(numberedData);
      
      // 삭제 이벤트 발생 (Flow Visualization에 즉시 반영)
      window.dispatchEvent(new CustomEvent('flatItemDeleted', {
        detail: {
          deletedItemId: nodeId,
          riskGroupId: riskGroupId
        }
      }));
      
      // 🎯 삭제 후 데이터 다시 로드하여 UI에 반영
      if (riskGroupId) {
        const items = getFlatItemsForRiskGroup(riskGroupId);
        const consistentFlatItems = applyConsistentPrefixToFlatItems(items);
        const treeData = treeDataManager.convertFlatItemsToTreeData(consistentFlatItems);
        setData(treeData);
      }
      
      // ? 노드 삭제 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('? 상위 컴포넌트 업데이트 호출 (삭제)');
          onDataUpdate();
        }, 100);
      }
    },
    onShowToast: (message: string, type: 'success' | 'warning' | 'info' | 'error') => {
      console.log(`Toast [${type}]:`, message);
      if (customTreeViewRef.current) {
        customTreeViewRef.current.showSuccessToast(message, type);
      }
    }
  };

  // EditManager를 useRef로 생성
  const editManagerRef = useRef<RiskStepEditManager | null>(null);
  if (!editManagerRef.current) {
    console.log('? EditManager 생성 중...');
    editManagerRef.current = new RiskStepEditManager(editManagerCallbacks);
    console.log('? EditManager 생성 완료 (콜백 없이)');
  }
  const editManager = editManagerRef.current;

  // 매번 최신 콜백들을 설정
  useEffect(() => {
    console.log('? editManager 콜백들 재설정 중...');
    
    // callbacks 업데이트
    editManager.setCallbacks(editManagerCallbacks);
    
    // onStateChange 콜백 업데이트
    editManager.setOnStateChange(() => {
      console.log('? Edit state changed - 강제 리렌더링 트리거');
      console.log('? onStateChange 콜백이 실행됨!');
      
      // ? 강제 리렌더링만 수행 - 확장 상태는 React가 자동으로 유지함
      forceUpdate(prev => prev + 1);
    });
    
    console.log('? editManager 콜백들 재설정 완료');
  }); // 의존성 배열 없이 매번 실행

  // Refs
  const customTreeViewRef = useRef<RiskStepsViewRef>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);


  // Initialize managers
  useEffect(() => {
    treeDataManager.initialize();
    searchManager.initialize();
    editManager.initialize();

    return () => {
      treeDataManager.cleanup();
      searchManager.cleanup();
      editManager.cleanup();
    };
  }, []);

  // Load initial data
  useEffect(() => {
    console.log('🔍 RiskStepsView 데이터 로딩 시작:', { 
      riskGroupId, 
      flatItemsLength: flatItems?.length,
      flatItems: flatItems,
      treeDataManager: !!treeDataManager
    });
    
    if (!riskGroupId) {
      console.log('❌ RiskGroupId가 없어서 빈 배열로 설정');
      setData([]);
      return;
    }

    if (!treeDataManager) {
      console.log('❌ treeDataManager가 초기화되지 않음');
      setData([]);
      return;
    }

    // 🎯 flatItems가 아직 로드되지 않았다면 기다리기
    if (!isDataLoaded || !flatItems || flatItems.length === 0) {
      console.log('⏳ 데이터가 아직 로드되지 않음. 대기 중...', { isDataLoaded, flatItemsLength: flatItems?.length });
      return;
    }

    try {
      console.log('🔍 localStorage에서 데이터 로드 시도...');
      
      const loadResult = treeDataManager.loadTreeData();
      console.log('🔍 loadResult:', loadResult);
      
      if (loadResult.success && loadResult.data && Array.isArray(loadResult.data) && loadResult.data.length > 0) {
        console.log('✅ localStorage에서 데이터 로드 성공:', loadResult.data.length, '개 항목');
        console.log('🔍 로드된 데이터:', loadResult.data);
        
        // 🎯 localStorage 데이터에도 접두사 일관성 적용
        console.log('🔧 localStorage 데이터에 접두사 일관성 적용 시작...');
        try {
          // TreeData를 FlatItems로 변환
          const flatItemsFromTree = treeDataManager.convertTreeDataToFlatItems(loadResult.data);
          console.log('🔧 TreeData → FlatItems 변환 완료:', flatItemsFromTree.length, '개 항목');
          
          // 접두사 일관성 적용
          const consistentFlatItems = applyConsistentPrefixToFlatItems(flatItemsFromTree);
          console.log('✅ localStorage 데이터 접두사 일관성 적용 완료:', consistentFlatItems.length, '개 항목');
          
          // 다시 TreeData로 변환
          const conversionResult = treeDataManager.convertFlatItemsToTreeData(consistentFlatItems);
          if (conversionResult.success && conversionResult.data) {
            console.log('✅ 일관성 적용된 TreeData 변환 완료:', conversionResult.data.length, '개 항목');
            setData(conversionResult.data);
            treeDataManager.saveTreeData(conversionResult.data);
          } else {
            console.warn('❌ TreeData 변환 실패, 원본 데이터 사용');
            setData(loadResult.data);
          }
        } catch (error) {
          console.error('❌ localStorage 데이터 접두사 일관성 적용 실패:', error);
          setData(loadResult.data);
        }
      } else {
        console.log('🔍 flatItems에서 데이터 변환 시도...');
        console.log('🔍 flatItems 데이터:', flatItems);
        
        // 🎯 접두사 일관성 적용
        console.log('🔧 접두사 일관성 적용 시작...', { flatItemsLength: flatItems.length });
        console.log('🔧 원본 flatItems:', flatItems);
        
        let consistentFlatItems;
        try {
          consistentFlatItems = applyConsistentPrefixToFlatItems(flatItems);
          console.log('✅ 접두사 일관성 적용 완료:', consistentFlatItems.length, '개 항목');
          console.log('🔍 일관성 적용된 데이터:', consistentFlatItems);
        } catch (error) {
          console.error('❌ 접두사 일관성 적용 실패:', error);
          console.log('🔧 원본 flatItems로 계속 진행:', flatItems);
          consistentFlatItems = flatItems; // fallback to original
        }
        
        // Use consistent flatItems
        const conversionResult = treeDataManager.convertFlatItemsToTreeData(consistentFlatItems);
        console.log('🔍 TreeData 변환 결과:', conversionResult);
        
        if (conversionResult.success && conversionResult.data && Array.isArray(conversionResult.data)) {
          console.log('✅ flatItems에서 데이터 변환 성공:', conversionResult.data.length, '개 항목');
          console.log('🔍 변환된 TreeData:', conversionResult.data);
          // 🎯 assignAutoNumbers 호출 제거 - 접두사 일관성만 적용
          console.log('✅ 접두사 일관성 적용 완료 - assignAutoNumbers 생략');
          setData(conversionResult.data);
          treeDataManager.saveTreeData(conversionResult.data);
        } else {
          console.warn('❌ 데이터 변환 실패 또는 유효하지 않은 데이터:', conversionResult);
          setData([]);
        }
      }
    } catch (error) {
      console.error('❌ 데이터 로딩 중 오류 발생:', error);
      setData([]);
    }
  }, [riskGroupId, flatItems, treeDataManager, isDataLoaded]);

  // ✅ 개선: 로컬 상태로 검색 상태 관리 (리렌더링 보장)
  const [localSearchTerm, setLocalSearchTerm] = useState('');
  const [localIsSearchExpanded, setLocalIsSearchExpanded] = useState(false);
  const [localIsSearching, setLocalIsSearching] = useState(false);
  
  // searchManager의 상태를 로컬 상태와 동기화
  useEffect(() => {
    setLocalSearchTerm(searchManager.getSearchTerm());
    setLocalIsSearchExpanded(searchManager.isSearchExpanded());
    setLocalIsSearching(searchManager.isSearchActive());
  }, [searchManager]);
  
  // 로컬 상태를 사용
  const searchTerm = localSearchTerm;
  const isSearchExpanded = localIsSearchExpanded;
  const isSearching = localIsSearching;
  
  const editingState = editManager.getEditingState();
  const popupState = editManager.getPopupState();

  // ? 상태 변경 로깅
  useEffect(() => {
    console.log('? Manager states updated:', {
      searchTerm,
      isSearchExpanded,
      isSearching,
      editingState,
      popupState
    });
  }, [searchTerm, isSearchExpanded, isSearching, editingState, popupState]);

  // ✅ 개선: useMemo 사용으로 불필요한 재계산 방지
  const filteredData = useMemo(() => {
    if (!isValidData(data)) {
      console.warn('data가 유효하지 않습니다:', data);
      return [];
    }
    
    console.log('? 필터링 실행:', { 
      dataLength: data.length, 
      searchTerm: searchTerm,
      isSearching: isSearching 
    });
    
    if (!searchTerm) {
      console.log('? 검색어 없음 - 원본 데이터 반환');
      return data;
    }
    
    const filtered = searchManager.filterNodes(data);
    console.log('? 필터링 결과:', { 
      filteredLength: filtered.length
    });
    
    return filtered;
  }, [data, searchTerm, isSearching]);

  // ✅ 개선: 단순화된 검색 확장 상태 처리
  useEffect(() => {
    // data가 유효하지 않으면 실행하지 않음
    if (!isValidData(data)) {
      return;
    }
    
    console.log('? 검색 확장 상태 변경 처리:', {
      term: searchTerm,
      isSearching: isSearching,
      dataLength: data.length
    });
    
    if (searchTerm && isSearching) {
      // 🎯 검색 중: 검색 결과를 보여주기 위해 필요한 폴더들만 확장
      const searchExpandedIds = searchManager.getExpandedIdsForSearch(data);
      console.log('? 검색을 위해 확장할 폴더들:', Array.from(searchExpandedIds));
      setExpandedIds(searchExpandedIds);
    } else if (!searchTerm && !isSearching) {
      // 🎯 검색 종료: 원래 확장 상태로 복원 (편집 중인 노드 부모만 유지)
      const originalExpandedIds = searchManager.getOriginalExpandedIds();
      
      // 편집 중인 노드의 부모 폴더들만 추가로 유지
      const editingNodeParentIds = new Set<string>();
      if (editingState.editingNodeId) {
        const findParentIds = (nodes: RiskStepNode[], targetId: string, parentIds: string[] = []): string[] => {
          // nodes가 유효하지 않으면 빈 배열 반환
          if (!isValidData(nodes)) {
            return [];
          }
          
          for (const node of nodes) {
            if (node.id === targetId) {
              return parentIds;
            }
            if (node.children) {
              const found = findParentIds(node.children, targetId, [...parentIds, node.id]);
              if (found.length > 0) return found;
            }
          }
          return [];
        };
        
        const parentIds = findParentIds(isValidData(data) ? data : [], editingState.editingNodeId);
        parentIds.forEach(id => editingNodeParentIds.add(id));
      }
      
      // 원래 상태 + 편집 중인 노드의 부모 폴더들만 유지
      const finalExpandedIds = new Set([
        ...originalExpandedIds,
        ...editingNodeParentIds
      ]);
      
      console.log('? 검색 종료 - 원래 상태로 복원 (편집 중인 노드 부모만 유지):', Array.from(finalExpandedIds));
      setExpandedIds(finalExpandedIds);
    }
  }, [searchTerm, isSearching, data, editingState.editingNodeId]);

  // Handle clicks outside editing mode
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // 편집 모드 외부 클릭 처리
      if (editingState.editingNodeId && !popupState.showNewContentConfirm && !popupState.showDeleteConfirm) {
        // 편집 중인 노드의 input 요소를 찾기
        const editingInput = document.querySelector(`[data-editing-node-id="${editingState.editingNodeId}"]`);
        
        // 편집 중인 input 요소 외부를 클릭한 경우
        if (editingInput && !editingInput.contains(target)) {
          console.log('?? 편집 모드 외부 클릭 감지 - 편집 취소');
          const currentNode = findNodeInData(data, editingState.editingNodeId);
          if (currentNode) {
            editManager.cancelEdit(currentNode);
          }
        }
      }
    };

    // 편집 모드가 활성화되어 있을 때만 이벤트 리스너 추가
    if (editingState.editingNodeId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [editingState.editingNodeId, popupState.showNewContentConfirm, popupState.showDeleteConfirm, data]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isSearchExpanded && !popupState.showNewContentConfirm && !popupState.showDeleteConfirm) {
        return; // Let search field handle it
      }

      const isAnyPopupOpen = popupState.showNewContentConfirm || popupState.showDeleteConfirm;
      if (isAnyPopupOpen) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      // Enter key to start editing
      if (event.key === 'Enter' && selectedNodeId && !editingState.editingNodeId && !editingState.editingFMEANodeId) {
        event.preventDefault();
        const selectedNode = findNodeInData(data, selectedNodeId);
        if (selectedNode) {
          editManager.startEdit(selectedNodeId, selectedNode.name);
        }
      }

      // Enter key to confirm edit
      if (event.key === 'Enter' && editingState.editingNodeId) {
        if (event.isComposing) return;
        event.preventDefault();
        const currentNode = findNodeInData(data, editingState.editingNodeId);
        if (currentNode) {
          editManager.confirmEdit(currentNode, editingState.editingValue);
        }
      }

      // Escape key handling
      if (event.key === 'Escape') {
        if (editingState.editingNodeId) {
          const currentNode = findNodeInData(data, editingState.editingNodeId);
          if (currentNode) {
            editManager.cancelEdit(currentNode);
          }
        } else if (popupState.showFailureModeInfo) {
          editManager.toggleFailureModeInfo(null);
        } else if (editingState.editingFMEANodeId) {
          editManager.cancelFMEAEdit();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    isSearchExpanded,
    selectedNodeId,
    editingState.editingNodeId,
    editingState.editingFMEANodeId,
    popupState.showFailureModeInfo,
    popupState.showNewContentConfirm,
    popupState.showDeleteConfirm,
    data
  ]);

  // Helper functions
  const findNodeInData = (nodes: RiskStepNode[], nodeId: string): RiskStepNode | null => {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = findNodeInData(node.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  };

  const handleSearchTermChange = (term: string) => {
    console.log('? 검색어 변경:', term);
    
    // 검색 시작 시 현재 확장 상태 저장
    if (!isSearching && term) {
      console.log('? 검색 시작 - 현재 확장 상태 저장:', expandedIds);
      searchManager.setOriginalExpandedIds(expandedIds);
    }
    
    // 검색어 설정
    searchManager.setSearchTerm(term);
    
    // 🎯 로컬 상태 즉시 업데이트 (UI 반응성 향상)
    setLocalSearchTerm(term);
    setLocalIsSearching(term !== '');
  };

  const handleNodeMove = (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => {
    const result = treeDataManager.moveNode(draggedId, targetId, position, data);
    if (result.success && result.updatedData) {
      setData(result.updatedData);
      
      // ? 드래그&드롭 후 상위 컴포넌트에 데이터 변경 알림
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('? 드래그&드롭 완료 - 상위 컴포넌트 업데이트 호출');
          onDataUpdate();
        }, 100);
      }
    }
  };



  // 🎯 데이터 로딩 중일 때 로딩 상태 표시
  if (!isDataLoaded) {
    return (
      <div className="bg-slate-800 rounded-lg shadow-sm border border-slate-700 overflow-hidden h-full flex flex-col">
        {/* Unified Header */}
        <div className="px-4 py-3 border-b border-slate-700 bg-slate-800 flex-shrink-0">
          <div className="flex items-center justify-between">
            {/* Left side - Title and Add button */}
            <div className="flex items-center space-x-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center">
                  <FiFolder className="w-4 h-4 mr-2 text-blue-400" />
                  Process Steps
                </h3>
                <p className="text-xs text-slate-400 mt-1">프로세스 단계별 구조 및 관리</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Loading state content */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-slate-300 py-8">
            <div className="mb-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400 mx-auto"></div>
            </div>
            <p className="text-slate-300">데이터를 로딩 중입니다...</p>
          </div>
        </div>
      </div>
    );
  }

  // Render empty state
  if (!data || data.length === 0) {
    return (
      <div className="bg-slate-800 rounded-lg shadow-sm border border-slate-700 overflow-hidden h-full flex flex-col">
        {/* Unified Header */}
        <div className="px-4 py-3 border-b border-slate-700 bg-slate-800 flex-shrink-0">
          <div className="flex items-center justify-between">
            {/* Left side - Title and Add button */}
            <div className="flex items-center space-x-4">
              <div>
                <h3 className="text-base font-semibold text-slate-100 flex items-center">
                  <FiFolder className="w-4 h-4 mr-2 text-blue-400" />
                  Process Steps
                </h3>
                <p className="text-xs text-slate-400 mt-1">프로세스 단계별 구조 및 관리</p>
              </div>
              
              {/* Add Major Process button */}
              <button
                onClick={() => {
                  if (!riskGroupId) return;
                  const newNode = treeDataManager.createNode(null, true, '');
                  setData([newNode]);
                }}
                className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors flex items-center space-x-1"
                title="새 Major Process 추가"
              >
                <span>+</span>
                <span>Major Process</span>
              </button>
              
              {/* AI Prediction button */}
              <button
                onClick={() => {
                  setShowAIRecommendationModal(true);
                }}
                className="px-3 py-1.5 bg-blue-700 text-white text-sm rounded hover:bg-blue-800 transition-colors flex items-center space-x-1"
                title="AI 예측 분석"
              >
                <span>AI Prediction</span>
              </button>
            </div>
            
            {/* Right side buttons */}
            <div className="flex items-center space-x-3">
              {/* Search box */}
              <div className="flex items-center">
                {isSearchExpanded && (
                  <div className="flex items-center mr-2 animate-in slide-in-from-right-5 duration-200">
                    <div className="relative">
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => {
                          console.log('? 입력값 변경:', e.target.value);
                          handleSearchTermChange(e.target.value);
                        }}
                        onKeyDown={(e) => {
                          console.log('? 키 입력:', e.key);
                          
                          if (e.nativeEvent.isComposing) return;
                          
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('? ESC 키 - 검색 닫기');
                            searchManager.toggleSearchExpanded();
                          } else if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('? Enter 키 - 검색 필드 포커스 해제');
                            if (searchInputRef.current) {
                              searchInputRef.current.blur();
                            }
                          }
                        }}
                        onBlur={() => {
                          console.log('? 검색 필드 포커스 해제');
                        }}
                        onFocus={() => {
                          console.log('? 검색필드 포커스');
                        }}
                        className="w-64 px-3 py-1.5 pr-8 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                        autoComplete="off"
                        spellCheck="false"
                      />
                      <button
                        onClick={() => {
                          searchManager.toggleSearchExpanded();
                          
                          // 🎯 로컬 상태 즉시 업데이트 (UI 반응성 향상)
                          setLocalIsSearchExpanded(false);
                        }}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <FiX className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
                
                {!isSearchExpanded && (
                  <button
                    onClick={() => searchManager.toggleSearchExpanded()}
                    className="p-1.5 text-slate-400 hover:text-slate-300 transition-colors"
                    title="검색"
                  >
                    <FiSearch className="w-4 h-4" />
                  </button>
                )}
              </div>
              

            </div>
          </div>
        </div>
        
        {/* Empty state content */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-slate-300 py-8">
            <div className="mb-4">
              <span className="text-4xl text-slate-400">?</span>
            </div>
            <p className="mb-4 text-slate-300">아직 항목이 없습니다.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg shadow-sm border border-slate-700 overflow-hidden h-full flex flex-col">
      {/* Unified Header */}
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-800 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Left side - Title and Add button */}
          <div className="flex items-center space-x-4">
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center">
                <FiFolder className="w-4 h-4 mr-2 text-blue-400" />
                Process Steps
              </h3>
              <p className="text-xs text-slate-400 mt-1">프로세스 단계별 구조 및 관리</p>
            </div>
            
            {/* Add Major Process button */}
            <button
              onClick={() => {
                if (!riskGroupId) return;
                const newNode = treeDataManager.createNode(null, true, '');
                const newData = [...data, newNode];
                setData(newData);
                setTimeout(() => {
                  editManager.startEdit(newNode.id, newNode.name);
                  setSelectedNodeId(newNode.id);
                }, 100);
              }}
              className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors flex items-center space-x-1"
              title="새 Major Process 추가"
            >
              <span>+</span>
              <span>Major Process</span>
            </button>
            
            {/* AI Prediction button */}
            <button
              onClick={() => {
                setShowAIRecommendationModal(true);
              }}
              className="px-3 py-1.5 bg-blue-700 text-white text-sm rounded hover:bg-blue-800 transition-colors flex items-center space-x-1"
              title="AI 예측 분석"
            >
              <span>AI Prediction</span>
            </button>
          </div>
          
          {/* Right side buttons */}
          <div className="flex items-center space-x-3">
            {/* Search box */}
            <div className="flex items-center">
              {isSearchExpanded && (
                <div className="flex items-center mr-2 animate-in slide-in-from-right-5 duration-200">
                  <div className="relative">
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search..."
                      value={searchTerm}
                      onChange={(e) => {
                        console.log('? 입력값 변경:', e.target.value);
                        handleSearchTermChange(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        console.log('? 키 입력:', e.key);
                        
                        if (e.nativeEvent.isComposing) return;
                        
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('? ESC 키 - 검색 닫기');
                          searchManager.toggleSearchExpanded();
                          
                          // 🎯 로컬 상태 즉시 업데이트 (UI 반응성 향상)
                          setLocalIsSearchExpanded(false);
                        } else if (e.key === 'Enter') {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('? Enter 키 - 검색 필드 포커스 해제');
                          if (searchInputRef.current) {
                            searchInputRef.current.blur();
                          }
                        }
                      }}
                      onBlur={() => {
                        console.log('? 검색 필드 포커스 해제');
                      }}
                      onFocus={() => {
                        console.log('? 검색 필드 포커스');
                      }}
                      className="w-64 px-3 py-1.5 pr-8 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                      autoComplete="off"
                      spellCheck="false"
                    />
                    
                    {/* Clear button */}
                    {searchTerm && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSearchTermChange('');
                        }}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        title="검색어 지우기"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              {/* Search toggle button */}
              <button
                onClick={() => {
                  console.log('? 검색 토글 버튼 클릭:', {
                    현재상태: isSearchExpanded,
                    새상태: !isSearchExpanded
                  });
                  
                  searchManager.toggleSearchExpanded();
                  
                  // 🎯 로컬 상태 즉시 업데이트 (UI 반응성 향상)
                  setLocalIsSearchExpanded(!isSearchExpanded);
                  
                  // 검색이 열릴 때 포커스 설정
                  if (!isSearchExpanded) {
                    setTimeout(() => {
                      if (searchInputRef.current) {
                        console.log('? 검색 필드에 포커스 설정');
                        searchInputRef.current.focus();
                      }
                    }, 100);
                  }
                }}
                className={`relative p-2 rounded-md transition-all duration-200 flex items-center justify-center ${
                  isSearchExpanded 
                    ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={isSearchExpanded ? "검색 닫기" : "검색"}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.35-4.35"></path>
                </svg>
                
                {/* Search active indicator */}
                {searchTerm && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
              </button>
            </div>

            
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col h-0">
        {searchTerm && filteredData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
            <div className="mb-4">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-100 mb-2">검색 결과 없음</h3>
            <p className="text-center text-slate-300 mb-4">
              "<span className="font-semibold text-slate-100">{searchTerm}</span>"과(와) 일치하는 항목을 찾을 수 없습니다.
            </p>
            <button
              onClick={() => {
                console.log('? 검색 초기화 버튼 클릭');
                handleSearchTermChange('');
                // 🎯 강제 리렌더링 제거 - React의 자연스러운 상태 업데이트 사용
                // forceUpdate(prev => prev + 1);
              }}
              className="mt-6 px-4 py-2 text-sm bg-slate-600 text-slate-200 rounded-md hover:bg-slate-500 transition-colors"
            >
              검색 초기화
            </button>
          </div>
        ) : (
          // 트리 뷰를 감싸는 스크롤 컨테이너 추가
          <div className="h-full overflow-y-auto">
            <RiskStepsView
              ref={customTreeViewRef}
              data={filteredData}
              selectedNodeId={selectedNodeId}
              editingNodeId={editingState.editingNodeId}
              editingFmeaNodeId={editingState.editingFMEANodeId}
              editingValue={editingState.editingValue}
              expandedIds={expandedIds}
              
              isPopupOpen={popupState.showDeleteConfirm || popupState.showNewContentConfirm}
              searchTerm={searchTerm}
              isSearchMode={searchManager.isSearchActive()}
              onNavigateToNode={(nodeId: string) => {
                if (!isValidData(data)) {
                  console.warn('data가 유효하지 않아서 네비게이션을 수행할 수 없습니다');
                  return;
                }
                const result = searchManager.navigateToNode(nodeId, data);
                if (result.success) {
                  const newExpandedIds = new Set([...searchManager.getOriginalExpandedIds(), ...result.parentIds]);
                  setExpandedIds(newExpandedIds);
                  setSelectedNodeId(nodeId);
                }
              }}
              onNodeClick={(node: RiskStepNode) => {
                setSelectedNodeId(node.id);
                if (!(node as any).isFolder) {
                  // FMEA 데이터가 있는지 확인하고 Modal 열기
                  const fmeaData = getFMEAItemById(node.id);
                  if (fmeaData) {
                    editManager.toggleFailureModeInfo(node.id);
                  }
                }
              }}
              onNodeEdit={(nodeId: string, newName: string) => {
                console.log('? onNodeEdit 호출:', nodeId, newName);
                
                // 빈 문자열은 취소 신호
                if (newName === '') {
                  const currentNode = findNodeInData(data, nodeId);
                  if (currentNode) {
                    console.log('? 편집 취소 신호 감지');
                    editManager.cancelEdit(currentNode);
                  }
                  return;
                }
                
                const currentNode = findNodeInData(data, nodeId);
                if (currentNode) {
                  console.log('? 편집 확정 처리:', (currentNode as any).name, '->', newName);
                  editManager.confirmEdit(currentNode, newName);
                } else {
                  console.error('? 노드를 찾을 수 없음:', nodeId);
                }
              }}
              onNodeDelete={(nodeId: string) => {
                const nodeToDelete = findNodeInData(data, nodeId);
                if (nodeToDelete) {
                  editManager.showDeleteConfirmation(nodeId, (nodeToDelete as any).name);
                }
              }}
              onNodeAdd={(parentId: string, isFolder: boolean) => {
                const newNode = treeDataManager.createNode(parentId, isFolder, '');
                
                // 트리에 노드 추가
                const addNodeToTree = (nodes: RiskStepNode[]): RiskStepNode[] => {
                  if (parentId === 'root' || parentId === null) {
                    return [...nodes, newNode];
                  }
                  
                  return nodes.map(node => {
                    if (node.id === parentId) {
                      return {
                        ...node,
                        children: [...(node.children || []), newNode]
                      };
                    } else if (node.children) {
                      return {
                        ...node,
                        children: addNodeToTree(node.children)
                      };
                    }
                    return node;
                  });
                };

                const newData = addNodeToTree(data);
                
                // ? 부모 폴더 확장을 먼저 처리 (이미 확장된 경우 중복 처리 방지)
                if (parentId && parentId !== 'root') {
                  setExpandedIds(prev => {
                    // 이미 확장된 폴더인지 확인
                    if (prev.has(parentId)) {
                      console.log('? 부모 폴더가 이미 확장되어 있음:', parentId);
                      return prev; // 변경 없이 반환
                    }
                    console.log('? 부모 폴더 확장:', parentId);
                    return new Set([...prev, parentId]);
                  });
                }
                
                // ? 데이터 업데이트를 확장 상태 업데이트 후에 처리
                setData(newData);
                
                // ? 편집 모드로 진입 (타이밍 조정)
                setTimeout(() => {
                  editManager.startEdit(newNode.id, (newNode as any).name);
                  setSelectedNodeId(newNode.id);
                }, 50); // 100ms에서 50ms로 단축
              }}
              onNodeMove={handleNodeMove}
              onFmeaEdit={(nodeId: string, fmeaData: any) => {
                editManager.completeFMEAEdit(nodeId, fmeaData);
              }}
              onFmeaEditStart={(nodeId: string) => {
                editManager.startFMEAEdit(nodeId);
              }}
              onFmeaEditCancel={() => {
                editManager.cancelFMEAEdit();
              }}
              onToggleExpand={(nodeId: string) => {
                setExpandedIds(prev => {
                  const newSet = new Set(prev);
                  if (newSet.has(nodeId)) {
                    newSet.delete(nodeId);
                  } else {
                    newSet.add(nodeId);
                  }
                  return newSet;
                });
              }}
            />
          </div>
        )}
      </div>

      {/* Delete Confirmation Popup */}
      {popupState.showDeleteConfirm && popupState.nodeToDelete && (
        <DeleteConfirmModal
          isOpen={true}
          onConfirm={() => editManager.confirmDelete()}
          onCancel={() => editManager.cancelDelete()}
          itemName={popupState.nodeToDelete.name}
          title="Delete Item"
        />
      )}

      {/* New Content Confirmation Popup */}
      {(() => {
        console.log('? 팝업 렌더링 체크:');
        console.log('? showNewContentConfirm:', popupState.showNewContentConfirm);
        console.log('? pendingNewContent:', popupState.pendingNewContent);
        console.log('? 전체 popupState:', popupState);
        
        return popupState.showNewContentConfirm && popupState.pendingNewContent;
      })() && popupState.pendingNewContent && (
        <>
          {/* 새로운 노드 생성인 경우 - CreateConfirmModal 사용 */}
          {popupState.pendingNewContent.isNewContent && (
            <CreateConfirmModal
              isOpen={true}
              onConfirm={() => editManager.confirmNewContent()}
              onCancel={() => editManager.cancelNewContent()}
              itemName={popupState.pendingNewContent.title}
              isCancelMode={popupState.pendingNewContent.isEmpty}
              title="Create Item"
            />
          )}
          
          {/* 기존 노드 수정인 경우 - UpdateConfirmModal 사용 */}
          {!popupState.pendingNewContent.isNewContent && (
            <UpdateConfirmModal
              isOpen={true}
              onConfirm={() => editManager.confirmNewContent()}
              onCancel={() => editManager.cancelNewContent()}
              originalValue={popupState.pendingNewContent.originalTitle || popupState.pendingNewContent.title}
              newValue={popupState.pendingNewContent.title}
              title="Update Item"
            />
          )}
        </>
      )}

      {/* AI Major Process Modal */}
      {showAIRecommendationModal && (
        <MajorProcessModal
          isOpen={showAIRecommendationModal}
          onClose={() => setShowAIRecommendationModal(false)}
          onApply={(newTitle: string) => {
            if (!riskGroupId) return;
            try {
              // 기존 Major Process들의 최대 번호 찾기
              const existingMajorProcesses = data.filter(item => item.isFolder && !item.parentId);
              const maxNumber = existingMajorProcesses.reduce((max, item) => {
                const match = item.name.match(/^(\d+)\s*-\s*/);
                if (match) {
                  const num = parseInt(match[1], 10);
                  return Math.max(max, num);
                }
                return max;
              }, 0);
              
              // 다음 번호로 접두사 생성
              const nextNumber = maxNumber + 1;
              const prefixedTitle = `${nextNumber} - ${newTitle}`;
              
              // 새 Major Process 추가 (level 0, isFolder: true)
              addFlatItem(
                riskGroupId,
                null, // parentId는 null (최상위)
                prefixedTitle,
                true // isFolder
              );
              
              console.log('새 Major Process 추가됨:', prefixedTitle);
              
              // 즉시 UI 업데이트를 위한 이벤트 발생
              window.dispatchEvent(new CustomEvent('flatItemAdded', {
                detail: {
                  newItem: {
                    id: `temp_${Date.now()}`,
                    name: prefixedTitle,
                    isFolder: true,
                    parentId: null
                  },
                  parentId: null
                }
              }));
              
              // 데이터 다시 로드하여 UI에 반영
              if (riskGroupId) {
                const items = getFlatItemsForRiskGroup(riskGroupId);
                const consistentFlatItems = applyConsistentPrefixToFlatItems(items);
                const treeData = treeDataManager.convertFlatItemsToTreeData(consistentFlatItems);
                setData(treeData);
              }
              
              if (onDataUpdate) {
                onDataUpdate();
              }
            } catch (error) {
              console.error('Major Process 추가 실패:', error);
            }
          }}
          riskGroupId={riskGroupId || 0}
        />
      )}
    </div>
  );
};

export default RiskStepsContainer;

