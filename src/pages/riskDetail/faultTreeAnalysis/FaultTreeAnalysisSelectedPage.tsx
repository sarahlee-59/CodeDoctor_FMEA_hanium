import { useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Layout from '../../../app/layout';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import useModal from '../../../shared/hooks/useModal';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import Toolbar from '../../../widgets/Toolbar';
import FaultTreeDiagram from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeDiagram';
import type { RiskGroup } from '../../../entities/riskGroup';

export default function FaultTreeAnalysisSelectedPage() {
  const { riskGroupId } = useParams<{ riskGroupId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const propertyModal = useModal();

  const { riskGroup, isLoading, error, updateRiskGroupInfo } = useRiskDetail(Number(riskGroupId));

  const selectedIds = useMemo(() => {
    const ids = searchParams.get('ids') || '';
    return ids.split(',').map(s => s.trim()).filter(Boolean);
  }, [searchParams]);

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskGroupId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskGroupId}/fmea_table`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskGroupId}/fault_tree`);
    }
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="fault-tree-analysis"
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
        activeTab="fault-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes', 'report']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">{error?.message || 'Risk not found'}</p>
        </div>
      </Layout>
    );
  }

  const handleBackToList = () => navigate('/riskGroup');
  const handleEditSettings = () => propertyModal.open();
  const handlePropertySave = (formData: Partial<RiskGroup>) => {
    updateRiskGroupInfo(formData);
    propertyModal.close();
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="fault-tree-analysis"
      onTabChange={handleTabChange}
      disabledTabs={['ai-failure-modes', 'report']}
      toolbar={
        <Toolbar
          riskName={riskGroup.name}
          onBackToList={handleBackToList}
          onEditSettings={handleEditSettings}
          patientsPerYear={riskGroup.patientsPerYear}
          period={riskGroup.period}
          currency={riskGroup.currency}
          nextDueDate={riskGroup.nextDueDate}
          note={riskGroup.note}
          updated={riskGroup.updatedAt}
        />
      }
      modals={
        <PropertySettingModal
          isOpen={propertyModal.isOpen}
          onClose={propertyModal.close}
          onSave={handlePropertySave}
          initialData={riskGroup}
          isImported={false}
          isNew={false}
        />
      }
    >
      <div className="flex-1 px-4 pt-2 pb-4">
        <div className="rounded-md h-full overflow-hidden flex flex-col bg-slate-900">
          <div className="px-5 pt-4 pb-3 border-b border-slate-700 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700">
            <h2 className="text-xl font-bold text-white mb-0.5">Fault Tree Analysis (Selected)</h2>
            <p className="text-slate-300 text-sm">선택된 Failure Modes와 링크 구조에 따른 트리</p>
          </div>
          <div className="flex-1 p-4 bg-slate-800" style={{ height: '78vh' }}>
            <div className="w-full h-full border border-slate-700 rounded-lg overflow-hidden bg-white">
              <FaultTreeDiagram
                riskGroupId={Number(riskGroupId)}
                finalGoal={riskGroup.finalGoal}
                selectedItemIds={selectedIds}
                hideProcessSelector
              />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}


