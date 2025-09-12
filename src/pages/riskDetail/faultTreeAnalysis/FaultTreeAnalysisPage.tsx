import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../../app/layout';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FaultTreeAnalysisTable from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeAnalysisTable';
import FaultTreeDiagram from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeDiagram';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Button from '../../../shared/ui/Button';
import Toolbar from '../../../widgets/Toolbar';
import { searchFMEAByEffect } from '../../../entities/fmeaData/api';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import { createFaultTreeRow } from '../../../entities/ftaData/faultTreeStorage';
import EffectPickerModal from '../../../features/riskDetail/faultTreeAnalysis/EffectPickerModal';

export default function FaultTreeAnalysisPage() {
  const { riskGroupId } = useParams<{ riskGroupId: string }>();
  const navigate = useNavigate();
  const propertyModal = useModal(false);
  const parsedRiskGroupId = useMemo(() => (riskGroupId ? Number(riskGroupId) : null), [riskGroupId]);

  const { riskGroup, isLoading, error, updateRiskGroupInfo } = useRiskDetail(parsedRiskGroupId);
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>([]);
  const [diagramSelectedIds, setDiagramSelectedIds] = useState<string[]>([]);
  const [showEffectModal, setShowEffectModal] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const canAnalyze = useMemo(() => localSelectedIds.length > 0, [localSelectedIds]);

  // Export handling for FaultTreeDiagram
  const diagramExportRef = useRef<null | (() => Promise<void>)>(null);
  const registerExport = useCallback((fn: () => Promise<void>) => {
    diagramExportRef.current = fn;
  }, []);

  // Selection bridge from table
  const handleSelectionChange = useCallback((ids: string[]) => {
    setLocalSelectedIds(ids);
  }, []);

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskGroupId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskGroupId}/fmea_table`);
    } else if (tab === 'process-tree-analysis') {
      navigate(`/riskGroup/${riskGroupId}/process_tree`);
    } else if (tab === 'fault-tree-analysis') {
      // current page
      return;
    } else if (tab === 'report') {
      navigate(`/riskGroup/${riskGroupId}/report`);
    }
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="fault-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-gray-500">Loading...</p>
        </div>
      </Layout>
    );
  }

  if (error || !riskGroup || !parsedRiskGroupId) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="fault-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">{error?.message || 'Risk Group not found'}</p>
        </div>
      </Layout>
    );
  }

  const handleBackToList = () => {
    navigate('/riskGroup');
  };

  const handleEditSettings = () => {
    propertyModal.open();
  };

  const handlePropertySave = (formData: Partial<typeof riskGroup>) => {
    updateRiskGroupInfo(formData);
    propertyModal.close();
  };

  const handleAnalyze = () => {
    if (!parsedRiskGroupId) return;
    if (localSelectedIds.length === 0) {
      alert('Please select at least one item to analyze.');
      return;
    }
    // Analysis 버튼을 누를 때만 선택된 항목들을 다이어그램에 전달
    setDiagramSelectedIds(localSelectedIds);
    console.log('Analyzing selected items:', localSelectedIds);
  };

  const handleAddEffect = (effect: string) => {
    if (!parsedRiskGroupId) return;
    // 1) 데이터 수집
    const fmeaItems = searchFMEAByEffect(parsedRiskGroupId, effect);
    const flatItems = getFlatItemsForRiskGroup(parsedRiskGroupId);
    const flatById = new Map(flatItems.map(fi => [fi.id, fi] as const));

    // 2) 현재 존재하는 헤드 레벨 파악: 가장 큰 맨 앞자리 숫자 + 1
    //    테이블은 로컬 스토리지에 있으므로, rows를 직접 읽어오지 않고 다이어그램/테이블에서 즉시 반영되도록 추가만 수행
    const existing = ((): number => {
      try {
        const raw = localStorage.getItem('fault_tree_rows_v1');
        if (!raw) return 0;
        const arr = JSON.parse(raw) as any[];
        const headNumbers = arr
          .filter(r => r && r.riskGroupId === parsedRiskGroupId && typeof r.level === 'string' && !r.level.includes('.'))
          .map(r => parseInt(r.level, 10))
          .filter(n => Number.isFinite(n));
        return headNumbers.length ? Math.max(...headNumbers) : 0;
      } catch { return 0; }
    })();
    const headIndex = existing + 1;

    // 3) 헤드(headIndex)
    createFaultTreeRow(parsedRiskGroupId, { level: String(headIndex), problem: effect, linkType: 'or', order: 0 });

    // 4) 스텝 그룹핑 (1.x)
    type StepGroup = { stepId: string; stepName: string; fmItems: typeof fmeaItems };
    const groupsMap = new Map<string, StepGroup>();
    fmeaItems.forEach(fi => {
      const fm = flatById.get(fi.flatItemId);
      if (!fm || !fm.parentId) return;
      const step = flatById.get(fm.parentId);
      if (!step) return;
      const g = groupsMap.get(step.id) || { stepId: step.id, stepName: step.name, fmItems: [] };
      g.fmItems = [...g.fmItems, fi];
      groupsMap.set(step.id, g);
    });

    const stepGroups = Array.from(groupsMap.values());

    // 5) 각 스텝과 실패모드 추가 (H.x, H.x.y)
    stepGroups.forEach((grp, sIdx) => {
      const stepLevel = `${headIndex}.${sIdx + 1}`;
      createFaultTreeRow(parsedRiskGroupId, { level: stepLevel, problem: grp.stepName, linkType: 'or', order: sIdx + 1 });
      grp.fmItems.forEach((fi, fmIdx) => {
        const fm = flatById.get(fi.flatItemId);
        const name = fm?.name || fi.potentialFailureModes || `FM-${fmIdx + 1}`;
        const fmLevel = `${stepLevel}.${fmIdx + 1}`;
        createFaultTreeRow(parsedRiskGroupId, { level: fmLevel, problem: name, linkType: 'end', order: fmIdx });
      });
    });

    // UI 동기화를 위해 선택 초기화
    setLocalSelectedIds([]);
    setDiagramSelectedIds([]);
    setShowEffectModal(false);
    setRefreshToken(prev => prev + 1);
  };



  const handleExport = () => {
    const fn = diagramExportRef.current;
    if (fn) {
      fn();
      return;
    }
    alert('diagram not ready');
  };

  

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="fault-tree-analysis"
      onTabChange={handleTabChange}
      disabledTabs={['ai-failure-modes']}
      toolbar={
        <Toolbar
          riskName={riskGroup.name}
          onBackToList={handleBackToList}
          onEditSettings={handleEditSettings}
          patientsPerYear={1000}
          period={1}
          currency={'$'}
          nextDueDate={''}
          note={riskGroup.description}
          updated={riskGroup.updatedAt}
        />
      }
      modals={
        <PropertySettingModal
          isOpen={propertyModal.isOpen}
          onClose={propertyModal.close}
          onSave={handlePropertySave}
          initialData={{
            name: riskGroup.name,
            description: riskGroup.description,
            patientsPerYear: 1000,
            period: 1,
            currency: '$',
            nextDueDate: '',
            note: riskGroup.description
          }}
          isImported={false}
          isNew={false}
        />
      }
    >
      <div className="flex-1 px-4 pt-2 pb-4">
        <div className="rounded-md h-full overflow-hidden flex flex-col bg-slate-900">
          <div className="px-5 pt-4 pb-3 border-b border-slate-700 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white mb-0.5">Fault Tree Analysis</h2>
                <p className="text-slate-300 text-sm">Left: Analysis table. Right: Diagram view showing selected items only.</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="info"
                  size="sm"
                  onClick={handleExport}
                >
                  Export
                </Button>
                <Button
                  variant={canAnalyze ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={handleAnalyze}
                  disabled={!canAnalyze}
                >
                  {canAnalyze ? 'Analyze' : 'Select Item'}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 grid grid-cols-12 gap-4">
            {/* Left: Placeholder Table */}
            <div className="col-span-5 border border-slate-700 rounded-lg overflow-hidden bg-slate-800" style={{ height: '70vh' }}>
              <FaultTreeAnalysisTable riskId={parsedRiskGroupId} refreshToken={refreshToken} maxHeightClass="max-h-[70vh]" onSelectionChange={handleSelectionChange} onOpenEffectPicker={() => setShowEffectModal(true)} />
            </div>

            {/* Right: Fault Tree Diagram based on table rows */}
            <div className="col-span-7 border border-slate-700 rounded-lg overflow-hidden bg-white" style={{ height: '70vh' }}>
              <FaultTreeDiagram 
                riskId={parsedRiskGroupId} 
                maxHeightClass="max-h-[70vh]" 
                onRegisterExport={registerExport}
                selectedIds={diagramSelectedIds}
              />
            </div>
          </div>
        </div>
      </div>
      <EffectPickerModal
        isOpen={showEffectModal}
        riskGroupId={parsedRiskGroupId}
        onClose={() => setShowEffectModal(false)}
        onAdd={handleAddEffect}
      />
    </Layout>
  );
}
