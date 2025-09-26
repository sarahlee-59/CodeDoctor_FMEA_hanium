import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem/api';
import { FiFolder, FiFile, FiChevronDown, FiGrid, FiList } from 'react-icons/fi';
import RiskFlowChartView from '../../riskDetail/processMap/RiskFlowChartView/RiskFlowChartView';

interface ProcessMapSectionProps {
  riskGroupId: number;
}

export default function ProcessMapSection({ riskGroupId }: ProcessMapSectionProps) {
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'flowchart'>('hierarchy');
  
  // Flat Items ������ ��ȸ
  const { data: flatItems, isLoading } = useQuery({
    queryKey: ['flatItems', riskGroupId],
    queryFn: () => getFlatItemsForRiskGroup(riskGroupId),
    enabled: !!riskGroupId
  });

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p className="text-slate-400">Loading process map data...</p>
      </div>
    );
  }

  if (!flatItems || flatItems.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400">No process map data available.</p>
      </div>
    );
  }

  // �������� ������ ���� �Լ�
  const buildHierarchy = (items: any[], parentId: string | null = null): any[] => {
    return items
      .filter(item => item.parentId === parentId)
      .sort((a, b) => a.order - b.order) // order �������� ����
      .map(item => ({
        ...item,
        children: buildHierarchy(items, item.id)
      }));
  };

  const hierarchicalData = buildHierarchy(flatItems);

  // �������� ������ �Լ�
  const renderHierarchy = (items: any[], level: number = 0) => {
    return items.map((item) => (
      <div key={item.id} className="w-full">
        {/* ������ �� */}
        <div 
          className={`flex items-center p-3 border-b border-slate-600 ${
            level === 0 ? 'bg-slate-800' : 
            level === 1 ? 'bg-slate-700' : 'bg-slate-600'
          }`}
          style={{ paddingLeft: `${level * 24 + 16}px` }}
        >
          {/* ������ */}
          <div className="mr-3">
            {item.isFolder ? (
              <FiFolder className={`w-4 h-4 ${
                level === 0 ? 'text-blue-400' : 
                level === 1 ? 'text-green-400' : 'text-yellow-400'
              }`} />
            ) : (
              <FiFile className="w-4 h-4 text-red-400" />
            )}
          </div>

          {/* ��Ӵٿ� ȭ��ǥ (������ ��쿡��) */}
          {item.isFolder && item.children && item.children.length > 0 && (
            <FiChevronDown className="w-4 h-4 text-slate-400 mr-2" />
          )}

          {/* ������ �̸� */}
          <span className={`font-medium ${
            level === 0 ? 'text-blue-200' : 
            level === 1 ? 'text-green-200' : 
            item.isFolder ? 'text-yellow-200' : 'text-red-200'
          }`}>
            {item.order + 1} - {item.name}
          </span>

          {/* �߰� ���� */}
          <div className="ml-auto flex items-center space-x-4 text-xs text-slate-400">
            {item.isFolder && (
              <span className="px-2 py-1 bg-slate-600 rounded">
                {item.children?.length || 0} items
              </span>
            )}
            {!item.isFolder && (
              <span className="px-2 py-1 bg-red-600/20 text-red-300 rounded">
                Failure Mode
              </span>
            )}
          </div>
        </div>

        {/* �ڽ� �����۵� (�׻� ǥ��) */}
        {item.children && item.children.length > 0 && (
          <div className="w-full">
            {renderHierarchy(item.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">Process Map</h3>
      
      {/* ���� �� */}
      <div className="flex space-x-1 mb-4 bg-slate-700 rounded-lg p-1">
        <button
          onClick={() => setActiveTab('hierarchy')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'hierarchy'
              ? 'bg-slate-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FiList className="w-4 h-4" />
          <span>Hierarchy View</span>
        </button>
        <button
          onClick={() => setActiveTab('flowchart')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'flowchart'
              ? 'bg-slate-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FiGrid className="w-4 h-4" />
          <span>Flowchart View</span>
        </button>
      </div>

      {/* �� ���� */}
      {activeTab === 'hierarchy' ? (
        /* Process Map Hierarchy */
        <div className="bg-slate-800 rounded-lg overflow-hidden border border-slate-600">
          {/* ��� */}
          <div className="bg-slate-900 px-4 py-3 border-b border-slate-600">
            <div className="flex items-center justify-between">
              <h4 className="text-slate-200 font-medium">Process Structure</h4>
              <div className="text-xs text-slate-400">
                Total Items: {flatItems.length}
              </div>
            </div>
          </div>

          {/* �������� ���� */}
          <div className="max-h-[600px] overflow-y-auto">
            {renderHierarchy(hierarchicalData)}
          </div>

          {/* ��� ���� */}
          <div className="bg-slate-900 px-4 py-3 border-t border-slate-600">
            <div className="grid grid-cols-4 gap-4 text-xs text-slate-400">
              <div className="text-center">
                <div className="text-blue-400 font-medium">
                  {flatItems.filter(item => item.level === 0 && item.isFolder).length}
                </div>
                <div>Major Processes</div>
              </div>
              <div className="text-center">
                <div className="text-green-400 font-medium">
                  {flatItems.filter(item => item.level === 1 && item.isFolder).length}
                </div>
                <div>Process Steps</div>
              </div>
              <div className="text-center">
                <div className="text-yellow-400 font-medium">
                  {flatItems.filter(item => item.level === 2 && item.isFolder).length}
                </div>
                <div>Sub Steps</div>
              </div>
              <div className="text-center">
                <div className="text-red-400 font-medium">
                  {flatItems.filter(item => item.level === 2 && !item.isFolder).length}
                </div>
                <div>Failure Modes</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Flowchart View - ReactFlow ��� */
        <div className="bg-slate-800 rounded-lg overflow-hidden border border-slate-600">
          {/* ��� */}
          <div className="bg-slate-900 px-4 py-3 border-b border-slate-600">
            <div className="flex items-center justify-between">
              <h4 className="text-slate-200 font-medium">Process Flow Visualization</h4>
              <div className="text-xs text-slate-400">
                Interactive Fishbone Diagram
              </div>
            </div>
          </div>

          {/* ReactFlow Flowchart ���� */}
          <div className="h-[600px] w-full">
            <RiskFlowChartView
              flatItems={flatItems}
              selectedRisk={undefined}
              finalGoal="Successful Treatment"
              selectedItem={undefined}
              onItemSelect={() => {}}
              rtUpdateEnabled={false}
              onRtUpdateToggle={() => {}}
            />
          </div>
        </div>
      )}
    </div>
  );
}
