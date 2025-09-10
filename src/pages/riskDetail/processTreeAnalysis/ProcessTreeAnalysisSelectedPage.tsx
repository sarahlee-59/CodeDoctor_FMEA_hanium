import { useCallback, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../../app/layout';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import ProcessTreeDiagram from '../../../features/riskDetail/processTreeAnalysis/ProcessTreeDiagram';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Button from '../../../shared/ui/Button';
import Toolbar from '../../../widgets/Toolbar';

export default function ProcessTreeAnalysisSelectedPage() {
  const { riskGroupId, riskId } = useParams<{ riskGroupId?: string; riskId?: string }>();
  const effectiveId = riskGroupId ?? riskId ?? '';
  const navigate = useNavigate();
  const propertyModal = useModal();

  const { riskGroup, isLoading, error, updateRiskGroupInfo } = useRiskDetail(Number(effectiveId));
  const diagramExportRef = useRef<null | (() => Promise<void>)>(null);
  const registerExport = useCallback((fn: () => Promise<void>) => {
    diagramExportRef.current = fn;
  }, []);
  
  const selectedIds = useMemo(() => {
    if (!effectiveId) return [] as string[];
    try {
      const raw = localStorage.getItem(`pta_selection_${effectiveId}`);
      return raw ? JSON.parse(raw) as string[] : [];
    } catch {
      return [] as string[];
    }
  }, [effectiveId]);

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
    } else if (tab === 'process-tree-analysis') {
      navigate(`/riskGroup/${riskId}/process_tree`);
    }
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="process-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes', 'report']}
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
        disabledTabs={['ai-failure-modes', 'report']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">{error?.message || 'Risk not found'}</p>
        </div>
      </Layout>
    );
  }

  const handleBackToList = () => navigate(`/riskGroup/${effectiveId}/process_tree`);
  const handleEditSettings = () => propertyModal.open();
  const handlePropertySave = (formData: Partial<unknown>) => {
    updateRiskGroupInfo(formData);
    propertyModal.close();
  };

  const handleReturn = () => {
    navigate(`/riskGroup/${effectiveId}/process_tree`);
  };

  const handleExport = () => {
    const fn = diagramExportRef.current;
    if (fn) {
      fn();
      return;
    }
    alert('diagram not ready');
  };

  // 기존과 유사한 공유 코드: base64(JSON{ riskId, ids })
  const buildShareCode = (riskId: number | string, ids: string[]) => {
    try {
      const payload = { riskId: Number(riskId), ids };
      const json = JSON.stringify(payload);
      return btoa(encodeURIComponent(json));
    } catch {
      return '';
    }
  };

  const handleShare = () => {
    if (!effectiveId) return;
    if (!selectedIds || selectedIds.length === 0) {
      alert('no selected items to share.');
      return;
    }
    const code = buildShareCode(effectiveId, selectedIds);
    if (!code) {
      alert('failed to generate share code.');
      return;
    }
    navigator.clipboard.writeText(code).then(() => {
      alert(`share code copied to clipboard!\n\ncode: ${code}\n\nPaste this code into the input on the Table screen to load the same selection.`);
    }).catch(() => {
      alert('failed to copy code.');
    });
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="process-tree-analysis"
      onTabChange={handleTabChange}
      disabledTabs={['ai-failure-modes', 'report']}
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
                <h2 className="text-xl font-bold text-white mb-0.5">Process Tree Analysis (Selected)</h2>
                <p className="text-slate-300 text-sm">Process Tree Analysis (Selected)</p>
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
                  variant="secondary"
                  size="sm"
                  onClick={handleShare}
                >
                  Share
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleReturn}
                >
                  Return
                </Button>
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-slate-800">
            <div className="w-full h-full border border-slate-700 rounded-lg overflow-hidden bg-white">
              <ProcessTreeDiagram
                riskGroupId={Number(effectiveId)}
                finalGoal={riskGroup.finalGoal}
                selectedItemIds={selectedIds}
                hideProcessSelector
                disableWheelZoom
                maxHeightClass="max-h-[78vh]"
                onRegisterExport={registerExport}
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}


