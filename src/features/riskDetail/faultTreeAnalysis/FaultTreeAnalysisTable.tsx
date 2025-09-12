import React, { useEffect, useState } from 'react';
import type { FaultTreeLinkType, FaultTreeRow } from '../../../entities/ftaData/faultTreeStorage';
import { createFaultTreeRow, deleteFaultTreeRow, getFaultTreeRowsByRisk, upsertFaultTreeRow } from '../../../entities/ftaData/faultTreeStorage';
import { useToast } from '../../../shared/contexts/ToastContext';
import { DeleteConfirmModal } from '../../../shared/ui/Modal';
import Button from '../../../shared/ui/Button';

interface FaultTreeAnalysisTableProps {
  riskId: number;
  refreshToken?: number;
  maxHeightClass?: string;
  onSelectionChange?: (ids: string[]) => void;
  onOpenEffectPicker?: () => void;
}

const columns = [
  { key: 'level', label: 'Level', width: 'w-20' },
  { key: 'problem', label: 'Problems', width: 'flex-1' },
  { key: 'linkType', label: 'Link Type', width: 'w-32' }
];

const FaultTreeAnalysisTable: React.FC<FaultTreeAnalysisTableProps> = ({ riskId, refreshToken, maxHeightClass = 'max-h-[70vh]', onSelectionChange, onOpenEffectPicker }) => {
  const [rows, setRows] = useState<FaultTreeRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [levelUpdateTimeout, setLevelUpdateTimeout] = useState<NodeJS.Timeout | null>(null);
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; rowId: string; rowLevel: string }>({ isOpen: false, rowId: '', rowLevel: '' });
  const { showToast } = useToast();

  useEffect(() => {
    const allRows = getFaultTreeRowsByRisk(riskId);
    setRows(allRows);
  }, [riskId, refreshToken]);

  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return () => {
      if (levelUpdateTimeout) {
        clearTimeout(levelUpdateTimeout);
      }
    };
  }, [levelUpdateTimeout]);

  useEffect(() => {
    // 선택 변경 시 onSelectionChange 호출
    onSelectionChange?.(selectedIds);
  }, [selectedIds, onSelectionChange]);

  // 전체 선택/해제 기능
  const isAllSelected = rows.length > 0 && selectedIds.length === rows.length;
  const isIndeterminate = selectedIds.length > 0 && selectedIds.length < rows.length;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(rows.map(r => r.id));
    }
  };

  const addLowerLevel = (parentLevel: string) => {
    // 부모 레벨의 하위 레벨 추가 (예: 1 -> 1.1, 1.1 -> 1.1.1)
    const nextLevel = `${parentLevel}.1`;
    const created = createFaultTreeRow(riskId, { level: nextLevel, problem: '', linkType: 'end', order: rows.length });
    const next = getFaultTreeRowsByRisk(riskId);
    setRows(next);
    setSelectedIds([created.id]);
  };

  const deleteRow = (id: string) => {
    const row = rows.find(r => r.id === id);
    if (!row) return;
    
    // 삭제 확인 모달 표시
    setDeleteModal({ isOpen: true, rowId: id, rowLevel: row.level });
  };

  const handleConfirmDelete = () => {
    const { rowId } = deleteModal;
    
    // 해당 row와 모든 하위 row들을 삭제
    const row = rows.find(r => r.id === rowId);
    if (!row) return;
    
    const rowsToDelete: string[] = [rowId];
    
    // 하위 레벨들을 찾아서 삭제 대상에 추가
    rows.forEach(r => {
      if (r.level.startsWith(row.level + '.') || r.level === row.level) {
        rowsToDelete.push(r.id);
      }
    });
    
    // 중복 제거
    const uniqueRowsToDelete = [...new Set(rowsToDelete)];
    
    // 삭제 실행
    uniqueRowsToDelete.forEach(id => {
      deleteFaultTreeRow(id);
    });
    
    // 상태 업데이트
    const updatedRows = getFaultTreeRowsByRisk(riskId);
    setRows(updatedRows);
    
    // 모달 닫기
    setDeleteModal({ isOpen: false, rowId: '', rowLevel: '' });
    
    // 삭제 완료 토스트 표시
    const deletedCount = uniqueRowsToDelete.length;
    if (deletedCount === 1) {
      showToast(`Level ${row.level} deleted successfully`, 'success');
    } else {
      showToast(`Level ${row.level} and ${deletedCount - 1} sub-levels deleted successfully`, 'success');
    }
  };

  const handleCancelDelete = () => {
    setDeleteModal({ isOpen: false, rowId: '', rowLevel: '' });
  };

  // removed addNewLevel (replaced with Select Effect trigger)

  // join 관계 설정/해제를 처리하는 함수
  const handleJoinRelationship = (sourceRow: FaultTreeRow, newLinkType: FaultTreeLinkType, newJoinLevel: string | null) => {
    const rowsToUpdate: FaultTreeRow[] = [];
    
    // 새로운 join 관계 설정
    if (newLinkType === 'join' && newJoinLevel) {
      const targetRow = rows.find(r => r.level === newJoinLevel);
      if (targetRow && targetRow.id !== sourceRow.id) {
        console.log(`Setting up bidirectional join: ${sourceRow.level} <-> ${targetRow.level}`);
        
        // 대상 행을 join으로 설정
        const targetNext: FaultTreeRow = { 
          ...targetRow, 
          linkType: 'join', 
          joinLevel: sourceRow.level,
          updatedAt: new Date().toISOString() 
        };
        rowsToUpdate.push(targetNext);
      }
    }
    
    // 기존 join 관계 해제
    if (sourceRow.linkType === 'join' && sourceRow.joinLevel && 
        (newLinkType !== 'join' || newJoinLevel !== sourceRow.joinLevel)) {
      const prevTargetRow = rows.find(r => r.level === sourceRow.joinLevel);
      if (prevTargetRow && prevTargetRow.linkType === 'join' && prevTargetRow.joinLevel === sourceRow.level) {
        console.log(`Clearing bidirectional join: ${sourceRow.level} -X- ${prevTargetRow.level}`);
        
        // 이전 대상 행을 end로 설정
        const prevTargetNext: FaultTreeRow = { 
          ...prevTargetRow, 
          linkType: 'end', 
          joinLevel: null,
          updatedAt: new Date().toISOString() 
        };
        rowsToUpdate.push(prevTargetNext);
      }
    }
    
    return rowsToUpdate;
  };

  const updateRow = (id: string, patch: Partial<FaultTreeRow>) => {
    const target = rows.find(r => r.id === id);
    if (!target) return;
    
    // LEVEL 수정 중인지 확인
    const isLevelChange = patch.level !== undefined && patch.level !== target.level;
    
    // 변경할 모든 행들을 수집
    const rowsToUpdate: FaultTreeRow[] = [];
    
    // 메인 행 업데이트
    const next: FaultTreeRow = { ...target, ...patch, updatedAt: new Date().toISOString() };
    rowsToUpdate.push(next);
    
    // join 관계 처리
    const joinUpdates = handleJoinRelationship(
      target, 
      patch.linkType || target.linkType, 
      (patch.joinLevel !== undefined ? patch.joinLevel : target.joinLevel) || null
    );
    rowsToUpdate.push(...joinUpdates);
    
    console.log(`Updating ${rowsToUpdate.length} rows:`, rowsToUpdate.map(r => ({ id: r.id, level: r.level, linkType: r.linkType, joinLevel: r.joinLevel })));
    
    // 모든 변경사항을 한 번에 저장
    rowsToUpdate.forEach(row => upsertFaultTreeRow(row));
    
    // LEVEL이 변경된 경우 다이어그램 업데이트 지연
    if (isLevelChange) {
      // 기존 타이머가 있다면 취소
      if (levelUpdateTimeout) {
        clearTimeout(levelUpdateTimeout);
      }
      
      // 즉시 테이블 상태 업데이트
      const updatedRows = getFaultTreeRowsByRisk(riskId);
      setRows(updatedRows);
      
      // 1초 후 다이어그램 업데이트 (사용자가 수정을 완료할 때까지)
      const timeout = setTimeout(() => {
        const finalRows = getFaultTreeRowsByRisk(riskId);
        setRows(finalRows);
        setLevelUpdateTimeout(null);
      }, 1000);
      
      setLevelUpdateTimeout(timeout);
    } else {
      // LEVEL이 아닌 다른 필드 변경 시 즉시 업데이트
      const updatedRows = getFaultTreeRowsByRisk(riskId);
      setRows(updatedRows);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className={`w-full h-full flex flex-col bg-slate-800 ${maxHeightClass}`}>
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-900 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Fault Tree Analysis Table</h3>
          <p className="text-[11px] text-slate-400">Define Level / Problems / LinkType / Join Level. Rows are saved locally.</p>
        </div>
        <Button
          variant="success"
          size="sm"
          onClick={onOpenEffectPicker}
        >
          Select Effect
        </Button>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-900 text-slate-300">
            <tr>
              <th className="w-10 px-3 py-2 text-left">
                <input 
                  type="checkbox" 
                  className="accent-emerald-500"
                  checked={isAllSelected}
                  ref={(input) => {
                    if (input) input.indeterminate = isIndeterminate;
                  }}
                  onChange={toggleSelectAll}
                />
              </th>
              {columns.map(col => (
                <th key={col.key} className={`${col.width} px-3 py-2 text-left font-medium`}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-8 text-center text-slate-400">
                  <div className="flex flex-col items-center space-y-2">
                    <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <p className="text-sm font-medium">Add items here</p>
                    <p className="text-xs text-slate-500">Click the button below to add your first level</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map(row => (
                <React.Fragment key={row.id}>
                  <tr className={`border-t border-slate-700 hover:bg-slate-700/20 transition-colors ${selectedIds.includes(row.id) ? 'bg-emerald-600/20 border-emerald-500/30' : ''}`}>
                    <td className="px-3 py-2 align-top text-center">
                      <input 
                        type="checkbox" 
                        className="accent-emerald-500 w-4 h-4" 
                        checked={selectedIds.includes(row.id)} 
                        onChange={() => toggleSelect(row.id)} 
                      />
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="space-y-2">
                        <input 
                          value={row.level} 
                          onChange={(e) => updateRow(row.id, { level: e.target.value })} 
                          className="w-16 px-2 py-1 rounded bg-slate-700 text-white outline-none focus:ring-2 ring-emerald-500 border border-slate-600 transition-all" 
                        />
                        
                        <div className="flex gap-1 justify-center">
                          <button 
                            onClick={() => addLowerLevel(row.level)}
                            className="p-1 text-xs bg-slate-600 hover:bg-slate-500 text-slate-300 rounded transition-colors"
                            title="Add Lower Level"
                          >
                            ↵
                          </button>
                          <button 
                            onClick={() => deleteRow(row.id)}
                            className="p-1 text-xs bg-red-600 hover:bg-red-500 text-white rounded transition-colors"
                            title="Delete Row"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <input 
                        value={row.problem} 
                        onChange={(e) => updateRow(row.id, { problem: e.target.value })} 
                        className="w-full px-2 py-1 rounded bg-slate-700 text-white outline-none focus:ring-2 ring-emerald-500 border border-slate-600 transition-all" 
                        placeholder="Enter problem description"
                      />
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="space-y-2">
                        <select 
                          value={row.linkType} 
                          onChange={(e) => updateRow(row.id, { linkType: e.target.value as FaultTreeLinkType })} 
                          className="w-full px-2 py-1 rounded bg-slate-700 text-white outline-none focus:ring-2 ring-emerald-500 border border-slate-600 transition-all"
                        >
                          <option value="end">End</option>
                          <option value="and">AND</option>
                          <option value="or">OR</option>
                          <option value="join">Join</option>
                        </select>
                        
                        {row.linkType === 'join' && (
                          <select 
                            value={row.joinLevel || ''} 
                            onChange={(e) => updateRow(row.id, { joinLevel: e.target.value || null })} 
                            className="w-20 px-2 py-1 rounded bg-slate-700 text-white outline-none focus:ring-2 ring-emerald-500 border border-slate-600 transition-all"
                          >
                            <option value="">Select level</option>
                            {rows.filter(r => r.id !== row.id).map(r => (
                              <option key={r.id} value={r.level}>{r.level}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* + ADD NEW LEVEL 버튼 */}
      <div className="px-4 py-2 border-t border-slate-700 bg-slate-800 text-xs text-slate-400">
        <div className="flex items-center justify-between">
          <span>
            {selectedIds.length > 0 ? `${selectedIds.length} of ${rows.length} items selected` : `${rows.length} total items`}
          </span>
          {selectedIds.length > 0 && (
            <button 
              onClick={() => setSelectedIds([])}
              className="text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              Clear Selection
            </button>
          )}
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        itemName={`Level ${deleteModal.rowLevel} and all its sub-levels`}
        title="Delete Fault Tree Level"
      />
    </div>
  );
};

export default FaultTreeAnalysisTable;
