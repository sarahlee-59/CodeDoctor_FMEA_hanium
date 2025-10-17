import React, { useEffect, useMemo, useState } from 'react';
import type { FlatItem } from '../../../entities/flatItem';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import type { FMEAItem } from '../../../entities/fmeaData';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData';
import Dropdown from '../../../shared/ui/Dropdown';
import { extractIndexNo } from '../../../shared/utils/flatItemIdGenerator';
import type { FaultAnalysisColumnConfig, FaultAnalysisRow, FaultGateType } from '../_types/types';
import { useProcessTreeConfig } from './processTreeStorage';

interface ProcessTreeAnalysisTableProps {
  riskGroupId?: number;
  riskId?: number; // backwards compatibility
  maxHeightClass?: string;
  onSelectionChange?: (selectedIds: string[]) => void;
}

// FlatItem을 확장하여 fmeaData 속성 추가
type FlatItemWithFMEA = FlatItem & { fmeaData?: FMEAItem };

const GATE_THRESHOLDS = {
  HIGH_RPN: 150,
  LOW_RPN: 50,
  HIGH_SEVERITY: 8,
  MIN_FAILURE_MODES: 1
} as const;

const analyzeFailureModes = (failureModes: FlatItemWithFMEA[]) => {
  const totalRPN = failureModes.reduce((sum, fm) => sum + (fm.fmeaData?.avgRPN || 0), 0);
  const avgRPN = failureModes.length > 0 ? totalRPN / failureModes.length : 0;
  const highRPNCount = failureModes.filter(fm => (fm.fmeaData?.avgRPN || 0) > GATE_THRESHOLDS.HIGH_RPN).length;
  const highSeverityCount = failureModes.filter(fm => (fm.fmeaData?.avgS || 0) >= GATE_THRESHOLDS.HIGH_SEVERITY).length;
  
  return { avgRPN, highRPNCount, highSeverityCount };
};

const isLowRiskFailureMode = (fm: FlatItemWithFMEA): boolean => {
  const rpn = fm.fmeaData?.avgRPN || 0;
  const severity = fm.fmeaData?.avgS || 0;
  return rpn < GATE_THRESHOLDS.LOW_RPN && severity < GATE_THRESHOLDS.HIGH_SEVERITY;
};

const areAllLowRiskFailureModes = (failureModes: FlatItemWithFMEA[]): boolean => {
  const { avgRPN, highSeverityCount } = analyzeFailureModes(failureModes);
  return avgRPN < GATE_THRESHOLDS.LOW_RPN && highSeverityCount === 0;
};

const columns: FaultAnalysisColumnConfig[] = [
  { key: 'stepNumber', label: 'Step #' },
  { key: 'majorProcesses', label: 'Major Process' },
  { key: 'step', label: 'Step' },
  { key: 'failureMode', label: 'Failure Mode' },
  { key: 'avgO', label: 'O', align: 'center' },
  { key: 'avgS', label: 'S', align: 'center' },
  { key: 'avgD', label: 'D', align: 'center' },
  { key: 'avgRPN', label: 'RPN', align: 'center' },
  { key: 'rankNumber', label: 'Rank', align: 'center' },
];

