import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../features/riskDetail/model/useRiskDetail';
import useModal from '../../shared/hooks/useModal';
import SelectedRiskInfo from '../../features/riskDetail/ui/SelectedRiskInfo';
import PropertySettingModal from '../../features/riskGroup/ui/PropertySettingModal';
import Layout from '../../app/layout';
import Toolbar from '../../widgets/Toolbar';

export default function RiskProcessMapPage() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const parsedRiskId = typeof riskId === 'string' ? parseInt(riskId, 10) : null;
  
  const { risk, steps, isLoading, error, updateRiskInfo } = useRiskDetail(parsedRiskId);
  const propertyModal = useModal(false);
  const [activeTab, setActiveTab] = useState('process-map');

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskId}/fault_tree`);
    }
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab={activeTab}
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
        activeTab={activeTab}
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

  const handlePropertySave = (formData: any) => {
    updateRiskInfo(formData);
    
    // Risk ID는 변경되지 않으므로 별도 네비게이션 불필요
    // (이름만 변경되어도 같은 페이지에 유지)
    
    propertyModal.close();
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab={activeTab}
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
      <div className="h-full">
        <SelectedRiskInfo 
          steps={steps} 
          selectedRisk={risk.name} 
          riskId={risk.id}
          finalGoal={risk.finalGoal}
          onStepsUpdate={(updatedSteps) => updateRiskInfo({ steps: updatedSteps })}
        />
      </div>
    </Layout>
  );
} 