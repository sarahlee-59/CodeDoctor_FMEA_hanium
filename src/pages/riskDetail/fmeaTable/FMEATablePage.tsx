import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FMEATableView from '../../../features/riskDetail/fmeaTable/FMEATableView';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import AIChatbotFloatingButton from '../../../widgets/AIChatbotFloatingButton';

export default function FMEATablePage() {
  const { riskGroupId } = useParams();
  const navigate = useNavigate();
  const parsedRiskGroupId = typeof riskGroupId === 'string' ? parseInt(riskGroupId, 10) : null;
  
  const { riskGroup, flatItems, isLoading, error, updateRiskGroupInfo } = useRiskDetail(parsedRiskGroupId);
  const propertyModal = useModal(false);
  const [activeTab, setActiveTab] = useState('fmea-table');
  const [refreshKey, setRefreshKey] = useState(0);

  // AI ChatBot에서 데이터 추가 시 자동 새로고침
  useEffect(() => {
    const handleDataUpdate = (event: CustomEvent) => {
      if (event.detail?.riskGroupId === parsedRiskGroupId) {
        console.log('🔄 FMEA 데이터 업데이트 감지, 컴포넌트 새로고침');
        setRefreshKey(prev => prev + 1);
      }
    };

    window.addEventListener('fmea-data-updated', handleDataUpdate as EventListener);
    
    return () => {
      window.removeEventListener('fmea-data-updated', handleDataUpdate as EventListener);
    };
  }, [parsedRiskGroupId]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskGroupId}/process_map`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskGroupId}/fault_tree`);
    } else if (tab === 'report') {
      navigate(`/riskGroup/${riskGroupId}/report`);
    }
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab={activeTab}
        onTabChange={handleTabChange}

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
          key={refreshKey}
          riskGroupId={riskGroup.id}
          flatItems={flatItems}
        />
      </div>
      
      {/* AI 챗봇 버튼 (RiskGroupDetail 내부에서만 표시) */}
      <AIChatbotFloatingButton />
    </Layout>
  );
} 