import { useNavigate, useParams } from 'react-router-dom';
import type { RiskData } from '../../../entities/risk/model';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FaultTreeDiagram from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeDiagram';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Layout from '../../../app/layout';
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
        disabledTabs={['ai-failure-modes', 'report']}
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
        disabledTabs={['ai-failure-modes', 'report']}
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
      disabledTabs={['ai-failure-modes', 'report']}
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
      <div className="flex-1 border border-gray-200 rounded-md overflow-hidden bg-[#e9f5fe] px-4 pt-4 pb-4 mt-20">
        <div className="bg-white rounded-md shadow h-full p-6 overflow-hidden flex flex-col">
          
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-2">
              Fault Tree Analysis
            </h2>
            <p className="text-gray-600">
              Interactive fault tree diagram showing failure mode relationships and risk levels
            </p>
          </div>

          {/* Fault Tree Visualization Area */}
          <div className="flex-1 border border-gray-200 rounded-lg overflow-hidden">
            <FaultTreeDiagram riskId={Number(riskId)} finalGoal={risk.finalGoal} />
          </div>

          {/* Legend */}
          <div className="mt-4 bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Legend</h3>
            <div className="flex flex-wrap gap-4 text-xs text-gray-600">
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
    </Layout>
  );
} 