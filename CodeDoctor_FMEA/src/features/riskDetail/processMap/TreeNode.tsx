import React, { useEffect, useRef, useState } from 'react';
import { FiCpu } from 'react-icons/fi';
import type { TreeNodeData } from '../../../entities/risk/model';
import AIAssistStepModal from '../../../shared/ui/AIAssistStepModal';
import { addFlatItem, updateFlatItem, getFlatItemsForRisk } from '../../../entities/risk/api';
import type { AIPredictionResult } from '../../../entities/risk/model';

export interface TreeNodeProps {
  node: TreeNodeData;
  level: number;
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
  isExpanded: boolean;
  onToggleExpand?: (nodeId: string) => void;
  expandedIds?: Set<string>;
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

const TreeNode: React.FC<TreeNodeProps> = ({
  node,
  level,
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
  isExpanded,
  onToggleExpand,
  expandedIds,
  isPopupOpen = false,
  searchTerm = '',
  isSearchMode = false,
  onNavigateToNode,
  onSuggestTitleForNode,
  onOpenAISuggestion,
  onAfterApply
}) => {
  const [editValue, setEditValue] = useState(editingValue || node.name);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [dragPosition, setDragPosition] = useState<'before' | 'after' | 'inside' | null>(null);
  
  // 🎯 AI Step Assistant 모달 상태
  const [aiStepModalOpen, setAiStepModalOpen] = useState(false);

  const nodeRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [textHeight, setTextHeight] = useState(0);
  
  // 🎯 드래그 지연 관련 상태
  const [isDragEnabled, setIsDragEnabled] = useState(false);
  const [mouseDownTime, setMouseDownTime] = useState<number | null>(null);
  const dragTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // 🎯 Esc 키 처리 플래그 추가
  const [isEscPressed, setIsEscPressed] = useState(false);

  const isEditing = editingNodeId === node.id;
  const isSelected = selectedNodeId === node.id;
  
  // 🎯 AI Step Assistant 모달 콜백 함수들
  const handleApplyStepTitle = (suggestedTitle: string) => {
    try {
      // 기존 제목의 접두사 유지 (예: "1.1 - ")
      const prefixMatch = node.name.match(/^(\d+(?:\.\d+)*)\s*-\s*/);
      const prefix = prefixMatch ? prefixMatch[0] : '';
      const newFullTitle = `${prefix}${suggestedTitle}`;
      
      console.log('🎯 Step 제목 변경:', {
        old: node.name,
        new: newFullTitle,
        prefix: prefix
      });
      
      // FlatItem 업데이트
      updateFlatItem(node.id, { 
        name: newFullTitle, 
        updatedAt: new Date().toISOString() 
      });
      
      // 부모에게 데이터 업데이트 알림
      if (onNodeEdit) {
        onNodeEdit(node.id, newFullTitle);
      }
      
      setAiStepModalOpen(false);
    } catch (error) {
      console.error('Step 제목 변경 실패:', error);
    }
  };

  // 🎯 AI 제안 모달에서 제목 변경 후 부모에게 알림
  const handleAISuggestionApplied = (newTitle: string) => {
    try {
      console.log('🎯 AI 제안 제목 적용됨:', {
        nodeId: node.id,
        oldName: node.name,
        newName: newTitle
      });
      
      // 부모에게 데이터 업데이트 알림
      if (onNodeEdit) {
        onNodeEdit(node.id, newTitle);
      }
    } catch (error) {
      console.error('AI 제안 제목 적용 실패:', error);
    }
  };

  const handleAddFailureMode = (fm: AIPredictionResult) => {
    try {
      // 부모 노드(Step)의 정보 가져오기
      const parentNode = node;
      const parentLevel = parentNode.level || 1;
      
      // 새로운 Failure Mode 노드 생성
      const newFailureMode = addFlatItem(
        node.riskId || 0,
        parentNode.id,
        fm.failureModes || 'New Failure Mode',
        false, // isFolder = false (Failure Mode는 폴더가 아님)
        parentLevel + 1
      );
      
      console.log('🎯 Failure Mode 추가됨:', {
        id: newFailureMode.id,
        name: newFailureMode.name,
        parentId: parentNode.id,
        level: parentLevel + 1
      });
      
      // FMEA 데이터 설정 (필요시)
      // updateFlatItem(newFailureMode.id, {
      //   fmeaData: {
      //     potentialFailureModes: fm.potentialFailureModes || '',
      //     potentialCausesOfFailure: fm.potentialCausesOfFailure || '',
      //     potentialEffectsOfFailure: fm.potentialEffectsOfFailure || '',
      //     avgO: fm.avgO || 1,
      //     avgS: fm.avgS || 1,
      //     avgD: fm.avgD || 1,
      //     avgRPN: (fm.avgO || 1) * (fm.avgS || 1) * (fm.avgD || 1),
      //     rankNumber: 0,
      //     notes: fm.notes || ''
      //   }
      // });
      
      setAiStepModalOpen(false);
    } catch (error) {
      console.error('Failure Mode 추가 실패:', error);
    }
  };

  // 외부에서 전달받은 editingValue가 변경될 때 editValue 업데이트
  useEffect(() => {
    if (isEditing && editingValue !== undefined) {
      setEditValue(editingValue);
    }
  }, [isEditing, editingValue]);

  // 🎯 편집 모드 변경 시 Esc 플래그 리셋
  useEffect(() => {
    if (!isEditing) {
      setIsEscPressed(false);
    }
  }, [isEditing]);

  // 텍스트 높이 측정
  useEffect(() => {
    if (textRef.current) {
      setTextHeight(textRef.current.offsetHeight);
    }
  }, [node.name]);

  // 🎯 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (dragTimeoutRef.current) {
        clearTimeout(dragTimeoutRef.current);
      }
    };
  }, []);

  // 🎯 자동 부여된 번호 형식만 인식하여 제거하는 헬퍼 함수
  const removeAutoGeneratedNumber = (name: string): string => {
    // 자동 부여된 번호 형식들:
    // "1 - Text", "1.1 - Text", "1.2.3 - Text", "10 - Text", "10.20 - Text" 등
    // 패턴: 숫자(점 숫자)* 공백 하이픈 공백
    const autoNumberPattern = /^(\d+(?:\.\d+)*)\s*-\s*/;
    
    if (autoNumberPattern.test(name)) {
      // 자동 부여된 번호 형식인 경우에만 제거
      return name.replace(autoNumberPattern, '').trim();
    }
    
    // 자동 부여된 번호 형식이 아닌 경우 원본 그대로 반환
    // 예: "123Hello", "5번째 단계", "ABC-123" 등은 그대로 유지
    return name;
  };

  // 🎯 검색어 하이라이트 함수
  const highlightSearchTerm = (text: string, searchTerm: string): React.ReactNode => {
    if (!searchTerm || !text) {
      return text;
    }

    const regex = new RegExp(`(${searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, index) => {
      if (regex.test(part)) {
        return (
          <span
            key={index}
            style={{
              backgroundColor: '#fef3c7' // 연한 노란색 배경만 적용
            }}
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const handleEdit = () => {
    if (onNodeEdit) {
      // 🎯 자동 부여된 번호만 제거하고 사용자 입력 숫자는 보존
      const cleanName = removeAutoGeneratedNumber(editValue);
      onNodeEdit(node.id, cleanName);
    }
  };

  // 🎯 마우스 다운 이벤트 핸들러 (드래그 지연 시작)
  const handleMouseDown = () => {
    console.log(`⬇️ 마우스 다운: ${node.name}`);
    const currentTime = Date.now();
    setMouseDownTime(currentTime);
    setIsDragEnabled(false);  

    // 0.4초 후 드래그 활성화
    dragTimeoutRef.current = setTimeout(() => {
      console.log(`✅ 드래그 활성화: ${node.name}`);
      setIsDragEnabled(true);
    }, 400);
  };

  // 🎯 마우스 업 이벤트 핸들러 (드래그 지연 취소)
  const handleMouseUp = () => {
    console.log(`⬆️ 마우스 업: ${node.name}, isDragEnabled: ${isDragEnabled}`);
    setMouseDownTime(null);
    
    // 타이머가 아직 실행 중이면 취소
    if (dragTimeoutRef.current) {
      console.log('🚫 드래그 타이머 취소');
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }
    
    // 드래그가 활성화되지 않은 상태에서 마우스를 뗀 경우
    if (!isDragEnabled) {
      console.log('👆 일반 클릭으로 처리');
      // 일반 클릭으로 처리 (아무것도 하지 않음 - 기존 onClick이 처리)
    }
    
    // 드래그 상태 리셋
    setIsDragEnabled(false);
  };

  // 🎯 마우스 리브 이벤트 핸들러 (마우스가 요소를 벗어날 때)
  const handleMouseLeave = () => {
    if (dragTimeoutRef.current) {
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }
    setMouseDownTime(null);
    setIsDragEnabled(false);
  };

  // 드래그 오버 위치 계산
  const calculateDragPosition = (e: React.DragEvent) => {
    if (!nodeRef.current) return 'inside';
    
    const rect = nodeRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const height = rect.height;
    
    if (node.isFolder) {
      // 폴더인 경우: before(상단 1/4), inside(중간 1/2), after(하단 1/4)
      if (y < height * 0.25) return 'before';
      if (y > height * 0.75) return 'after';
      return 'inside';
    } else {
      // 파일인 경우: before(상단 1/2), after(하단 1/2)
      return y < height * 0.5 ? 'before' : 'after';
    }
  };

  const getIcon = () => {
    if (node.isFolder) {
      return isExpanded ? (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="#FDC400">
          <path d="M1 5.5A.5.5 0 0 1 1.5 5h13a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-7z"/>
          <path d="M2.5 1.5A.5.5 0 0 1 3 1h4l2 2h5.5a.5.5 0 0 1 .5.5v1H2.5v-3z" fill="#FFD43B"/>
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="#FDC400">
          <path d="M1.75 2A.75.75 0 0 0 1 2.75v10.5c0 .414.336.75.75.75h12.5a.75.75 0 0 0 .75-.75v-8.5A.75.75 0 0 0 14.25 4H7.414l-1.167-1.167A.75.75 0 0 0 5.75 2.5H1.75z"/>
        </svg>
      );
    }
    return (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="text-slate-400">
        <path d="M3.5 2A1.5 1.5 0 0 0 2 3.5v9A1.5 1.5 0 0 0 3.5 14h9a1.5 1.5 0 0 0 1.5-1.5V6.621a1.5 1.5 0 0 0-.44-1.06L9.94 1.94A1.5 1.5 0 0 0 8.878 1.5H3.5zM4 4a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 0 1h-2A.5.5 0 0 1 4 4zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 6zm0 2a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5A.5.5 0 0 1 4 8z"/>
      </svg>
    );
  };

  return (
    <>
      <div
        ref={nodeRef}
        draggable={!isEditing} // 🎯 편집 모드일 때는 드래그 비활성화
        className={`
          group relative flex items-center py-1 px-2 hover:bg-slate-700 w-full
          ${isEditing ? 'select-auto' : 'select-none'} // 🎯 편집 모드일 때는 텍스트 선택 허용
          ${isSelected ? 'bg-slate-600 border-l-4 border-blue-500' : ''}
          ${dragOver && dragPosition === 'before' ? 'border-t-4 border-blue-500' : ''}
          ${dragOver && dragPosition === 'after' ? 'border-b-4 border-blue-500' : ''}
          ${dragOver && dragPosition === 'inside' ? 'bg-slate-600 border-2 border-blue-300' : ''}
          ${isDragEnabled && !isEditing ? 'cursor-move bg-slate-600 border-l-2 border-green-400' : 'cursor-pointer'}
          ${mouseDownTime && !isDragEnabled && !isEditing ? 'bg-slate-600' : ''}
        `}
        style={{ 
          paddingLeft: `${level * 24 + 8}px`,
          minHeight: Math.max(28, textHeight + 12) // 🎯 높이 낮춤: 32→28, 패딩 16→12
        }}
        onMouseDown={!isEditing ? handleMouseDown : undefined} // 🎯 편집 모드일 때는 마우스 이벤트 비활성화
        onMouseUp={!isEditing ? handleMouseUp : undefined}
        onMouseLeave={!isEditing ? handleMouseLeave : undefined}
        onClick={() => {
          if (!isEditing && onNodeClick) {
            // 🎯 DB에 저장된 선택된 노드의 모든 정보를 콘솔에 출력
            console.log(`
╔═══════════════════════════════════════════════════════════════════════════════╗
║                             노드 클릭 정보                                       ║
╚═══════════════════════════════════════════════════════════════════════════════╝`);
            
            console.log(`📋 DB 상에 저장된 "${node.name}" 의 정보 :`, {
              id: node.id,
              name: node.name,
              isFolder: node.isFolder,
              level: node.level,
              parentId: node.parentId,
              order: node.order,
              riskId: node.riskId,
              createdAt: node.createdAt,
              updatedAt: node.updatedAt
            });
            
            console.log(`🌳 "${node.name}" 객체의 UI상 정보 :`, node);
            
            if (node.children && node.children.length > 0) {
              console.log('👥 자식 노드들:', node.children.map(child => ({
                id: child.id,
                name: child.name,
                isFolder: child.isFolder
              })));
            }
            
            if (node.fmeaData) {
              console.log('🔬 FMEA 데이터:', {
                potentialFailureModes: node.fmeaData.potentialFailureModes,
                potentialCausesOfFailure: node.fmeaData.potentialCausesOfFailure,
                potentialEffectsOfFailure: node.fmeaData.potentialEffectsOfFailure,
                avgO: node.fmeaData.avgO,
                avgS: node.fmeaData.avgS,
                avgD: node.fmeaData.avgD,
                avgRPN: node.fmeaData.avgRPN,
                rankNumber: node.fmeaData.rankNumber,
                notes: node.fmeaData.notes
              });
            }
            
            console.log(`
╔═══════════════════════════════════════════════════════════════════════════════╗
║                              정보 출력 완료                                      ║
╚═══════════════════════════════════════════════════════════════════════════════╝`);
            
            onNodeClick(node);
          }
          if (node.isFolder && onToggleExpand) {
            onToggleExpand(node.id);
          }

        }}
        onDragStart={!isEditing ? (e) => {
          console.log(`🖱️ 드래그 시작 시도: ${node.name}, isDragEnabled: ${isDragEnabled}`);
          
          // 🎯 드래그가 활성화되지 않은 경우 드래그 시작 방지
          if (!isDragEnabled) {
            console.log('❌ 드래그 비활성화 상태 - 드래그 방지');
            e.preventDefault();
            return;
          }
          
          console.log('✅ 드래그 시작 성공!');
          
          // 🚀 AI 챗봇용 완전한 데이터 전달
          const dragData = {
            type: node.isFolder ? 'majorProcess' : (node.level === 1 ? 'step' : 'failureMode'),
            name: node.name,
            description: node.description || `${node.name}에 대한 상세 정보`,
            id: node.id,
            level: node.level || 1,
            parentId: node.parentId,
            metadata: node.fmeaData ? {
              severity: node.fmeaData.severity,
              occurrence: node.fmeaData.occurrence,
              detection: node.fmeaData.detection,
              rpn: node.fmeaData.rpn
            } : undefined
          };
          
          // JSON 데이터와 텍스트 데이터 모두 전달
          e.dataTransfer.setData('application/json', JSON.stringify(dragData));
          e.dataTransfer.setData('text/plain', node.id);
          e.dataTransfer.effectAllowed = 'move';
          
          console.log('📤 드래그 데이터 전달:', dragData);
        } : undefined} // 🎯 편집 모드일 때는 드래그 시작 비활성화
        onDragOver={!isEditing ? (e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          const position = calculateDragPosition(e);
          setDragPosition(position);
          setDragOver(true);
        } : undefined} // 🎯 편집 모드일 때는 드래그 오버 비활성화
        onDragLeave={!isEditing ? (e) => {
          // 자식 요소로 이동하는 경우가 아닐 때만 드래그 상태 해제
          if (!nodeRef.current?.contains(e.relatedTarget as Node)) {
            setDragOver(false);
            setDragPosition(null);
          }
        } : undefined} // 🎯 편집 모드일 때는 드래그 리브 비활성화
        onDrop={!isEditing ? (e) => {
          e.preventDefault();
          setDragOver(false);
          const draggedId = e.dataTransfer.getData('text/plain');
          
          console.log(`📦 드롭 이벤트: ${draggedId} → ${node.id} (${dragPosition})`);
          
          // 자기 자신에게 드롭하는 경우 무시
          if (draggedId === node.id) {
            console.log('🚫 자기 자신에게 드롭 - 무시');
            setDragPosition(null);
            return;
          }
          
          if (onNodeMove && dragPosition) {
            console.log('✅ moveNode 함수 호출');
            onNodeMove(draggedId, node.id, dragPosition);
          } else {
            console.log('❌ onNodeMove 또는 dragPosition이 없음:', { onNodeMove: !!onNodeMove, dragPosition });
          }
          setDragPosition(null);
        } : undefined} // 🎯 편집 모드일 때는 드롭 비활성화
      >
        {/* 확장/축소 버튼 */}
        {node.isFolder && (
          <button
                                  className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-slate-200 mr-1 flex-shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              if (onToggleExpand) {
                onToggleExpand(node.id);
              }
            }}
          >
            {isExpanded ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <path d="M2.22 4.47a.75.75 0 0 1 1.06 0L6 7.19l2.72-2.72a.75.75 0 1 1 1.06 1.06L6.53 8.78a.75.75 0 0 1-1.06 0L2.22 5.53a.75.75 0 0 1 0-1.06z"/>
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <path d="M4.47 2.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1 0 1.06L5.53 9.78a.75.75 0 0 1-1.06-1.06L7.19 6 4.47 3.28a.75.75 0 0 1 0-1.06z"/>
              </svg>
            )}
          </button>
        )}
        {!node.isFolder && <div className="w-5 flex-shrink-0" />}

        {/* 아이콘 */}
        <div className="mr-2 flex items-center flex-shrink-0">{getIcon()}</div>

        {/* 텍스트 영역 */}
        {isEditing ? (
          <div 
            className="flex-1 flex items-center space-x-2"
            data-node-id={node.id}
            onClick={(e) => e.stopPropagation()} // 🎯 편집 영역 클릭 시 부모 이벤트 차단
            onMouseDown={(e) => e.stopPropagation()} // 🎯 편집 영역 마우스 다운 시 부모 이벤트 차단
          >
            <input
              type="text"
              value={editValue}
              data-editing-node-id={node.id}
              onChange={(e) => {
                // 🎯 팝업이 열린 상태에서는 입력 차단
                if (!isPopupOpen) {
                  setEditValue(e.target.value);
                }
              }}
              onKeyDown={(e) => {
                // 🎯 팝업이 열린 상태에서는 키보드 입력 차단
                if (isPopupOpen) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
                }
                
                if (e.key === 'Enter') {
                  // 한국어 IME 조합 중일 때는 Enter 키 처리를 무시
                  if (e.nativeEvent.isComposing) {
                    return;
                  }
                  
                  e.preventDefault();
                  e.stopPropagation();
                  handleEdit();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  // 🎯 Esc 키 처리 플래그 설정
                  setIsEscPressed(true);
                  // ESC 키는 취소를 의미하므로 아무것도 저장하지 않고 편집 모드만 종료
                  if (onNodeEdit) {
                    onNodeEdit(node.id, ''); // 빈 문자열로 취소 신호 전달
                  }
                }
              }}
              onBlur={(e) => {
                // 🎯 팝업이 열린 상태에서는 blur 이벤트 무시
                if (isPopupOpen) {
                  return;
                }
                
                // 🎯 Esc 키로 인한 blur인 경우 handleEdit 호출하지 않음
                if (isEscPressed) {
                  console.log('🚫 Esc 키로 인한 blur이므로 handleEdit 호출하지 않음');
                  return;
                }
                
                // ESC 키로 인한 blur가 아닌 경우에만 저장
                if (e.relatedTarget === null || !e.currentTarget.contains(e.relatedTarget as Node)) {
                  handleEdit();
                }
              }}
              onClick={(e) => e.stopPropagation()} // 🎯 input 클릭 시 부모 이벤트 차단
              onMouseDown={(e) => e.stopPropagation()} // 🎯 input 마우스 다운 시 부모 이벤트 차단
              onMouseUp={(e) => e.stopPropagation()} // 🎯 input 마우스 업 시 부모 이벤트 차단
              placeholder={node.isFolder ? "Enter Process name..." : "Enter Failure Mode name..."}
              className={`flex-1 px-2 py-1 text-sm border rounded focus:outline-none focus:ring-2 ${
                isPopupOpen 
                  ? 'border-gray-300 bg-gray-100 cursor-not-allowed opacity-50' 
                  : 'border-blue-300 focus:ring-blue-500'
              }`}
              autoFocus={!isPopupOpen}
              disabled={isPopupOpen} // 🎯 팝업이 열린 상태에서는 입력 필드 비활성화
            />
          </div>
        ) : (
          <>
            <div className="flex-1 text-sm pr-2 min-w-0">
              <span 
                ref={textRef}
                className="block break-words whitespace-normal leading-relaxed"
                style={{ 
                  wordWrap: 'break-word', 
                  overflowWrap: 'break-word',
                  lineHeight: '1.4'
                }}
              >
                {(() => {
                  // 하이픈을 기준으로 문자열 분리 (더 확실한 방법)
                  const hyphenIndex = node.name.indexOf(' - ');
                  
                  if (hyphenIndex > 0) {
                    // 하이픈 앞의 모든 텍스트를 인덱스로 처리 (공백 문자 제거)
                    const indexPart = node.name.substring(0, hyphenIndex).trim();
                    const titlePart = node.name.substring(hyphenIndex + 3).trim(); // ' - ' 이후 부분
                    
                    return (
                      <>
                        <span className="font-bold text-slate-100">{highlightSearchTerm(indexPart, searchTerm)}</span>
                        <span className="text-slate-400 mx-1">-</span>
                        <span className="text-slate-100">{highlightSearchTerm(titlePart, searchTerm)}</span>
                      </>
                    );
                  }
                  
                  // 하이픈이 없는 경우 원래 텍스트 그대로 표시 (하이라이트 적용)
                  return <span className="text-slate-100">{highlightSearchTerm(node.name, searchTerm)}</span>;
                })()}
                
                {/* 🎯 AI 제목 추천 배지 표시 */}
                {node.aiMeta && (
                  <span 
                    className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                    title={`AI 추천: ${node.aiMeta.previousTitle} → ${node.aiMeta.suggestedTitle}\nCandidates: ${(node.aiMeta.candidates||[]).join(' | ')}`}
                  >
                    🤖 AI
                  </span>
                )}
              </span>
            </div>

                            {/* 액션 버튼들 */}
                {!isSearchMode && (
                  <div className="flex items-center space-x-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    {/* 🎯 AI 제안 버튼 (초록색) - Major Process와 Step 노드에만 표시 */}
                    {(node.isFolder) && (
                      <button
                        className="w-6 h-6 flex items-center justify-center text-emerald-400 hover:text-emerald-200 hover:bg-emerald-900 rounded"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log('🎯 AI 제안 버튼 클릭됨!', { id: node.id, name: node.name, level, isFolder: node.isFolder });

                          // ✅ Step: level 1 AND folder
                          if (node.isFolder && level === 1) {
                            console.log('🎯 Step 노드 - AI Step Assistant 모달 열기');
                            setAiStepModalOpen(true);
                            return;
                          }

                          // ✅ Major Process: level 0 AND folder
                          if (node.isFolder && level === 0) {
                            console.log('🎯 Major Process 노드 - AISuggestionModal 열기(부모 onOpenAISuggestion 호출)');
                            onOpenAISuggestion?.(node);
                            return;
                          }

                          // 그 외(예: Failure Mode)는 무시
                          console.log('ℹ️ AI 제안 대상 아님 (Failure Mode 등)');
                        }}
                        title="AI 제안 (제목 변경 + 하위 노드 추가)"
                      >
                        <FiCpu className="w-3 h-3" />
                      </button>
                    )}

                    {/* 🎯 일반 모드: 기존 추가/삭제 버튼들 */}
                    {node.isFolder && (
                      <div className="relative">
                        <button
                          className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-slate-600 rounded"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowAddMenu(!showAddMenu);
                          }}
                          title="하위 항목 추가"
                        >
                          +
                        </button>
                        
                        {showAddMenu && (
                          <div className="absolute top-full right-0 mt-1 bg-slate-700 border border-slate-600 rounded-md shadow-lg z-50 min-w-40">
                            <button
                              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-600 text-slate-200 flex items-center whitespace-nowrap"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNodeAdd) onNodeAdd(node.id, true);
                                setShowAddMenu(false);
                              }}
                            >
                              📁 프로세스 추가
                            </button>
                            <button
                              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-600 text-slate-200 flex items-center whitespace-nowrap"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onNodeAdd) onNodeAdd(node.id, false);
                                setShowAddMenu(false);
                              }}
                            >
                              📄 Failure Mode 추가
                            </button>
                            
                            {/* 🎯 AI 제목 추천 옵션들 추가 */}
                            {onSuggestTitleForNode && (
                              <button
                                className="w-full px-3 py-2 text-left text-sm hover:bg-slate-600 text-slate-200 flex items-center whitespace-nowrap border-t border-slate-600"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (onSuggestTitleForNode) {
                                    await onSuggestTitleForNode(node.id);
                                  }
                                  setShowAddMenu(false);
                                }}
                              >
                                🤖 AI 제목 추천 (현재 노드)
                              </button>
                            )}
                            


                          </div>
                        )}
                      </div>
                    )}

                <button
                                        className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-900 rounded"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onNodeDelete) onNodeDelete(node.id);
                  }}
                  title="삭제"
                >
                  ×
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 자식 노드들 */}
      {node.isFolder && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              onNodeClick={onNodeClick}
              onNodeEdit={onNodeEdit}
              onNodeDelete={onNodeDelete}
              onNodeAdd={onNodeAdd}
              onNodeMove={onNodeMove}
              onFmeaEdit={onFmeaEdit}
              onFmeaEditStart={onFmeaEditStart}
              onFmeaEditCancel={onFmeaEditCancel}
              selectedNodeId={selectedNodeId}
              editingNodeId={editingNodeId}
              editingFmeaNodeId={editingFmeaNodeId}
              editingValue={editingValue}
              isExpanded={expandedIds?.has(child.id) || false}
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
          ))}
        </div>
      )}

      {/* 🎯 AI Step Assistant 모달 */}
{aiStepModalOpen && (
  <AIAssistStepModal
    open={aiStepModalOpen}
    onClose={() => setAiStepModalOpen(false)}
    mode="step"
    target={{
      id: node.id,
      name: node.name,
      level: level,
      parentId: node.parentId
    }}
    riskId={node.riskId || 0}
    onAfterApply={() => {
      // 데이터 업데이트 후 부모에게 알림
      if (onNodeEdit) {
        onNodeEdit(node.id, node.name);
      }
      onAfterApply?.({ expandId: node.id });
    }}
    suggestAPI={async (payload) => {
      // fallback 휴리스틱 사용 (빈 배열 반환하면 자동으로 fallback 실행)
      return {
        titleSuggestions: [],
        failureSuggestions: []
      };
    }}
  />
)}
    </>
  );
};

export default TreeNode;
