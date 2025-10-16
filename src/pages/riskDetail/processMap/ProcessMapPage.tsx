import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import useModal from '../../../shared/hooks/useModal';
import RiskStepsContainer from '../../../features/riskDetail/processMap/RiskStepsView/RiskStepsContainer';
import RiskFlowChartView from '../../../features/riskDetail/processMap/RiskFlowChartView/RiskFlowChartView';
import { useRiskDataFlow } from '../../../features/riskDetail/processMap/hooks/useRiskDataFlow';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import LevelTagManagementModal from '../../../shared/ui/LevelTagManagementModal';
// import { applyConsistentPrefixToFlatItems } from '../../../shared/utils/prefixManager';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import AIChatbotFloatingButton from '../../../widgets/AIChatbotFloatingButton';

import { 
  FiFolder, 
  FiBarChart, 
  FiAlertTriangle, 
  FiTrendingUp,
  FiCalendar,
  FiUsers,
  FiTarget
} from 'react-icons/fi';

export default function ProcessMapPage() {
  const { riskGroupId } = useParams();
  const navigate = useNavigate();
  const parsedRiskGroupId = typeof riskGroupId === 'string' ? parseInt(riskGroupId, 10) : null;
  
  const { riskGroup, flatItems, isLoading, error, isDataLoaded, updateRiskGroupInfo } = useRiskDetail(parsedRiskGroupId);
  const propertyModal = useModal(false);
  const levelTagModal = useModal(false);
  const [activeTab, setActiveTab] = useState('process-map');
  // const [refreshKey, setRefreshKey] = useState(0);
  const [selectedItem, setSelectedItem] = useState<{
    type: 'majorProcess' | 'step' | 'failureMode';
    majorProcessIndex?: number;
    stepIndex?: number;
    itemIndex?: number;
    isClosing?: boolean;
  } | null>(null);

  // AI ChatBot에서 데이터 추가 시 자동 새로고침
  useEffect(() => {
    const handleDataUpdate = (event: CustomEvent) => {
      if (event.detail?.riskGroupId === parsedRiskGroupId) {
        console.log('🔄 Process Map 데이터 업데이트 감지, 컴포넌트 새로고침');
        // setRefreshKey(prev => prev + 1);
      }
    };

    window.addEventListener('fmea-data-updated', handleDataUpdate as EventListener);
    
    return () => {
      window.removeEventListener('fmea-data-updated', handleDataUpdate as EventListener);
    };
  }, [parsedRiskGroupId]);

  // 🎯 데이터 플로우 훅 사용 - 항상 최상위에서 호출
  const {
    flatItems: flowFlatItems,
    rtUpdateEnabled,
    setRtUpdateEnabled,
    handleDataUpdate
  } = useRiskDataFlow({ riskGroupId: parsedRiskGroupId || 0, flatItems: flatItems || [] });

  // 🔍 새로고침 시 데이터 무결성 검증
  useEffect(() => {
    // localStorage 직접 확인
    const rawFlatItems = localStorage.getItem('flat_items');
    const rawRiskGroups = localStorage.getItem('risk_groups');
    
    if (rawFlatItems) {
      try {
        JSON.parse(rawFlatItems);
      } catch (e) {
        console.error('Failed to parse flat_items:', e);
      }
    }
    
    if (rawRiskGroups) {
      try {
        JSON.parse(rawRiskGroups);
      } catch (e) {
        console.error('Failed to parse risk_groups:', e);
      }
    }
  }, [parsedRiskGroupId, isDataLoaded, flatItems]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskGroupId}/fmea_table`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskGroupId}/fault_tree`);
    } else if (tab === 'report') {
      navigate(`/riskGroup/${riskGroupId}/report`);
    }
  };

  // 🎯 RT-Update 토글 핸들러
  const handleRtUpdateToggle = (enabled: boolean) => {
    setRtUpdateEnabled(enabled);
    console.log(`🔄 RT-Update ${enabled ? '활성화' : '비활성화'}`);
  };

  // 대시보드 통계 계산
  const calculateStats = () => {
    if (!flatItems) {
      return {
        totalMajorProcesses: 0,
        totalSteps: 0,
        totalFailureModes: 0,
        completionRate: 0
      };
    }

    const majorProcesses = flatItems.filter(item => item.level === 0 && item.isFolder);
    const allSteps = flatItems.filter(item => item.level > 0 && item.isFolder);
    const failureModes = flatItems.filter(item => item.level === 2 && !item.isFolder).length;

    const completionRate = majorProcesses.length > 0 
      ? Math.round((majorProcesses.length / Math.max(majorProcesses.length, 1)) * 100)
      : 0;

    return {
      totalMajorProcesses: majorProcesses.length,
      totalSteps: allSteps.length,
      totalFailureModes: failureModes,
      completionRate
    };
  };

  const stats = calculateStats();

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
          onLevelTagManagement={() => levelTagModal.open()}
          patientsPerYear={1000}
          period={1}
          currency={'$'}
          nextDueDate={''}
          note={riskGroup.description}
          updated={riskGroup.updatedAt}
        />
      }
      modals={
        <>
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
          <LevelTagManagementModal
            isOpen={levelTagModal.isOpen}
            onClose={levelTagModal.close}
            riskGroupId={riskGroup.id}
          />
        </>
      }
          >
        <div className="flex flex-col h-full w-full">
            {/* 메인 컨텐츠 영역 */}
            <div className="flex-1 flex">
              {/* 메인 컨텐츠 - 두 뷰 동시 표시 (40:60 비율) */}
              <div className="flex-1 p-6">
                <div className="flex gap-6 h-full">
                  {/* Process Steps View - 40% */}
                  <div className="w-2/5">
                    <RiskStepsContainer 
                      flatItems={flatItems || []} 
                      riskGroupId={riskGroup.id}
                      isDataLoaded={isDataLoaded}
                      onFlatItemUpdate={(updatedFlatItems) => {
                        // flatItems는 별도로 관리되므로 여기서는 처리하지 않음
                        console.log('Flat items updated:', updatedFlatItems);
                      }}
                      selectedItem={selectedItem}
                      onItemSelect={setSelectedItem}
                      onDataUpdate={handleDataUpdate}
                      rtUpdateEnabled={rtUpdateEnabled}
                    />
                  </div>

               {/* Flow Visualization View - 60% */}
               <div className="w-3/5">
                 <RiskFlowChartView 
                   flatItems={flowFlatItems}
                   selectedRisk={riskGroup.name}
                   finalGoal={'Successful Treatment'}
                   selectedItem={selectedItem}
                   onItemSelect={setSelectedItem}
                   rtUpdateEnabled={rtUpdateEnabled}
                   onRtUpdateToggle={handleRtUpdateToggle}
                   riskGroupId={parsedRiskGroupId || undefined}
                 />
               </div>
             </div>
           </div>
         </div>

         {/* 사이드바 - 통계 및 개요 (하단으로 이동) */}
         <div className="h-48 bg-slate-800 border-t border-slate-700 p-4">
           <div className="flex gap-6 h-full">
             {/* 통계 카드들 - 2x2 적층 형식 */}
             <div className="flex flex-col gap-2 w-[400px]">
               {/* 첫 번째 행: Major Processes + Total Steps */}
               <div className="flex gap-3 h-1/2">
                 {/* Major Processes */}
                 <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-2 flex-1">
                   <div className="flex items-center justify-between mb-1">
                     <div className="p-1 bg-blue-900 rounded-lg">
                       <FiFolder className="w-3 h-3 text-blue-300" />
                     </div>
                     <span className="text-lg font-bold text-slate-100">{stats.totalMajorProcesses}</span>
                   </div>
                   <p className="text-xs font-medium text-slate-100">Major Processes</p>
                   <p className="text-xs text-slate-400">Core workflow steps</p>
                 </div>

                 {/* Total Steps */}
                 <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-2 flex-1">
                   <div className="flex items-center justify-between mb-1">
                     <div className="p-1 bg-emerald-900 rounded-lg">
                       <FiBarChart className="w-3 h-3 text-emerald-300" />
                     </div>
                     <span className="text-lg font-bold text-slate-100">{stats.totalSteps}</span>
                   </div>
                   <p className="text-xs font-medium text-slate-100">Total Steps</p>
                   <p className="text-xs text-slate-400">Detailed process steps</p>
                 </div>
               </div>

               {/* 두 번째 행: Failure Modes + Completion Rate */}
               <div className="flex gap-3 h-1/2">
                 {/* Failure Modes */}
                 <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-2 flex-1">
                   <div className="flex items-center justify-between mb-1">
                     <div className="p-1 bg-red-900 rounded-lg">
                       <FiAlertTriangle className="w-3 h-3 text-red-300" />
                     </div>
                     <span className="text-lg font-bold text-slate-100">{stats.totalFailureModes}</span>
                   </div>
                   <p className="text-xs font-medium text-slate-100">Failure Modes</p>
                   <p className="text-xs text-slate-400">Identified risks</p>
                 </div>

                 {/* Completion Rate */}
                 <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-2 flex-1">
                   <div className="flex items-center justify-between mb-1">
                     <div className="p-1 bg-purple-900 rounded-lg">
                       <FiTarget className="w-3 h-3 text-purple-300" />
                     </div>
                     <span className="text-lg font-bold text-slate-100">{stats.completionRate}%</span>
                   </div>
                   <p className="text-xs font-medium text-slate-100">Completion</p>
                   <div className="w-full bg-slate-600 rounded-full h-1 mt-1">
                     <div 
                       className="bg-purple-400 h-1 rounded-full transition-all duration-300" 
                       style={{ width: `${stats.completionRate}%` }}
                     ></div>
                   </div>
                 </div>
               </div>
             </div>

             {/* Quick Actions & Project Overview - 크기 증가 */}
             <div className="flex gap-4 flex-1">
               {/* Quick Actions */}
               <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-4 flex-1">
                 <h3 className="text-base font-semibold text-slate-100 mb-2">Quick Actions</h3>
                 <div className="space-y-1.5">
                   <button className="w-full text-left px-2 py-1.5 text-xs text-slate-200 hover:bg-slate-600 rounded-md transition-colors">
                     <FiCalendar className="w-3 h-3 inline mr-1.5" />
                     Schedule Review
                   </button>
                   <button className="w-full text-left px-2 py-1.5 text-xs text-slate-200 hover:bg-slate-600 rounded-md transition-colors">
                     <FiUsers className="w-3 h-3 inline mr-1.5" />
                     Assign Team
                   </button>
                   <button 
                     onClick={() => navigate(`/riskGroup/${riskGroupId}/report`)}
                     className="w-full text-left px-2 py-1.5 text-xs text-slate-200 hover:bg-slate-600 rounded-md transition-colors"
                   >
                     <FiTrendingUp className="w-3 h-3 inline mr-1.5" />
                     Generate Report
                   </button>
                 </div>
               </div>

               {/* 프로젝트 개요 */}
               <div className="bg-slate-700 rounded-lg shadow-sm border border-slate-600 p-4 flex-1">
                 <h3 className="text-base font-semibold text-slate-100 mb-2">Project Overview</h3>
                 <div className="space-y-2">
                   <div className="flex justify-between items-center">
                     <span className="text-xs text-slate-300">Status</span>
                     <span className="px-2 py-0.5 bg-emerald-900 text-emerald-200 text-xs font-medium rounded-full">
                       Active
                     </span>
                   </div>
                   <div className="flex justify-between items-center">
                     <span className="text-xs text-slate-300">Last Updated</span>
                     <span className="text-xs font-medium text-slate-100">
                       {riskGroup.updatedAt ? new Date(riskGroup.updatedAt).toLocaleDateString() : 'N/A'}
                     </span>
                   </div>
                   <div className="flex justify-between items-center">
                     <span className="text-xs text-slate-300">Next Due</span>
                     <span className="text-xs font-medium text-slate-100">
                       N/A
                     </span>
                   </div>
                 </div>
               </div>
             </div>
           </div>
         </div>
       </div>
       
       {/* AI 챗봇 버튼 (RiskGroupDetail 내부에서만 표시) */}
       <AIChatbotFloatingButton />
      </Layout>
    );
  } 