const ProcessTreeAnalysisTable: React.FC<ProcessTreeAnalysisTableProps> = ({
  riskGroupId,
  riskId,
  maxHeightClass,
  onSelectionChange
}) => {
  const effectiveRiskGroupId = (riskGroupId ?? riskId)!;
  const { config } = useProcessTreeConfig(effectiveRiskGroupId);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Storage 변경 감지를 위한 이벤트 리스너
  useEffect(() => {
    const handleStorageChange = () => {
      setRefreshTrigger(prev => prev + 1);
    };

    // FlatItem이나 FMEAItem이 추가/수정/삭제될 때 발생하는 이벤트 리스너
    window.addEventListener('flatItemAdded', handleStorageChange);
    window.addEventListener('flatItemUpdated', handleStorageChange);
    window.addEventListener('flatItemDeleted', handleStorageChange);
    window.addEventListener('fmeaItemAdded', handleStorageChange);
    window.addEventListener('fmeaItemUpdated', handleStorageChange);
    window.addEventListener('fmeaItemDeleted', handleStorageChange);

    return () => {
      window.removeEventListener('flatItemAdded', handleStorageChange);
      window.removeEventListener('flatItemUpdated', handleStorageChange);
      window.removeEventListener('flatItemDeleted', handleStorageChange);
      window.removeEventListener('fmeaItemAdded', handleStorageChange);
      window.removeEventListener('fmeaItemUpdated', handleStorageChange);
      window.removeEventListener('fmeaItemDeleted', handleStorageChange);
    };
  }, []);

  // config 객체의 참조를 안정화하여 useMemo 의존성 문제 해결
  const memoizedNodes = useMemo(() => config?.nodes, [config?.nodes]);
  const memoizedSteps = useMemo(() => config?.steps, [config?.steps]);

  const rows = useMemo<FaultAnalysisRow[]>(() => {
    const flatItems = getFlatItemsForRiskGroup(effectiveRiskGroupId);
    const fmeaItems = getFMEAItemsForRiskGroup(effectiveRiskGroupId);

    // FlatItem과 FMEAItem을 연결하는 맵 생성
    const fmeaDataMap = new Map<string, FMEAItem>();
    fmeaItems.forEach(fmeaItem => {
      fmeaDataMap.set(fmeaItem.flatItemId, fmeaItem);
    });

    // FlatItem에 fmeaData 속성 추가
    const flatItemsWithFMEA: FlatItemWithFMEA[] = flatItems.map(flatItem => ({
      ...flatItem,
      fmeaData: fmeaDataMap.get(flatItem.id)
    }));

    const findMajorProcessName = (item: FlatItemWithFMEA, all: FlatItemWithFMEA[]): string => {
      if (item.level === 0) return item.name;
      
      let current: FlatItemWithFMEA | undefined = item;
      while (current?.parentId) {
        const parent = all.find(i => i.id === current!.parentId);
        if (!parent) break;
        if (parent.level === 0) return parent.name;
        current = parent;
      }
      return '';
    };

    const findStepName = (item: FlatItem, all: FlatItem[]): string => {
      if (item.level === 1) return item.name;
      if (item.parentId) {
        const parent = all.find(i => i.id === item.parentId);
        if (parent && parent.level === 1) return parent.name;
      }
      return '';
    };

    const majorProcesses = flatItems
      .filter(item => item.level === 0 && item.isFolder)
      .sort((a, b) => a.order - b.order);

    const stepIdToGate: Record<string, FaultGateType> = {};
    const stepIdToAndClusterIds: Record<string, Set<string>> = {};

    majorProcesses.forEach(major => {
      const steps = flatItems
        .filter(i => i.level === 1 && i.isFolder && i.parentId === major.id)
        .sort((a, b) => a.order - b.order);

      steps.forEach(step => {
        const failureModesForGate = flatItemsWithFMEA
          .filter(i => !i.isFolder && i.parentId === step.id && i.fmeaData)
          .sort((a, b) => a.order - b.order);

        if (failureModesForGate.length === 0) {
          stepIdToGate[step.id] = 'or-gate';
          stepIdToAndClusterIds[step.id] = new Set();
          return;
        }

        const allLow = areAllLowRiskFailureModes(failureModesForGate) && failureModesForGate.length >= 2;
        const lowGroup = failureModesForGate.filter(isLowRiskFailureMode);
        const lowCluster = lowGroup.length >= 2 ? new Set(lowGroup.map(fm => fm.id)) : new Set<string>();

        stepIdToGate[step.id] = allLow ? 'and-gate' : 'or-gate';
        stepIdToAndClusterIds[step.id] = lowCluster;

        const stepCfg = memoizedSteps?.[step.id];
        if (stepCfg?.gateTypeOverride) {
          stepIdToGate[step.id] = stepCfg.gateTypeOverride;
        }
        if (stepCfg?.andClusterItemIds && stepCfg.andClusterItemIds.length > 0) {
          const current = stepIdToAndClusterIds[step.id] || new Set<string>();
          stepCfg.andClusterItemIds.forEach((id: string) => current.add(id));
          stepIdToAndClusterIds[step.id] = current;
        }
      });
    });

    const failureModeItems = flatItemsWithFMEA
      .filter(item => !item.isFolder)
      .filter(item => !(memoizedNodes?.[item.id]?.hidden));

    const result: FaultAnalysisRow[] = failureModeItems.map(item => {
      const parentStepId = item.parentId;
      let gateType: FaultGateType = 'or-gate';

      if (parentStepId) {
        const stepGate = stepIdToGate[parentStepId] || 'or-gate';
        if (stepGate === 'and-gate') {
          gateType = 'and-gate';
        } else {
          const cluster = stepIdToAndClusterIds[parentStepId];
          if (cluster && cluster.has(item.id)) {
            gateType = 'and-gate';
          }
        }
      }

      const displayLabel = memoizedNodes?.[item.id]?.customLabel || 
        item.fmeaData?.potentialFailureModes || 
        item.name || '';

      return {
        itemId: item.id,
        stepNumber: String(item.stepOrder ?? extractIndexNo(item.id) ?? 1),
        majorProcesses: findMajorProcessName(item, flatItemsWithFMEA),
        step: findStepName(item, flatItems),
        failureMode: displayLabel,
        avgO: item.fmeaData?.avgO ?? 1,
        avgS: item.fmeaData?.avgS ?? 1,
        avgD: item.fmeaData?.avgD ?? 1,
        avgRPN: item.fmeaData?.avgRPN ?? 1,
        rankNumber: item.fmeaData?.rankNumber ?? 1,
        gateType,
        notes: item.fmeaData?.notes ?? '',
      };
    });

    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveRiskGroupId, memoizedNodes, memoizedSteps, refreshTrigger]);

  const sortOptions = [
    { value: 'step-number', label: 'Step Number' },
    { value: 'rank-number', label: 'Rank Number' },
    { value: 'major-process', label: 'Major Process' },
  ] as const;

  type SortKey = typeof sortOptions[number]['value'];
  const [sortOrder, setSortOrder] = useState<SortKey>('step-number');

  const sortedRows = useMemo(() => {
    const cloned = [...rows];
    
    if (sortOrder === 'step-number') {
      cloned.sort((a, b) => {
        const aNum = parseInt(a.stepNumber) || 0;
        const bNum = parseInt(b.stepNumber) || 0;
        return aNum - bNum;
      });
    } else if (sortOrder === 'rank-number') {
      cloned.sort((a, b) => (a.rankNumber || 0) - (b.rankNumber || 0));
    } else if (sortOrder === 'major-process') {
      cloned.sort((a, b) => {
        const majorCmp = a.majorProcesses.localeCompare(b.majorProcesses);
        if (majorCmp !== 0) return majorCmp;
        const aNum = parseInt(a.stepNumber) || 0;
        const bNum = parseInt(b.stepNumber) || 0;
        return aNum - bNum;
      });
    }
    
    return cloned;
  }, [rows, sortOrder]);

  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange(Array.from(selectedIds));
    }
  }, [selectedIds, onSelectionChange]);

  const allVisibleSelected = useMemo(() => {
    if (sortedRows.length === 0) return false;
    return sortedRows.every(r => selectedIds.has(r.itemId));
  }, [sortedRows, selectedIds]);

  const toggleSelectAllVisible = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      const visibleIds = sortedRows.map(r => r.itemId);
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
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Process Tree Analysis Table</h3>
          <p className="text-[11px] text-gray-500">FMEA 데이터 기반의 Process Tree 분석 테이블</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-gray-600">Sort By:</span>
          <Dropdown
            options={sortOptions as unknown as { value: string; label: string }[]}
            value={sortOrder}
            onChange={(v) => setSortOrder(v as SortKey)}
            className="w-40"
          />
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
              {columns.map((col) => {
                let widthClass = '';
                let alignClass = 'text-left';
                
                if (col.key === 'majorProcesses') {
                  widthClass = 'w-[160px]';
                } else if (col.key === 'step') {
                  widthClass = 'w-[240px]';
                } else if (col.key === 'failureMode') {
                  widthClass = 'w-[400px]';
                } else if (col.key === 'avgO') {
                  widthClass = 'w-[40px] border-r-0';
                  alignClass = 'text-center';
                } else if (['avgS', 'avgD'].includes(col.key as string)) {
                  widthClass = 'w-[40px] border-l-0 border-r-0';
                  alignClass = 'text-center';
                } else if (col.key === 'avgRPN') {
                  widthClass = 'w-[50px] border-l-0 border-r-0';
                  alignClass = 'text-center';
                } else if (col.key === 'rankNumber') {
                  widthClass = 'w-[45px] border-l-0';
                  alignClass = 'text-center';
                } else if (col.key === 'stepNumber') {
                  widthClass = 'w-[70px]';
                }
                
                return (
                  <th 
                    key={String(col.key)} 
                    className={`px-2 py-2 ${alignClass} text-xs font-semibold text-gray-600 border-b border-gray-200 ${widthClass}`}
                  >
                    <div className="max-w-full">{col.label}</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map(row => (
              <tr key={row.itemId} className="odd:bg-white even:bg-gray-50 hover:bg-blue-50">
                <td className="px-3 py-1.5 text-sm text-gray-800">
                  <input
                    type="checkbox"
                    className="form-checkbox h-4 w-4"
                    checked={selectedIds.has(row.itemId)}
                    onChange={() => toggleRow(row.itemId)}
                  />
                </td>
                <td className="px-2 py-1.5 text-sm text-gray-800 text-center w-[70px]">
                  {row.stepNumber || '-'}
                </td>
                <td className="px-2 py-1.5 text-sm text-gray-800 w-[180px]">
                  <div className="leading-tight">
                    <div className="line-clamp-3" title={row.majorProcesses}>
                      {row.majorProcesses}
                    </div>
                  </div>
                </td>
                <td className="px-2 py-1.5 text-sm text-gray-800 w-[220px]">
                  <div className="leading-tight">
                    <div className="line-clamp-3" title={row.step}>
                      {row.step}
                    </div>
                  </div>
                </td>
                <td className="px-2 py-1.5 text-sm text-gray-800 w-[400px]">
                  <div className="leading-tight">
                    <div className="line-clamp-3" title={row.failureMode}>
                      {row.failureMode}
                    </div>
                  </div>
                </td>
                <td className="px-0 py-1.5 text-sm text-center w-[40px] border-r-0">
                  <span className="inline-flex px-1 py-0.5 rounded-l bg-blue-100 text-blue-700 text-xs font-medium">
                    {row.avgO.toFixed(1)}
                  </span>
                </td>
                <td className="px-0 py-1.5 text-sm text-center w-[40px] border-l-0 border-r-0">
                  <span className="inline-flex px-1 py-0.5 bg-red-100 text-red-700 text-xs font-medium">
                    {row.avgS.toFixed(1)}
                  </span>
                </td>
                <td className="px-0 py-1.5 text-sm text-center w-[40px] border-l-0 border-r-0">
                  <span className="inline-flex px-1 py-0.5 bg-yellow-100 text-yellow-700 text-xs font-medium">
                    {row.avgD.toFixed(1)}
                  </span>
                </td>
                <td className="px-0 py-1.5 text-sm text-center w-[50px] border-l-0 border-r-0">
                  <span className="inline-flex px-1 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium">
                    {row.avgRPN.toFixed(0)}
                  </span>
                </td>
                <td className="px-0 py-1.5 text-sm text-center w-[45px] border-l-0">
                  <span className="inline-flex px-1 py-0.5 rounded-r bg-gray-100 text-gray-700 text-xs font-medium">
                    #{row.rankNumber}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-sm text-gray-500 text-center" colSpan={columns.length + 1}>
                  No data
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ProcessTreeAnalysisTable;