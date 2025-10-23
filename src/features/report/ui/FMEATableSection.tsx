import { useQuery } from '@tanstack/react-query';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem/api';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData/api';

interface FMEATableSectionProps {
  riskGroupId: number;
}

export default function FMEATableSection({ riskGroupId }: FMEATableSectionProps) {
  // Flat Items ������ ��ȸ
  const { data: flatItems, isLoading: flatItemsLoading } = useQuery({
    queryKey: ['flatItems', riskGroupId],
    queryFn: () => getFlatItemsForRiskGroup(riskGroupId),
    enabled: !!riskGroupId
  });

  // FMEA ������ ��ȸ
  const { data: fmeaItems, isLoading: fmeaLoading } = useQuery({
    queryKey: ['fmeaItems', riskGroupId],
    queryFn: () => getFMEAItemsForRiskGroup(riskGroupId),
    enabled: !!riskGroupId
  });

  const isLoading = flatItemsLoading || fmeaLoading;

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto mb-4"></div>
        <p className="text-slate-400">Loading FMEA data...</p>
      </div>
    );
  }

  if (!flatItems || flatItems.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400">No FMEA data available.</p>
      </div>
    );
  }

  // Failure Mode �����۵鸸 ���͸��ϰ� Major Process Order�� ����
  const failureModes = flatItems
    .filter(item => item.level === 2 && !item.isFolder)
    .map(mode => {
      const parentStep = flatItems.find(item => item.id === mode.parentId);
      const majorProcess = parentStep ? flatItems.find(item => item.id === parentStep.parentId) : null;
      
      return {
        ...mode,
        parentStep,
        majorProcess,
        majorProcessOrder: majorProcess?.order || 0,
        stepOrder: parentStep?.order || 0
      };
    })
    .sort((a, b) => {
      // Major Process Order�� ���� ����
      if (a.majorProcessOrder !== b.majorProcessOrder) {
        return a.majorProcessOrder - b.majorProcessOrder;
      }
      // ���� Major Process �������� Step Order�� ����
      if (a.stepOrder !== b.stepOrder) {
        return a.stepOrder - b.stepOrder;
      }
      // ���������� Failure Mode�� stepOrder�� ����
      return (a.stepOrder || 0) - (b.stepOrder || 0);
    });

  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-4">FMEA Table Analysis</h3>
      
      {/* FMEA Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-700 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">{failureModes.length}</div>
          <div className="text-sm text-slate-300">Total Failure Modes</div>
        </div>
        <div className="bg-slate-700 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-400">
            {fmeaItems ? fmeaItems.length : 0}
          </div>
          <div className="text-sm text-slate-300">FMEA Items</div>
        </div>
        <div className="bg-slate-700 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">
            {fmeaItems ? Math.round(fmeaItems.reduce((sum, item) => sum + (Number(item.avgO) || 0), 0) / fmeaItems.length) : 0}
          </div>
          <div className="text-sm text-slate-300">Avg Occurrence</div>
        </div>
        <div className="bg-slate-700 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-red-400">
            {fmeaItems ? Math.round(fmeaItems.reduce((sum, item) => sum + (Number(item.avgS) || 0), 0) / fmeaItems.length) : 0}
          </div>
          <div className="text-sm text-slate-300">Avg Severity</div>
        </div>
      </div>

      {/* FMEA Table */}
      <div className="bg-slate-700 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-800">
                <th className="text-left p-3 text-slate-300">Major Process</th>
                <th className="text-left p-3 text-slate-300">Failure Mode</th>
                <th className="text-left p-3 text-slate-300">Process Step</th>
                <th className="text-center p-3 text-slate-300">O</th>
                <th className="text-center p-3 text-slate-300">S</th>
                <th className="text-center p-3 text-slate-300">D</th>
                <th className="text-center p-3 text-slate-300">RPN</th>
                <th className="text-left p-3 text-slate-300">Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {failureModes.map((mode) => {
                const fmeaItem = fmeaItems?.find(fmea => fmea.flatItemId === mode.id);
                
                if (!fmeaItem) return null;

                const occurrence = Number(fmeaItem.avgO) || 1;
                const severity = Number(fmeaItem.avgS) || 1;
                const detection = Number(fmeaItem.avgD) || 1;
                const rpn = Math.round((occurrence * severity * detection) * 10) / 10;

                const getRiskLevel = (rpn: number) => {
                  if (rpn >= 100) return { text: 'High', color: 'text-red-400' };
                  if (rpn >= 50) return { text: 'Medium', color: 'text-yellow-400' };
                  return { text: 'Low', color: 'text-green-400' };
                };

                const riskLevel = getRiskLevel(rpn);

                return (
                  <tr key={mode.id} className="border-b border-slate-600 hover:bg-slate-600">
                    <td className="p-3 text-slate-300">
                      {mode.majorProcess ? `${(mode.majorProcess.order || 0) + 1} - ${mode.majorProcess.name}` : 'N/A'}
                    </td>
                    <td className="p-3 text-white font-medium">{mode.name}</td>
                    <td className="p-3 text-slate-300">{mode.parentStep?.name || 'N/A'}</td>
                    <td className="p-3 text-center text-slate-300">{occurrence}</td>
                    <td className="p-3 text-center text-slate-300">{severity}</td>
                    <td className="p-3 text-center text-slate-300">{detection}</td>
                    <td className="p-3 text-center text-white font-bold">{rpn}</td>
                    <td className={`p-3 font-medium ${riskLevel.color}`}>{riskLevel.text}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Distribution */}
      {fmeaItems && fmeaItems.length > 0 && (
        <div className="mt-6 bg-slate-700 rounded-lg p-4">
          <h4 className="text-purple-400 font-medium mb-3">Risk Distribution</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-400">
                            {fmeaItems.filter(item => {
              const rpn = Math.round(((Number(item.avgO) || 1) * (Number(item.avgS) || 1) * (Number(item.avgD) || 1)) * 10) / 10;
              return rpn < 50;
            }).length}
              </div>
              <div className="text-slate-300">Low Risk Items</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400">
                            {fmeaItems.filter(item => {
              const rpn = Math.round(((Number(item.avgO) || 1) * (Number(item.avgS) || 1) * (Number(item.avgD) || 1)) * 10) / 10;
              return rpn >= 50 && rpn < 100;
            }).length}
              </div>
              <div className="text-slate-300">Medium Risk Items</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-400">
                            {fmeaItems.filter(item => {
              const rpn = Math.round(((Number(item.avgO) || 1) * (Number(item.avgS) || 1) * (Number(item.avgD) || 1)) * 10) / 10;
              return rpn >= 100;
            }).length}
              </div>
              <div className="text-slate-300">High Risk Items</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
