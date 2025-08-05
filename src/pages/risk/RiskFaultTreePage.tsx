
import { useNavigate, useParams } from 'react-router-dom';
import type { RiskData } from '../../entities/risk/model';
import { useRiskDetail } from '../../features/riskDetail/model/useRiskDetail';
import FaultTreeDiagram from '../../features/riskDetail/ui/FaultTreeDiagram';

import PropertySettingModal from '../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../shared/hooks/useModal';
import Layout from '../../app/layout';

export default function RiskFaultTreePage() {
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
    navigate('/risk');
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

          {/* Legend - 이제 다이어그램 자체에 포함됨 */}
          <div className="mt-4 bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-700 mb-3">사용법</h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p>• 노드를 클릭하면 상세 정보를 확인할 수 있습니다</p>
              <p>• Failure Mode 노드를 클릭하면 RPN 정보가 표시됩니다</p>
              <p>• 다이어그램은 스크롤하여 전체를 탐색할 수 있습니다</p>
              <p>• 범례와 통계는 다이어그램 위에 표시됩니다</p>
            </div>
          </div>
        </div>
      </div>
      
      <PropertySettingModal
        isOpen={propertyModal.isOpen}
        onClose={propertyModal.close}
        onSave={handlePropertySave}
        initialData={risk}
        isImported={false}
        isNew={false}
      />
    </Layout>
  );
}
