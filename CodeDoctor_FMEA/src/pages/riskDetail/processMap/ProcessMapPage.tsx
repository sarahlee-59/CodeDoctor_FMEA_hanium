import { useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import useModal from '../../../shared/hooks/useModal';
import RiskStepsView from '../../../features/riskDetail/processMap/RiskStepsView';
import RiskFlowChartView from '../../../features/riskDetail/processMap/RiskFlowChartView';
import { useRiskDataFlow } from '../../../features/riskDetail/processMap/hooks/useRiskDataFlow';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import FailureModeRecommendationModal from '../../../shared/ui/FailureModeRecommendationModal';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import AIChatBot from '../../../shared/ui/AIChatBot';
import { 
  FiFolder, 
  FiBarChart, 
  FiAlertTriangle, 
  FiTrendingUp,
  FiCalendar,
  FiUsers,
  FiTarget,
  FiZap
} from 'react-icons/fi';
import type { FailureModeRecommendation, TreeNodeData } from '../../../entities/risk/model';

export default function ProcessMapPage() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const parsedRiskId = typeof riskId === 'string' ? parseInt(riskId, 10) : null;
  
  const { risk, steps, isLoading, error, updateRiskInfo } = useRiskDetail(parsedRiskId);
  const propertyModal = useModal(false);
  const failureModeRecommendationModal = useModal(false);
  const [activeTab, setActiveTab] = useState('process-map');
  const [selectedItem, setSelectedItem] = useState<{
    type: 'majorProcess' | 'step' | 'failureMode';
    majorProcessIndex?: number;
    stepIndex?: number;
    itemIndex?: number;
    isClosing?: boolean;
  } | null>(null);
  
  // 🎯 AI 제목 추천 함수들을 저장할 ref
  const aiFunctionsRef = useRef<{
    suggestTitleForNode: (nodeId: string) => Promise<{ ok: boolean; message?: string }>;
    suggestTitlesForChildren: (parentId: string) => Promise<void>;
  } | null>(null);
  
  // 🎯 선택된 노드 ID 상태
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // 🎯 강제 리렌더링을 위한 refreshKey 추가
  const [refreshKey, setRefreshKey] = useState(0);

  // 🎯 데이터 플로우 훅 사용 - 항상 최상위에서 호출
  const {
    flatItems,
    rtUpdateEnabled,
    setRtUpdateEnabled,
    handleDataUpdate,
    refreshData
  } = useRiskDataFlow({ riskId: parsedRiskId || 0, steps: steps || [] });

  // 🎯 트리 데이터 새로고침 함수 추가
  const refreshTree = useCallback(() => {
    console.log('🔄 트리 데이터 새로고침 실행');
    refreshData();
    setRefreshKey(prev => prev + 1); // 강제 리렌더링
  }, [refreshData]);

  // 🎯 AI 모달에서 변경사항 적용 후 호출될 콜백
  const handleAfterApply = useCallback((opts?: { expandId?: string }) => {
    console.log('🎯 AI 모달에서 변경사항 적용됨, 트리 새로고침 실행', opts);
    refreshTree();
    
    // 새로 추가된 노드의 부모를 자동으로 펼치기
    if (opts?.expandId) {
      // RiskStepsView에서 expandedIds를 관리하므로 여기서는 로그만 출력
      console.log('🎯 새로 추가된 노드의 부모 ID:', opts.expandId);
    }
  }, [refreshTree]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskId}/fault_tree`);
    }
  };

  // 🎯 RT-Update 토글 핸들러
  const handleRtUpdateToggle = (enabled: boolean) => {
    setRtUpdateEnabled(enabled);
    console.log(`🔄 RT-Update ${enabled ? '활성화' : '비활성화'}`);
  };



  // 🎯 추천사항 채택 처리
  const handleAdoptRecommendation = (recommendation: FailureModeRecommendation) => {
    console.log('채택된 추천사항:', recommendation);
    // TODO: 실제 FMEA 데이터에 추가하는 로직 구현
    // 여기서는 간단히 콘솔에 로그만 출력
  };

  // 대시보드 통계 계산
  const calculateStats = () => {
    if (!steps || !flatItems) {
      return {
        totalMajorProcesses: 0,
        totalSteps: 0,
        totalFailureModes: 0,
        completionRate: 0
      };
    }

    const majorProcesses = flatItems.filter(item => item.level === 0 && item.isFolder);
    const allSteps = flatItems.filter(item => item.level > 0 && item.isFolder);
    const failureModes = flatItems.filter(item => item.level > 1 && !item.isFolder).length;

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

  // 🎯 flatItems를 TreeNodeData 형태로 변환
  const getTreeNodeData = (): TreeNodeData[] => {
    if (!flatItems) return [];
    
    return flatItems.map(item => ({
      id: item.id,
      riskId: item.riskId,
      name: item.name,
      level: item.level,
      parentId: item.parentId,
      isFolder: item.isFolder,
      order: item.order,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      fmeaData: item.fmeaData,
    }));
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
        title="프로세스 단계별 구조 및 관리"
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
      title="프로세스 단계별 구조 및 관리"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      disabledTabs={['ai-failure-modes']}
      // 🎯 AI 제목 추천 함수들 전달
      onSuggestTitleForNode={async (nodeId: string) => {
        if (aiFunctionsRef.current) {
          return await aiFunctionsRef.current.suggestTitleForNode(nodeId);
        }
        return { ok: false, message: 'AI 함수를 찾을 수 없습니다.' };
      }}

      selectedNodeId={selectedNodeId}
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
        <>
          <PropertySettingModal
            isOpen={propertyModal.isOpen}
            onClose={propertyModal.close}
            onSave={handlePropertySave}
            initialData={risk}
            isImported={false}
            isNew={false}
          />
          <FailureModeRecommendationModal
            isOpen={failureModeRecommendationModal.isOpen}
            onClose={failureModeRecommendationModal.close}
            nodes={getTreeNodeData()}
            onAdoptRecommendation={handleAdoptRecommendation}
          />
        </>
      }
    >
      <div className="flex flex-col h-full w-full">
        {/* 메인 컨텐츠 영역 */}
        <div className="flex-1 flex">
          {/* 메인 컨텐츠 - 두 뷰 동시 표시 (40:60 비율) */}
          <div className="flex-1 p-6 bg-slate-900">
            <div className="flex gap-6 h-full">
              {/* Process Steps View - 40% */}
              <div className="w-2/5">
                <RiskStepsView 
                  ref={aiFunctionsRef}
                  steps={steps || []} 
                  riskId={risk.id}
                  onStepUpdate={(updatedSteps) => updateRiskInfo({ steps: updatedSteps })}
                  selectedItem={selectedItem}
                  onItemSelect={setSelectedItem}
                  onDataUpdate={handleDataUpdate}
                  rtUpdateEnabled={rtUpdateEnabled}
                  onSelectedNodeChange={setSelectedNodeId}
                  // 🎯 AI 제목 추천 함수들 전달
                  onSuggestTitleForNode={async (nodeId: string) => {
                    if (aiFunctionsRef.current) {
                      return await aiFunctionsRef.current.suggestTitleForNode(nodeId);
                    }
                    return { ok: false, message: 'AI 함수를 찾을 수 없습니다.' };
                  }}
                  // 🎯 헤더 제목과 소제목 전달
                  headerTitle="Process Steps"
                  subtitle="프로세스 단계별 구조 및 관리"
                  onAfterApply={handleAfterApply}
                />
              </div>

              {/* Flow Visualization View - 60% */}
              <div className="w-3/5">
                <RiskFlowChartView 
                  flatItems={flatItems}
                  selectedRisk={risk.name}
                  finalGoal={risk.finalGoal}
                  selectedItem={selectedItem}
                  onItemSelect={setSelectedItem}
                  rtUpdateEnabled={rtUpdateEnabled}
                  onRtUpdateToggle={handleRtUpdateToggle}
                  // 🎯 헤더 제목과 소제목 전달
                  headerTitle="Flow Visualization"
                  subtitle="전체 프로세스 플로우 시각화"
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

                  <button className="w-full text-left px-2 py-1.5 text-xs text-slate-200 hover:bg-slate-600 rounded-md transition-colors">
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
                      {risk.updated ? new Date(risk.updated).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-300">Next Due</span>
                    <span className="text-xs font-medium text-slate-100">
                      {risk.nextDueDate ? new Date(risk.nextDueDate).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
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
          riskId={parsedRiskId || undefined}
        />
      </div>
    </Layout>
  );
} 