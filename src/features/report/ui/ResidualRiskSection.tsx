import React from 'react';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData';
import type { RiskMatrixData, ResidualRiskSummary } from '../types';

interface ResidualRiskSectionProps {
  riskGroupId: number;
  residualRiskMatrix: RiskMatrixData[];
  residualRiskSummary: ResidualRiskSummary;
}

export default function ResidualRiskSection({
  riskGroupId,
  residualRiskMatrix,
  residualRiskSummary
}: ResidualRiskSectionProps) {
  // 데이터가 없는 경우 처리
  if (!residualRiskMatrix || !residualRiskSummary) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400">No residual risk data available.</p>
      </div>
    );
  }

  const { acceptable, unacceptable } = residualRiskSummary;

  return (
    <div>
      {/* Residual Risk Matrix and Summary - 2열 배치 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* 왼쪽: 5x5 그리드 */}
        <div className="flex flex-col items-center justify-center h-full">
          <h3 className="text-lg font-semibold text-white mb-3">Residual Risk Matrix</h3>
          <div className="overflow-x-auto">
            <div className="inline-block min-w-full">
              <table className="border border-slate-600">
                <thead>
                  <tr>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Probability</th>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">
                      <div className="text-center">
                        <div className="font-semibold">Negligible (1)</div>
                      </div>
                    </th>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">
                      <div className="text-center">
                        <div className="font-semibold">Minor (2)</div>
                      </div>
                    </th>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">
                      <div className="text-center">
                        <div className="font-semibold">Moderate (3)</div>
                      </div>
                    </th>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">
                      <div className="text-center">
                        <div className="font-semibold">Critical (4)</div>
                      </div>
                    </th>
                    <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">
                      <div className="text-center">
                        <div className="font-semibold">Catastrophic (5)</div>
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map(prob => (
                    <tr key={prob}>
                      <td className="border border-slate-600 p-2 text-slate-300 text-sm font-medium bg-slate-700">
                        <div className="text-center">
                          <div className="font-semibold">
                            {prob === 5 ? 'Frequent (5)' : 
                             prob === 4 ? 'Probable (4)' : 
                             prob === 3 ? 'Occasional (3)' : 
                             prob === 2 ? 'Remote (2)' : 'Improbable (1)'}
                          </div>
                        </div>
                      </td>
                      {[1, 2, 3, 4, 5].map(sev => {
                        const cellData = residualRiskMatrix.find(item => item.probability === prob && item.severity === sev);
                        // 이미지와 동일한 Acceptable 영역 정의
                        const isAcceptable = (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
                        const bgColor = isAcceptable ? 'bg-green-500/40' : 'bg-red-500/40';
                        
                        // 디버깅을 위한 로그 추가
                        if (cellData && cellData.count > 0) {
                          console.log(`🔍 Cell [${prob},${sev}]: count=${cellData.count}, acceptable=${isAcceptable}`);
                        }
                        
                        return (
                          <td key={sev} className={`border border-slate-600 p-2 text-center ${bgColor}`}>
                            {cellData && cellData.count > 0 ? (
                              <div>
                                <span className="text-white font-bold text-lg block" title={`Probability: ${prob}, Severity: ${sev}`}>
                                  {cellData.count}
                                </span>
                                <span className="text-xs text-slate-300 block">
                                  RPN {prob * sev * 1}-{prob * sev * 10}
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="text-slate-500 block">-</span>
                                <span className="text-xs text-slate-500 block">
                                  RPN {prob * sev * 1}-{prob * sev * 10}
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* FMEA Table Summary Statistics를 Matrix 아래에 배치 */}
          <div className="mt-6 w-full flex justify-center">
            <div className="flex flex-col items-center">
              <h3 className="text-lg font-semibold text-white mb-3">FMEA Table Summary Statistics</h3>
              
              {/* 전체 요약 통계 카드 */}
              {(() => {
                const flatItems = getFlatItemsForRiskGroup(riskGroupId);
                const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
                const failureModeItems = flatItems.filter(item => 
                  item.level === 2 && 
                  !item.isFolder && 
                  fmeaItems.some(fmea => fmea.flatItemId === item.id)
                );
                const totalFailureModes = failureModeItems.length;
                const totalHighRisk = failureModeItems.filter(item => {
                  const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                  return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 100;
                }).length;
                const totalMediumRisk = failureModeItems.filter(item => {
                  const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                  return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 50 && (Number(fmeaItem.avgRPN) || 0) < 100;
                }).length;
                const totalLowRisk = failureModeItems.filter(item => {
                  const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                  return fmeaItem && (Number(fmeaItem.avgRPN) || 0) < 50;
                }).length;
                
                return (
                  <div className="flex flex-col gap-3 mb-4">
                    {/* 첫 번째 행: 4개 카드 */}
                    <div className="grid grid-cols-4 gap-3">
                      <div className="bg-slate-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-white">{totalFailureModes}</div>
                        <div className="text-xs text-slate-300">Total Failure Modes</div>
                      </div>
                      <div className="bg-red-900/20 border border-red-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-red-400">{totalHighRisk}</div>
                        <div className="text-xs text-red-300">High Risk</div>
                      </div>
                      <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-yellow-400">{totalMediumRisk}</div>
                        <div className="text-xs text-yellow-300">Medium Risk</div>
                      </div>
                      <div className="bg-green-900/20 border border-green-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-green-400">{totalLowRisk}</div>
                        <div className="text-xs text-green-300">Low Risk</div>
                      </div>
                    </div>
                    
                    {/* 두 번째 행: 2개 카드 */}
                    <div className="flex justify-center gap-3">
                      <div className="bg-slate-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-green-400">{acceptable}</div>
                        <div className="text-xs text-slate-300">Acceptable</div>
                      </div>
                      <div className="bg-slate-700 rounded-lg p-3 text-center min-w-[120px]">
                        <div className="text-xl font-bold text-red-400">{unacceptable}</div>
                        <div className="text-xs text-slate-300">Unacceptable</div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* 오른쪽: Major Process별 상세 테이블만 */}
        <div className="h-full flex flex-col">
          <h3 className="text-lg font-semibold text-white mb-3">FMEA Table Analysis</h3>
          
          {/* Major Process별 상세 테이블 */}
          {(() => {
            const flatItems = getFlatItemsForRiskGroup(riskGroupId);
            
            if (flatItems.length === 0) {
              return (
                <div className="text-center text-slate-400 py-4 flex-1 flex items-center justify-center">
                  No FMEA data available.
                </div>
              );
            }
            
            // Major Process별로 그룹화
            const majorProcessGroups = new Map<string, any[]>();
            const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
            
            // 1단계: 모든 Major Process (Level 0) 찾기
            const majorProcesses = flatItems.filter(item => item.level === 0 && item.isFolder)
              .sort((a, b) => a.order - b.order); // order 기준으로 정렬
            
            // 2단계: 각 Major Process에 대해 FMEA 데이터가 있는 Failure Mode들 수집
            majorProcesses.forEach(process => {
              const failureModes = flatItems.filter(item => 
                item.level === 2 && 
                !item.isFolder && 
                item.parentId && 
                // 이 Process 하위의 Step을 거쳐서 연결된 Failure Mode들 찾기
                (() => {
                  // Process → Step → Failure Mode 연결 확인
                  const steps = flatItems.filter(step => 
                    step.level === 1 && 
                    step.isFolder && 
                    step.parentId === process.id
                  );
                  
                  return steps.some(step => 
                    flatItems.some(fm => 
                      fm.id === item.id && 
                      fm.parentId === step.id
                    )
                  );
                })() &&
                fmeaItems.some(fmea => fmea.flatItemId === item.id)
              );
              
              majorProcessGroups.set(process.name, failureModes);
            });
            
            return (
              <div className="flex-1 flex flex-col">
                {majorProcessGroups.size > 0 ? (
                  <div className="overflow-x-auto flex-1">
                    <table className="w-full text-sm border border-slate-600 h-full">
                      <thead>
                        <tr className="bg-slate-700">
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">Major Process</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">Failure Modes</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">High Risk</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">Medium Risk</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">Low Risk</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm">Avg RPN</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(majorProcessGroups.entries()).map(([majorProcess, items]) => {
                          // Major Process의 order를 찾아서 번호와 함께 표시
                          const processItem = majorProcesses.find(p => p.name === majorProcess);
                          const displayName = processItem ? `${processItem.order + 1} - ${processItem.name}` : majorProcess;
                          
                          const highRisk = items.filter(item => {
                            const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                            return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 100;
                          }).length;
                          const mediumRisk = items.filter(item => {
                            const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                            return fmeaItem && (Number(fmeaItem.avgRPN) || 0) >= 50 && (Number(fmeaItem.avgRPN) || 0) < 100;
                          }).length;
                          const lowRisk = items.filter(item => {
                            const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                            return fmeaItem && (Number(fmeaItem.avgRPN) || 0) < 50;
                          }).length;
                          const avgRPN = items.length > 0 
                            ? Math.round(items.reduce((sum: number, item: any) => {
                                const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
                                return sum + (Number(fmeaItem?.avgRPN) || 0);
                              }, 0) / items.length)
                            : 0;

                          return (
                            <tr key={majorProcess} className="border-b border-slate-700">
                              <td className="border border-slate-600 p-2 text-white font-medium">{displayName}</td>
                              <td className="border border-slate-600 p-2 text-center text-white">{items.length}</td>
                              <td className="border border-slate-600 p-2 text-center text-red-400">{highRisk}</td>
                              <td className="border border-slate-600 p-2 text-center text-yellow-400">{mediumRisk}</td>
                              <td className="border border-slate-600 p-2 text-center text-green-400">{lowRisk}</td>
                              <td className="border border-slate-600 p-2 text-center text-white">{avgRPN}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center text-slate-400 py-4 flex-1 flex items-center justify-center">
                    No Major Processes with FMEA data found.
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
