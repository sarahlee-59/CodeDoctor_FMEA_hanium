import React, { useMemo, useState } from 'react';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import type { FlatItem } from '../../../entities/flatItem';
import Dropdown from '../../../shared/ui/Dropdown';
import { extractIndexNo } from '../../../shared/utils/flatItemIdGenerator';
import type { FaultAnalysisColumnConfig, FaultAnalysisRow, FaultGateType } from '../_types/types';

interface FaultTreeAnalysisTableProps {
  riskGroupId: number;
  maxHeightClass?: string; // 예: 'max-h-[50vh]'
}

// 게이트 타입 결정 로직 (다이어그램과 동일한 기준 유지)
const GATE_THRESHOLDS = {
  HIGH_RPN: 150,
  LOW_RPN: 50,
  HIGH_SEVERITY: 8,
  MIN_FAILURE_MODES: 1
} as const;

const analyzeFailureModes = (failureModes: FlatItem[]) => {
  const totalRPN = failureModes.reduce((sum, fm) => sum + (fm.fmeaData?.avgRPN || 0), 0);
  const avgRPN = failureModes.length > 0 ? totalRPN / failureModes.length : 0;
  const highRPNCount = failureModes.filter(fm => (fm.fmeaData?.avgRPN || 0) > GATE_THRESHOLDS.HIGH_RPN).length;
  const highSeverityCount = failureModes.filter(fm => (fm.fmeaData?.avgS || 0) >= GATE_THRESHOLDS.HIGH_SEVERITY).length;
  return { avgRPN, highRPNCount, highSeverityCount };
};

const determineGateType = (failureModes: FlatItem[]): FaultGateType => {
  if (failureModes.length === 0) return 'or-gate';
  if (failureModes.length === GATE_THRESHOLDS.MIN_FAILURE_MODES) return 'or-gate';
  const { avgRPN, highRPNCount, highSeverityCount } = analyzeFailureModes(failureModes);
  if (highRPNCount > 0 || highSeverityCount > 0) return 'or-gate';
  if (avgRPN < GATE_THRESHOLDS.LOW_RPN && highSeverityCount === 0) return 'and-gate';
  return 'or-gate';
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

const FaultTreeAnalysisTable: React.FC<FaultTreeAnalysisTableProps> = ({ riskGroupId, maxHeightClass }) => {
  const rows = useMemo<FaultAnalysisRow[]>(() => {
          const flatItems = getFlatItemsForRiskGroup(riskGroupId);

    // FMEATable과 동일한 변환 로직 사용
    const findMajorProcessName = (item: FlatItem, all: FlatItem[]): string => {
      if (item.level === 0) return item.name;
      let current: FlatItem | undefined = item;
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

    // 게이트 타입을 스텝 단위로 계산하여 매핑
    const majorProcesses = flatItems
      .filter(item => item.level === 0 && item.isFolder)
      .sort((a, b) => a.order - b.order);

    const stepIdToGate: Record<string, FaultGateType> = {};
    majorProcesses.forEach(major => {
      const steps = flatItems
        .filter(i => i.level === 1 && i.isFolder && i.parentId === major.id)
        .sort((a, b) => a.order - b.order);
      steps.forEach(step => {
        const failureModesForGate = flatItems
          .filter(i => !i.isFolder && i.parentId === step.id && i.fmeaData)
          .sort((a, b) => a.order - b.order);
        stepIdToGate[step.id] = determineGateType(failureModesForGate);
      });
    });

    const failureModeItems = flatItems.filter(item => !item.isFolder);

    const result: FaultAnalysisRow[] = failureModeItems.map(item => ({
      itemId: item.id,
      stepNumber: String(extractIndexNo(item.id) ?? '0'),
      majorProcesses: findMajorProcessName(item, flatItems),
      step: findStepName(item, flatItems),
      failureMode: item.fmeaData?.potentialFailureModes || item.name || '',
      avgO: item.fmeaData?.avgO ?? 1,
      avgS: item.fmeaData?.avgS ?? 1,
      avgD: item.fmeaData?.avgD ?? 1,
      avgRPN: item.fmeaData?.avgRPN ?? 1,
      rankNumber: item.fmeaData?.rankNumber ?? 0,
      gateType: item.parentId ? (stepIdToGate[item.parentId] || 'or-gate') : 'or-gate',
      notes: item.fmeaData?.notes ?? '',
    }));

    return result;
  }, [riskGroupId]);

  // 정렬 옵션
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
        const aNum = extractIndexNo(a.itemId) || 0;
        const bNum = extractIndexNo(b.itemId) || 0;
        return aNum - bNum;
      });
    } else if (sortOrder === 'rank-number') {
      cloned.sort((a, b) => (a.rankNumber || 0) - (b.rankNumber || 0));
    } else if (sortOrder === 'major-process') {
      cloned.sort((a, b) => {
        const majorCmp = a.majorProcesses.localeCompare(b.majorProcesses);
        if (majorCmp !== 0) return majorCmp;
        const aNum = extractIndexNo(a.itemId) || 0;
        const bNum = extractIndexNo(b.itemId) || 0;
        return aNum - bNum;
      });
    }
    return cloned;
  }, [rows, sortOrder]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Fault Tree Analysis Table</h3>
          <p className="text-[11px] text-gray-500">FMEA 데이터 기반의 Fault Tree 분석 테이블</p>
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
              {columns.map(col => (
                <th key={String(col.key)} className="px-3 py-2 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map(row => (
              <tr key={row.itemId} className="odd:bg-white even:bg-gray-50 hover:bg-blue-50">
                <td className="px-3 py-1.5 text-sm text-gray-800 whitespace-nowrap">{extractIndexNo(row.itemId) || '-'}</td>
                <td className="px-3 py-1.5 text-sm text-gray-800">{row.majorProcesses}</td>
                <td className="px-3 py-1.5 text-sm text-gray-800">{row.step}</td>
                <td className="px-3 py-1.5 text-sm text-gray-800 max-w-xs truncate" title={row.failureMode}>{row.failureMode}</td>
                <td className="px-2 py-1.5 text-sm text-center"><span className="inline-flex px-2 py-0.5 rounded bg-blue-100 text-blue-700">{row.avgO.toFixed(2)}</span></td>
                <td className="px-2 py-1.5 text-sm text-center"><span className="inline-flex px-2 py-0.5 rounded bg-red-100 text-red-700">{row.avgS.toFixed(2)}</span></td>
                <td className="px-2 py-1.5 text-sm text-center"><span className="inline-flex px-2 py-0.5 rounded bg-yellow-100 text-yellow-700">{row.avgD.toFixed(2)}</span></td>
                <td className="px-2 py-1.5 text-sm text-center"><span className="inline-flex px-2 py-0.5 rounded bg-purple-100 text-purple-700">{row.avgRPN.toFixed(2)}</span></td>
                <td className="px-2 py-1.5 text-sm text-center">#{row.rankNumber}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-sm text-gray-500 text-center" colSpan={columns.length}>
                  표시할 데이터가 없습니다. 먼저 FMEA 레코드를 추가하세요.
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


