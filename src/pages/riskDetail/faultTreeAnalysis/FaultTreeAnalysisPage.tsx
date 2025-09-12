import { useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import Layout from '../../../app/layout';
import type { RiskGroup } from '../../../entities/riskGroup';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import FaultTreeAnalysisTable from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeAnalysisTable';
// 다이어그램은 별도 분석 페이지에서 렌더링
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Toolbar from '../../../widgets/Toolbar';
import FaultTreeDiagram from '../../../features/riskDetail/faultTreeAnalysis/FaultTreeDiagram';

export default function FaultTreeAnalysisPage() {
  const { riskGroupId } = useParams<{ riskGroupId: string }>();
  const navigate = useNavigate();
  const propertyModal = useModal();
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  
  const { 
    riskGroup, 
    isLoading, 
    error, 
    updateRiskGroupInfo
  } = useRiskDetail(Number(riskGroupId));

  const handleTabChange = (tab: string) => {
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskGroupId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskGroupId}/fmea_table`);
    }
  };

  // 선택 여부는 다이어그램 표시용으로만 사용합니다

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

  const handleBackToList = () => {
    navigate('/riskGroup');
  };

  const handleEditSettings = () => {
    propertyModal.open();
  };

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
          {/* Header */}
          <div className="px-5 pt-4 pb-3 border-b border-slate-700 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700">
            <h2 className="text-xl font-bold text-white mb-0.5">Fault Tree Analysis</h2>
            <p className="text-slate-300 text-sm">Interactive fault tree diagram showing failure mode relationships and risk levels</p>
          </div>

          {/* 좌: 테이블 / 우: 다이어그램 */}
          <div className="flex-1 p-4 flex flex-row gap-4">
            {/* Left: Table */}
            <div className="flex flex-col border border-slate-700 rounded-lg overflow-hidden bg-slate-800" style={{ width: '45%', height: '70vh' }}>
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-700 bg-slate-900">
                <div className="text-slate-300 text-sm">좌측에서 Failure Modes를 선택하면 우측 다이어그램이 반영됩니다.</div>
              </div>
              <div className="flex-1 overflow-hidden">
                <FaultTreeAnalysisTable
                  riskGroupId={Number(riskGroupId)}
                  maxHeightClass="max-h-[70vh]"
                  onSelectionChange={setSelectedItemIds}
                />
              </div>
            </div>

            {/* Right: Diagram */}
            <div className="flex-1 border border-slate-700 rounded-lg overflow-hidden bg-white" style={{ height: '70vh' }}>
              <FaultTreeDiagram
                riskGroupId={Number(riskGroupId)}
                finalGoal={riskGroup.finalGoal}
                selectedItemIds={selectedItemIds}
                hideProcessSelector={selectedItemIds.length > 0}
              />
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
    </Layout>
  );
} 