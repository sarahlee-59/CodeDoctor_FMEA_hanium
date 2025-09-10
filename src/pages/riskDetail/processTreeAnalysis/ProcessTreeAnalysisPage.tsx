import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../../app/layout';
import type { RiskGroup } from '../../../entities/riskGroup';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import ProcessTreeAnalysisTable from '../../../features/riskDetail/processTreeAnalysis/ProcessTreeAnalysisTable';
// 다이어그램은 별도 분석 페이지에서 렌더링
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Button from '../../../shared/ui/Button';
import Toolbar from '../../../widgets/Toolbar';

export default function ProcessTreeAnalysisPage() {
  const { riskGroupId, riskId } = useParams<{ riskGroupId?: string; riskId?: string }>();
  const effectiveId = riskGroupId ?? riskId ?? '';
  const navigate = useNavigate();
  const propertyModal = useModal();
  // PTA 전용 간단 선택 저장소 (localStorage)
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>([]);
  const [shareCode, setShareCode] = useState<string>('');
  const selectedItemIds = localSelectedIds;
  
  const { 
    riskGroup, 
    isLoading, 
    error, 
    updateRiskGroupInfo
  } = useRiskDetail(Number(effectiveId));

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${effectiveId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${effectiveId}/fmea_table`);
    } else if (tab === 'process-tree-analysis') {
      // 현재 페이지에 머물기 (아무것도 하지 않음)
      return;
    } else if (tab === 'report') {
      navigate(`/riskGroup/${effectiveId}/report`);
    }
  };

  const canAnalyze = useMemo(() => selectedItemIds.length > 0, [selectedItemIds]);

  const handleAnalyze = () => {
    if (!effectiveId) return;
    try {
      const key = `pta_selection_${effectiveId}`;
      localStorage.setItem(key, JSON.stringify(localSelectedIds));
    } catch {}
    navigate(`/riskGroup/${effectiveId}/process_tree/analysis`);
  };



  const handleSelectionChange = useCallback((ids: string[]) => {
    setLocalSelectedIds(ids);
  }, []);

  // base64(JSON{ riskId, ids }) 포맷 지원 + 콤마 리스트 포맷도 하위 호환
  const handleLoadCode = useCallback(() => {
    if (!effectiveId) return;
    const code = shareCode.trim();
    if (!code) {
      alert('Please enter the share code.');
      return;
    }
    const tryParseEncoded = (): string[] | null => {
      try {
        const json = decodeURIComponent(atob(code));
        const obj = JSON.parse(json) as { riskId?: number; ids?: string[] };
        if (obj && Array.isArray(obj.ids)) {
          if (obj.riskId && Number(obj.riskId) !== Number(effectiveId)) {
            alert('This code is for a different Risk. Please use the correct Risk page.');
            return null;
          }
          return obj.ids;
        }
      } catch {}
      return null;
    };
    const tryParseComma = (): string[] => code.split(',').map(s => s.trim()).filter(Boolean);

    const parsedIds = tryParseEncoded() || tryParseComma();
    if (!parsedIds || parsedIds.length === 0) {
      alert('Invalid share code. Please check again.');
      return;
    }
    try {
      localStorage.setItem(`pta_selection_${effectiveId}`, JSON.stringify(parsedIds));
      setLocalSelectedIds(parsedIds);
      setShareCode('');
      navigate(`/riskGroup/${effectiveId}/process_tree/analysis`);
    } catch {
      alert('Failed to load the share code.');
    }
  }, [shareCode, effectiveId, navigate]);

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="process-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-gray-500">Loading...</p>
        </div>
      </Layout>
    );
  }

  if (error || !riskGroup) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="process-tree-analysis"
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

  const handlePropertySave = (formData: Partial<RiskGroup>) => {
    updateRiskGroupInfo(formData);
    propertyModal.close();
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="process-tree-analysis"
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
            <h2 className="text-xl font-bold text-white mb-0.5">Process Tree Analysis</h2>
            <p className="text-slate-300 text-sm">Interactive process tree diagram showing failure mode relationships and risk levels</p>
          </div>

          <div className="flex-1 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-end gap-2">
              <input
                type="text"
                value={shareCode}
                onChange={(e) => setShareCode(e.target.value)}
                placeholder="Share code"
                className="w-1/6 min-w-[160px] px-3 py-1 bg-slate-700 border border-slate-600 rounded text-slate-200 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                variant="info"
                size="sm"
                onClick={handleLoadCode}
                disabled={!shareCode.trim()}
              >
                Load
              </Button>

              <Button
                variant={canAnalyze ? 'primary' : 'secondary'}
                size="sm"
                onClick={handleAnalyze}
                disabled={!canAnalyze}
              >
                Analysis
              </Button>
            </div>
            <div className="border border-slate-700 rounded-lg overflow-hidden bg-slate-800" style={{ height: '70vh' }}>
              <ProcessTreeAnalysisTable
                riskGroupId={Number(effectiveId)}
                maxHeightClass="max-h-[70vh]"
                onSelectionChange={handleSelectionChange}
              />
            </div>
          </div>

          <div className="mt-0 px-4 pb-4">
            <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
              <h3 className="text-sm font-semibold text-slate-200 mb-2">Legend</h3>
              <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded mr-2"></div>
                  <span>Low Risk</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-yellow-500 rounded mr-2"></div>
                  <span>Medium Risk</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded mr-2"></div>
                  <span>High Risk</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}


