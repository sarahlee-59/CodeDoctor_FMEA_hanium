import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FMEATableView from '../../../features/riskDetail/fmeaTable/FMEATableView';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import AIChatBot from '../../../shared/ui/AIChatBot';

export default function FMEATablePage() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const parsedRiskId = typeof riskId === 'string' ? parseInt(riskId, 10) : null;
  
  const { risk, steps, isLoading, error, updateRiskInfo } = useRiskDetail(parsedRiskId);
  const propertyModal = useModal(false);
  const [activeTab, setActiveTab] = useState('fmea-table');

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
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
        activeTab={activeTab}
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

  const handlePropertySave = (formData: any) => {
    updateRiskInfo(formData);
    propertyModal.close();
  };

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab={activeTab}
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
      <div className="h-full">
        <FMEATableView 
          riskId={risk.id}
          riskName={risk.name}
          steps={steps}
          onStepsUpdate={(updatedSteps) => updateRiskInfo({ steps: updatedSteps })}
        />
      </div>
      
      {/* Floating AI ChatBot */}
      <div className="fixed bottom-4 left-4 z-50">
        <AIChatBot
          isOpen={true}
          onClose={() => {}}
          riskId={parsedRiskId || undefined}
        />
      </div>
    </Layout>
  );
} 