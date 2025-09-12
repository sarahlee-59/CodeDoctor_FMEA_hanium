import React, { useEffect, useMemo, useState } from 'react';
import { getFlatItemsForRiskGroup, type FlatItem } from '../../../entities/flatItem';
import Dropdown from '../../../shared/ui/Dropdown';
// import type { FaultGateType } from '../_types/types';
import type { FaultTreeLinkType } from './faultTreeStorage';
import { useFaultTreeConfig } from './faultTreeStorage';

interface FaultTreeAnalysisTableProps {
  riskGroupId: number;
  maxHeightClass?: string; // 예: 'max-h-[50vh]'
  onSelectionChange?: (selectedIds: string[]) => void;
}

// NOTE: 기존 RPN 기반 게이트 계산 상수 (현재 테이블 렌더에는 미사용)

// legacy 지표 계산 (현재 사용 안 함)
// const analyzeFailureModes = (failureModes: FlatItem[]) => {
//   const totalRPN = failureModes.reduce((sum, fm) => sum + (fm.fmeaData?.avgRPN || 0), 0);
//   const avgRPN = failureModes.length > 0 ? totalRPN / failureModes.length : 0;
//   const highRPNCount = failureModes.filter(fm => (fm.fmeaData?.avgRPN || 0) > GATE_THRESHOLDS.HIGH_RPN).length;
//   const highSeverityCount = failureModes.filter(fm => (fm.fmeaData?.avgS || 0) >= GATE_THRESHOLDS.HIGH_SEVERITY).length;
//   return { avgRPN, highRPNCount, highSeverityCount };
// };

// legacy 계산 보관 (현재 테이블 로직에서는 사용하지 않음)
// const isLowRiskFailureMode = (_fm: FlatItem): boolean => false;
// const areAllLowRiskFailureModes = (_failureModes: FlatItem[]): boolean => false;

const columns: { key: 'level' | 'item' | 'linkType' | 'linkRef'; label: string }[] = [
  { key: 'level', label: 'Level' },
  { key: 'item', label: 'Item' },
  { key: 'linkType', label: 'Link Type' },
  { key: 'linkRef', label: 'Link Ref' }
];

interface TableRow {
  key: string; // unique
  level: string; // e.g., 1 / 1.1 / 1.1.1
  itemLabel: string;
  type: 'effect' | 'step' | 'failure';
  fmId?: string; // only for failure rows
}

