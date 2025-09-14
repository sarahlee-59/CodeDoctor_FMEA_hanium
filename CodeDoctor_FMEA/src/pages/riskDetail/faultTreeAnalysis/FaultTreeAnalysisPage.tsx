import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../../app/layout';
import type { RiskData } from '../../../entities/risk/model';
import AIChatBot from '../../../shared/ui/AIChatBot';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FaultTreeAnalysisTable from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeAnalysisTable';
import FaultTreeDiagram from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeDiagram';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Toolbar from '../../../widgets/Toolbar';

export default function FaultTreeAnalysisPage() {
  const { riskId } = useParams<{ riskId: string }>();
  const navigate = useNavigate();
  const propertyModal = useModal();
  
  const { 
    risk, 
    isLoading, 
    error, 
    updateRiskInfo
  } = useRiskDetail(Number(riskId));

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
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

  if (error || !risk) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab="fault-tree-analysis"
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes']}
      >
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">{error?.message || 'Risk not found'}</p>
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

  const handlePropertySave = (formData: Partial<RiskData>) => {
    updateRiskInfo(formData);
    propertyModal.close();
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="fault-tree-analysis"
      onTabChange={handleTabChange}
      disabledTabs={['ai-failure-modes']}
      toolbar={
        <Toolbar
          riskName={risk.name}
          onBackToList={handleBackToList}
          onEditSettings={handleEditSettings}
          patientsPerYear={risk.patientsPerYear}
          period={risk.period}
          currency={risk.currency}
          nextDueDate={risk.nextDueDate}
          note={risk.note}
          updated={risk.updated}
        />
      }
      modals={
        <PropertySettingModal
          isOpen={propertyModal.isOpen}
          onClose={propertyModal.close}
          onSave={handlePropertySave}
          initialData={risk}
          isImported={false}
          isNew={false}
        />
      }
    >
      <div className="flex-1 px-4 pt-2 pb-4">
        <div className="rounded-md h-full overflow-hidden flex flex-col bg-slate-900">
          {/* Header */}
          <div className="px-5 pt-4 pb-3 border-b border-slate-700 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700">
            <h2 className="text-xl font-bold text-white mb-0.5">Fault Tree Analysis</h2>
            <p className="text-slate-300 text-sm">Interactive fault tree diagram showing failure mode relationships and risk levels</p>
          </div>

          {/* Fault Tree Analysis: 좌측 테이블, 우측 다이어그램 */}
          <div className="flex-1 grid grid-cols-12 gap-4 p-4">
            {/* Left: Analysis Table (40%) */}
            <div className="col-span-12 lg:col-span-5 border border-slate-700 rounded-lg overflow-hidden bg-slate-800" style={{ height: '70vh' }}>
              <FaultTreeAnalysisTable riskId={Number(riskId)} maxHeightClass="max-h-[70vh]" />
            </div>
            {/* Right: Diagram (60%) */}
            <div className="col-span-12 lg:col-span-7 border border-slate-700 rounded-lg overflow-hidden bg-slate-800" style={{ height: '70vh' }}>
              <div className="h-full">
                <FaultTreeDiagram riskId={Number(riskId)} finalGoal={risk.finalGoal} />
              </div>
            </div>
          </div>

          {/* Legend */}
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
      
      {/* Floating AI ChatBot */}
      <div className="fixed bottom-4 left-4 z-50">
        <AIChatBot
          isOpen={true}
          onClose={() => {}}
          riskId={Number(riskId)}
        />
      </div>
    </Layout>
  );
} 