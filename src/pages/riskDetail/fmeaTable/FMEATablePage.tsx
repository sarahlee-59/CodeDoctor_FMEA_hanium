import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FMEATableView from '../../../features/riskDetail/fmeaTable/FMEATableView';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';

export default function FMEATablePage() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const parsedRiskId = typeof riskId === 'string' ? parseInt(riskId, 10) : null;
  
  const { riskGroup, flatItems, isLoading, error, updateRiskGroupInfo } = useRiskDetail(parsedRiskId);
  const propertyModal = useModal(false);
  const [activeTab, setActiveTab] = useState('fmea-table');

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskId}/fault_tree`);
    } else if (tab === 'report') {
      navigate(`/riskGroup/${riskId}/report`);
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

  if (error || !riskGroup) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab={activeTab}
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

  const handlePropertySave = (formData: any) => {
    updateRiskGroupInfo(formData);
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
      <div className="h-full">
        <FMEATableView 
          riskId={riskGroup.id}
          failureModes={[]}
          onUpdate={() => {}}
          flatItems={flatItems}
        />
      </div>
    </Layout>
  );
} 