const FaultTreeAnalysisTable: React.FC<FaultTreeAnalysisTableProps> = ({ riskGroupId, maxHeightClass, onSelectionChange }) => {
  const { config, setLink } = useFaultTreeConfig(riskGroupId);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // 각 FailureMode의 동일 Step 내 타겟 후보 목록 계산
  const itemIdToTargets = useMemo(() => {
    const flat = getFlatItemsForRiskGroup(riskGroupId);
    const result: Record<string, { value: string; label: string }[]> = {};
    // stepId -> items
    const stepToItems: Record<string, FlatItem[]> = {};
    flat
      .filter(it => !it.isFolder && it.parentId)
      .forEach(it => {
        const stepId = it.parentId as string;
        stepToItems[stepId] = stepToItems[stepId] || [];
        stepToItems[stepId].push(it);
      });
    Object.values(stepToItems).forEach(items => {
      // order로 정렬
      items.sort((a, b) => a.order - b.order);
      items.forEach(src => {
        const options = items
          .filter(t => t.id !== src.id)
          .map(t => ({
            value: t.id,
            label: (t.fmeaData?.potentialFailureModes || t.name || '')
          }));
        result[src.id] = options;
      });
    });
    return result;
  }, [riskGroupId]);

  // Effect 선택 드롭다운 옵션
  const effectOptions = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    const effects = new Set<string>();
    flatItems
      .filter(it => !it.isFolder && it.fmeaData?.potentialEffectsOfFailure)
      .forEach(it => effects.add(it.fmeaData!.potentialEffectsOfFailure!));
    return Array.from(effects).sort().map(e => ({ value: e, label: e }));
  }, [riskGroupId]);

  // 검색 가능한 멀티 셀렉트 상태
  const [effectSearch, setEffectSearch] = useState<string>('');
  const [selectedEffects, setSelectedEffects] = useState<string[]>([]);
  const filteredEffectOptions = useMemo(() => {
    const q = effectSearch.trim().toLowerCase();
    if (!q) return effectOptions;
    return effectOptions.filter(o => o.label.toLowerCase().includes(q));
  }, [effectOptions, effectSearch]);

  const rows = useMemo<TableRow[]>(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);

    if (!selectedEffects || selectedEffects.length === 0) return [];

    const result: TableRow[] = [];

    // 다중 Effect를 1,2,3... 헤드로 구성
    selectedEffects.forEach((effect, effectIdx) => {
      const headLevel = `${effectIdx + 1}`;
      result.push({ key: `effect:${effect}`, level: headLevel, itemLabel: effect, type: 'effect' });

      // Effect를 포함한 Step 그룹 구성
      const steps = flatItems.filter(it => it.level === 1 && it.isFolder);
      const effectByStep: { step: FlatItem; items: FlatItem[] }[] = steps.map(step => ({
        step,
        items: flatItems.filter(it => !it.isFolder && it.parentId === step.id && (it.fmeaData?.potentialEffectsOfFailure || '') === effect)
      })).filter(g => g.items.length > 0);

      effectByStep.sort((a, b) => a.step.order - b.step.order);

      effectByStep.forEach((group, stepIdx) => {
        const stepLevel = `${headLevel}.${stepIdx + 1}`;
        const majorName = (() => {
          const parent = flatItems.find(i => i.id === group.step.parentId);
          return parent?.name || '';
        })();
        result.push({ key: `step:${effect}:${group.step.id}`, level: stepLevel, itemLabel: `${majorName ? majorName + ' / ' : ''}${group.step.name}`, type: 'step' });

        group.items.sort((a, b) => a.order - b.order).forEach((fm, fmIdx) => {
          const displayLabel = config?.nodes?.[fm.id]?.customLabel || fm.fmeaData?.potentialFailureModes || fm.name || '';
          result.push({ key: `fm:${effect}:${fm.id}`, level: `${stepLevel}.${fmIdx + 1}`, itemLabel: displayLabel, type: 'failure', fmId: fm.id });
        });
      });
    });

    return result;
  }, [riskGroupId, selectedEffects, config?.nodes]);

  const sortedRows = rows; // 레벨 기반 순서 유지

  // 선택 변경 외부 알림 (Failure 행만)
  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange(Array.from(selectedIds));
    }
  }, [selectedIds, onSelectionChange]);

  const allVisibleSelected = useMemo(() => {
    if (sortedRows.length === 0) return false;
    const fmIds = sortedRows.filter(r => r.type === 'failure' && r.fmId).map(r => r.fmId!) ;
    if (fmIds.length === 0) return false;
    return fmIds.every(id => selectedIds.has(id));
  }, [sortedRows, selectedIds]);

  const toggleSelectAllVisible = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const visibleIds = sortedRows.filter(r => r.type === 'failure' && r.fmId).map(r => r.fmId!) ;
      const shouldSelectAll = !visibleIds.every(id => next.has(id));
      if (shouldSelectAll) {
        visibleIds.forEach(id => next.add(id));
      } else {
        visibleIds.forEach(id => next.delete(id));
      }
      return next;
    });
  };

  const toggleRow = (itemId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId); else next.add(itemId);
      return next;
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Fault Tree Analysis Table</h3>
          <p className="text-[11px] text-gray-500">Potential Effect 기반으로 계층 구성</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-gray-600">Effects:</span>
          <div className="flex items-center gap-2">
            <input
              value={effectSearch}
              onChange={(e) => setEffectSearch(e.target.value)}
              placeholder="Search effects..."
              className="px-2 py-1 text-xs border border-gray-300 rounded w-56"
            />
            <div className="relative">
              <div className="absolute z-10 bg-white border border-gray-200 rounded shadow max-h-40 overflow-auto w-64">
                {filteredEffectOptions.map(opt => (
                  <label key={opt.value} className="flex items-center gap-2 px-2 py-1 text-sm hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      className="form-checkbox h-4 w-4"
                      checked={selectedEffects.includes(opt.value)}
                      onChange={() => {
                        setSelectedEffects(prev => prev.includes(opt.value) ? prev.filter(v => v !== opt.value) : [...prev, opt.value]);
                      }}
                    />
                    <span className="truncate" title={opt.label}>{opt.label}</span>
                  </label>
                ))}
                {filteredEffectOptions.length === 0 && (
                  <div className="px-2 py-2 text-xs text-gray-500">No effects</div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1 max-w-[320px]">
              {selectedEffects.map(effect => (
                <span key={effect} className="px-2 py-0.5 text-[11px] bg-blue-100 text-blue-700 rounded inline-flex items-center gap-1">
                  {effect}
                  <button
                    className="text-blue-700 hover:text-blue-900"
                    onClick={() => setSelectedEffects(prev => prev.filter(v => v !== effect))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={`overflow-x-auto overflow-y-auto ${maxHeightClass ? maxHeightClass : 'max-h-[50vh]'}`}>
        <table className="min-w-full">
          <thead className="bg-gray-100 sticky top-0 z-10">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200 w-8">
                <input
                  type="checkbox"
                  className="form-checkbox h-4 w-4"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                />
              </th>
              {columns.map(col => (
                <th key={String(col.key)} className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map(row => (
              <tr key={row.key} className="odd:bg-white even:bg-gray-50 hover:bg-blue-50">
                <td className="px-3 py-1.5 text-sm text-gray-800">
                  {row.type === 'failure' ? (
                    <input
                      type="checkbox"
                      className="form-checkbox h-4 w-4"
                      checked={row.fmId ? selectedIds.has(row.fmId) : false}
                      onChange={() => row.fmId && toggleRow(row.fmId)}
                    />
                  ) : null}
                </td>
                <td className="px-3 py-1.5 text-sm text-gray-800 whitespace-nowrap">{row.level}</td>
                <td className="px-3 py-1.5 text-sm text-gray-800 max-w-md truncate" title={row.itemLabel}>{row.itemLabel}</td>
                {/* Link Type (failure row만 활성) */}
                <td className="px-3 py-1.5 text-sm text-gray-800 min-w-[120px]">
                  {row.type === 'failure' && row.fmId ? (
                    <Dropdown
                      options={[
                        { value: 'end', label: 'end' },
                        { value: 'or', label: 'or' },
                        { value: 'and', label: 'and' },
                        { value: 'join', label: 'join' }
                      ] as unknown as { value: string; label: string }[]}
                      value={(config?.links?.[row.fmId]?.type || 'end') as string}
                      onChange={(v) => {
                        const nextType = v as FaultTreeLinkType;
                        if (nextType === 'end') {
                          setLink(row.fmId!, { type: 'end', refItemId: undefined });
                        } else {
                          setLink(row.fmId!, { type: nextType });
                        }
                      }}
                      className="w-28"
                    />
                  ) : (
                    <span className="text-gray-400 text-xs">-</span>
                  )}
                </td>
                {/* Link Ref (failure row만 활성) */}
                <td className="px-3 py-1.5 text-sm text-gray-800 min-w-[180px]">
                  {row.type === 'failure' && row.fmId ? (
                    <Dropdown
                      options={(itemIdToTargets[row.fmId] || []) as unknown as { value: string; label: string }[]}
                      value={(config?.links?.[row.fmId]?.refItemId || '') as string}
                      onChange={(v) => {
                        const currentType = (config?.links?.[row.fmId!]?.type || 'end') as FaultTreeLinkType;
                        if (currentType === 'end') {
                          return;
                        }
                        setLink(row.fmId!, { refItemId: v });
                      }}
                      className="w-48"
                    />
                  ) : (
                    <span className="text-gray-400 text-xs">-</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-sm text-gray-500 text-center" colSpan={columns.length + 1}>
                  표시할 데이터가 없습니다. Effect를 선택하거나 FMEA 레코드를 추가하세요.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FaultTreeAnalysisTable;


