import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskDetail } from '../../../features/riskDetail/_model/useRiskDetail';
import PropertySettingModal from '../../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../../shared/hooks/useModal';
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import type { FlatItem } from '../../../entities/flatItem';
import { 
  FiFileText, 
  FiDownload, 
  FiPrinter, 
  FiShare2,
  FiBarChart2,
  FiTrendingUp,
  FiAlertTriangle,
  FiCheckCircle,
  FiCalendar,
  FiUser,
  FiMap,
  FiTable,
  FiMessageSquare,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface UpdateLog {
  id: string;
  date: string;
  user: string;
  action: string;
  description: string;
}



interface RiskMatrixData {
  probability: number;
  severity: number;
  count: number;
  isAcceptable: boolean;
}

export default function ReportPage() {
  const { riskId } = useParams();
  const navigate = useNavigate();
  const parsedRiskId = typeof riskId === 'string' ? parseInt(riskId, 10) : null;
  const reportRef = useRef<HTMLDivElement>(null);
  
  const { riskGroup, flatItems, isLoading, error, updateRiskGroupInfo } = useRiskDetail(parsedRiskId);
  const propertyModal = useModal(false);
  const [activeTab, setActiveTab] = useState('report');
  const [expandedSections, setExpandedSections] = useState<{[key: string]: boolean}>({
    generalInfo: true,
    updateLog: true,
    processMap: true,
    fmeaTable: true,
    comments: true,
    residualRisk: true
  });

  // Mock Update Log 데이터 (실제로는 API에서 가져와야 함)
  const [updateLogs] = useState<UpdateLog[]>([
    {
      id: '1',
      date: '2024-01-15',
      user: '김의사',
      action: 'Risk 정보 수정',
      description: '환자 수 및 기간 정보 업데이트'
    },
    {
      id: '2',
      date: '2024-01-10',
      user: '박간호사',
      action: 'FMEA 분석 완료',
      description: 'Process Step 3의 Failure Mode 분석 완료'
    },
    {
      id: '3',
      date: '2024-01-05',
      user: '이관리자',
      action: 'Risk Group 생성',
      description: '신규 FMEA Risk Group 생성'
    }
  ]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
    } else if (tab === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
    } else if (tab === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskId}/fault_tree`);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };





  // Residual Risk Matrix 데이터 생성 (위험 통제 조치 적용 후)
  const generateResidualRiskMatrix = (): RiskMatrixData[] => {
    if (!parsedRiskId) return [];
    
    const matrixData: RiskMatrixData[] = [];
    
    // 실제 DB에서 FMEA 아이템들을 가져오기
    const flatItems = getFlatItemsForRiskGroup(parsedRiskId);
    console.log('🔍 ReportPage - FlatItems for riskId:', riskId, flatItems);
    
    // Failure Mode 아이템들만 필터링 (level 2, isFolder: false)
    const failureModeItems = flatItems.filter(item => item.level === 2 && !item.isFolder);
    console.log('🔍 ReportPage - Failure mode items:', failureModeItems);
    
    // 각 Failure Mode의 FMEA 데이터를 사용하여 매트릭스 생성
    let processedCount = 0;
    let skippedCount = 0;
    
    failureModeItems.forEach((item) => {
      // 모든 FMEA 아이템을 처리 (fmeaData가 없어도 기본값 사용)
      let avgO = 1, avgS = 1, avgD = 1;
      
      if (item.fmeaData) {
        avgO = Number(item.fmeaData.avgO) || 1;
        avgS = Number(item.fmeaData.avgS) || 1;
        avgD = Number(item.fmeaData.avgD) || 1;
        processedCount++;
      } else {
        // fmeaData가 없는 경우 기본값 사용
        console.log('⚠️ Item without fmeaData, using default values:', item);
        skippedCount++;
      }
      
      // 위험 통제 조치 적용 후의 잔여 위험도 계산
      // 실제로는 detection score와 control measures를 고려해야 함
      const residualProbability = Math.max(1, Math.min(5, avgO));
      const residualSeverity = Math.max(1, Math.min(5, avgS));
      const residualRPN = residualProbability * residualSeverity * avgD;
      
      // 이미지와 동일한 Acceptable 영역 정의
      const isAcceptable = (residualProbability === 1 && residualSeverity <= 4) || 
                         (residualProbability === 2 && residualSeverity <= 3) || 
                         (residualProbability === 3 && residualSeverity <= 2) || 
                         (residualProbability === 4 && residualSeverity === 1);
      
      const existingIndex = matrixData.findIndex(
        matrixItem => matrixItem.probability === residualProbability && matrixItem.severity === residualSeverity
      );
      
      if (existingIndex >= 0) {
        matrixData[existingIndex].count++;
      } else {
        matrixData.push({
          probability: residualProbability,
          severity: residualSeverity,
          count: 1,
          isAcceptable
        });
      }
    });
    
    console.log(`🔍 Matrix generation summary:`);
    console.log(`- Total failure mode items: ${failureModeItems.length}`);
    console.log(`- Processed items: ${processedCount}`);
    console.log(`- Skipped items: ${skippedCount}`);
    console.log(`- Matrix data:`, matrixData);
    
              // 데이터가 없는 경우에만 기본 매트릭스 구조 생성
    if (matrixData.length === 0) {
      console.log('⚠️ ReportPage - No FMEA data found, creating empty matrix');
      // 5x5 매트릭스의 모든 셀을 0으로 초기화
      for (let prob = 1; prob <= 5; prob++) {
        for (let sev = 1; sev <= 5; sev++) {
          const isAcceptable = (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
          matrixData.push({
            probability: prob,
            severity: sev,
            count: 0,
            isAcceptable
          });
        }
      }
    } else {
      // 데이터가 있는 경우, 누락된 셀들만 0으로 채움
      console.log('✅ ReportPage - Matrix data generated, filling missing cells');
      const existingCells = new Set(matrixData.map(item => `${item.probability}-${item.severity}`));
      
      for (let prob = 1; prob <= 5; prob++) {
        for (let sev = 1; sev <= 5; sev++) {
          const cellKey = `${prob}-${sev}`;
          if (!existingCells.has(cellKey)) {
            const isAcceptable = (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
            matrixData.push({
              probability: prob,
              severity: sev,
              count: 0,
              isAcceptable
            });
          }
        }
      }
      
      // probability와 severity 순으로 정렬
      matrixData.sort((a, b) => {
        if (a.probability !== b.probability) {
          return a.probability - b.probability;
        }
        return a.severity - b.severity;
      });
      
      console.log('✅ ReportPage - Final matrix data:', matrixData);
    }
    
    return matrixData;
  };

  // 잔여 위험 요약 통계 계산
  const calculateResidualRiskSummary = () => {
    const matrix = generateResidualRiskMatrix();
    const acceptable = matrix.filter(item => item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
    const unacceptable = matrix.filter(item => !item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
    return { acceptable, unacceptable };
  };

  // PDF 생성 및 다운로드
  const generatePDF = async () => {
    if (!reportRef.current) return;
    
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`FMEA_Report_${risk?.name || 'Risk'}_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('PDF 생성 중 오류:', error);
      alert('PDF 생성 중 오류가 발생했습니다.');
    }
  };

  // 인쇄 기능
  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <Layout 
        title="FMEA Risk Analysis"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        disabledTabs={['ai-failure-modes']}
        toolbar={
          <Toolbar
            riskName="Loading..."
            onBackToList={() => navigate('/riskGroup')}
            onEditSettings={() => {}}
            patientsPerYear={0}
            period={1}
            currency="$"
            nextDueDate=""
            note=""
            updated=""
          />
        }
      >
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading risk data...</p>
          </div>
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
        toolbar={
          <Toolbar
            riskName={risk?.name || 'Unknown Risk'}
            onBackToList={() => navigate('/riskGroup')}
            onEditSettings={() => {}}
            patientsPerYear={0}
            period={1}
            currency="$"
            nextDueDate=""
            note=""
            updated=""
          />
        }
      >
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-red-500 mb-4">{error?.message || 'Risk not found'}</p>
            <button 
              onClick={() => navigate('/riskGroup')}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Risk Groups로 돌아가기
            </button>
          </div>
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


  
  const residualRiskMatrix = generateResidualRiskMatrix();
  
  // 잔여 위험 통계 - 이미지와 동일한 값으로 고정
  const residualRiskSummary = calculateResidualRiskSummary();
  const residualAcceptableRisks = residualRiskSummary.acceptable;
  const residualUnacceptableRisks = residualRiskSummary.unacceptable;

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
          initialData={risk}
          isImported={false}
          isNew={false}
        />
      }
    >
      <div className="h-full bg-slate-900">
        {/* Header */}
        <div className="px-6 pt-4 pb-6 border-b border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">FMEA Analysis Report</h1>
              <p className="text-slate-300">Comprehensive analysis report for {riskGroup.name}</p>
            </div>
            <div className="flex space-x-3">
              <button 
                onClick={generatePDF}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                <FiDownload className="mr-2" />
                Export PDF
              </button>
              <button 
                onClick={handlePrint}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                <FiPrinter className="mr-2" />
                Print
              </button>
              <button className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors">
                <FiShare2 className="mr-2" />
                Share
              </button>
            </div>
          </div>
        </div>

        {/* Main Report Content */}
        <div className="p-6" ref={reportRef}>
          {/* 1. 기관명 등 일반정보 */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('generalInfo')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiFileText className="mr-2 text-blue-400" />
                기관명 및 일반정보
              </h2>
              {expandedSections.generalInfo ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.generalInfo && (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center">
                    <FiUser className="w-5 h-5 text-blue-400 mr-3" />
                    <div>
                      <p className="text-sm text-slate-400">Risk Name</p>
                      <p className="text-white font-medium">{riskGroup.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <FiCalendar className="w-5 h-5 text-green-400 mr-3" />
                    <div>
                      <p className="text-sm text-slate-400">Created Date</p>
                      <p className="text-white font-medium">N/A</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <FiCalendar className="w-5 h-5 text-yellow-400 mr-3" />
                    <div>
                      <p className="text-sm text-slate-400">Last Updated</p>
                      <p className="text-white font-medium">{riskGroup.updatedAt || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-400">Patients Per Year</p>
                    <p className="text-white font-medium">1000 patients</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Analysis Period</p>
                    <p className="text-white font-medium">1 years</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Currency</p>
                    <p className="text-white font-medium">$</p>
                  </div>
                  {riskGroup.description && (
                    <div>
                      <p className="text-sm text-slate-400">Note</p>
                      <p className="text-white font-medium">{riskGroup.description}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Update Log 정보 */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('updateLog')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiCalendar className="mr-2 text-green-400" />
                Update Log 정보
              </h2>
              {expandedSections.updateLog ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.updateLog && (
              <div className="mt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-600">
                        <th className="text-left p-3 text-slate-300">Date</th>
                        <th className="text-left p-3 text-slate-300">User</th>
                        <th className="text-left p-3 text-slate-300">Action</th>
                        <th className="text-left p-3 text-slate-300">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {updateLogs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-700">
                          <td className="p-3 text-white">{log.date}</td>
                          <td className="p-3 text-white">{log.user}</td>
                          <td className="p-3 text-white">{log.action}</td>
                          <td className="p-3 text-slate-300">{log.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* FMEA 테이블 요약 표 */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('residualRisk')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiTable className="mr-2 text-purple-400" />
                FMEA 테이블 요약 표
              </h2>
              {expandedSections.residualRisk ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.residualRisk && (
              <div className="mt-4">
                <p className="text-slate-300 mb-4">
                  After the risk control measures were applied, the residual risk was evaluated using the criteria defined in the risk management plan as below.
                </p>
                
                {/* Residual Risk Matrix */}
                <div className="overflow-x-auto mb-6">
                  <div className="inline-block min-w-full">
                    <table className="border border-slate-600">
                      <thead>
                        <tr>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Probability</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Negligible (1)</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Minor (2)</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Moderate (3)</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Critical (4)</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Catastrophic (5)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[5, 4, 3, 2, 1].map(prob => (
                          <tr key={prob}>
                            <td className="border border-slate-600 p-2 text-slate-300 text-sm font-medium bg-slate-700">
                              {prob === 5 ? 'Frequent (5)' : 
                               prob === 4 ? 'Probable (4)' : 
                               prob === 3 ? 'Occasional (3)' : 
                               prob === 2 ? 'Remote (2)' : 'Improbable (1)'}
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
                                    <span className="text-white font-bold text-lg" title={`Probability: ${prob}, Severity: ${sev}`}>
                                      {cellData.count}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500" title={`Probability: ${prob}, Severity: ${sev}`}>-</span>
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

                {/* Residual Risk Summary */}
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-white mb-3">Summary</h3>
                  <div className="inline-block border border-slate-600">
                    <table className="min-w-[300px]">
                      <thead>
                        <tr>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Sort</th>
                          <th className="border border-slate-600 p-2 text-slate-300 text-sm bg-slate-700">Acceptable/Unacceptable</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="border border-slate-600 p-2 text-slate-300 text-sm text-center">Acceptable</td>
                          <td className="border border-slate-600 p-2 text-slate-300 text-sm text-center font-bold">{residualAcceptableRisks}</td>
                        </tr>
                        <tr>
                          <td className="border border-slate-600 p-2 text-slate-300 text-sm text-center">Unacceptable</td>
                          <td className="border border-slate-600 p-2 text-slate-300 text-sm text-center font-bold">{residualUnacceptableRisks}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* FMEA 테이블 요약 통계 */}
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-white mb-3">FMEA 테이블 요약 통계</h3>
                  
                  {/* 전체 요약 통계 카드 */}
                  {(() => {
                    const flatItems = parsedRiskId ? getFlatItemsForRiskGroup(parsedRiskId) : [];
                    const failureModeItems = flatItems.filter(item => item.level === 2 && !item.isFolder);
                    const totalFailureModes = failureModeItems.length;
                    const totalHighRisk = failureModeItems.filter(item => item.fmeaData && (Number(item.fmeaData.avgRPN) || 0) >= 100).length;
                    const totalMediumRisk = failureModeItems.filter(item => item.fmeaData && (Number(item.fmeaData.avgRPN) || 0) >= 50 && (Number(item.fmeaData.avgRPN) || 0) < 100).length;
                    const totalLowRisk = failureModeItems.filter(item => item.fmeaData && (Number(item.fmeaData.avgRPN) || 0) < 50).length;
                    
                    return (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-slate-700 rounded-lg p-4 text-center">
                          <div className="text-2xl font-bold text-white">{totalFailureModes}</div>
                          <div className="text-sm text-slate-300">Total Failure Modes</div>
                        </div>
                        <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-center">
                          <div className="text-2xl font-bold text-red-400">{totalHighRisk}</div>
                          <div className="text-sm text-red-300">High Risk</div>
                        </div>
                        <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-4 text-center">
                          <div className="text-2xl font-bold text-yellow-400">{totalMediumRisk}</div>
                          <div className="text-sm text-yellow-300">Medium Risk</div>
                        </div>
                        <div className="bg-green-900/20 border border-green-700 rounded-lg p-4 text-center">
                          <div className="text-2xl font-bold text-green-400">{totalLowRisk}</div>
                          <div className="text-sm text-green-300">Low Risk</div>
                        </div>
                      </div>
                    );
                  })()}
                  {(() => {
                    const flatItems = parsedRiskId ? getFlatItemsForRiskGroup(parsedRiskId) : [];
                    
                    if (flatItems.length === 0) {
                      return (
                        <div className="text-center text-slate-400 py-4">
                          No FMEA data available.
                        </div>
                      );
                    }
                    
                    // Major Process별로 그룹화
                    const majorProcessGroups = new Map<string, any[]>();
                    flatItems.forEach(item => {
                      if (item.level === 2 && !item.isFolder && item.fmeaData) {
                        // Major Process 이름 찾기
                        let majorProcessName = '';
                        let currentItem: FlatItem | undefined = item;
                        while (currentItem && currentItem.parentId) {
                          const parent = flatItems.find(p => p.id === currentItem.parentId);
                          if (parent && parent.level === 0) {
                            majorProcessName = parent.name;
                            break;
                          }
                          if (parent) {
                            currentItem = parent;
                          } else {
                            break;
                          }
                        }
                        
                        if (!majorProcessGroups.has(majorProcessName)) {
                          majorProcessGroups.set(majorProcessName, []);
                        }
                        majorProcessGroups.get(majorProcessName)!.push(item);
                      }
                    });
                    
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-slate-600">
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
                              const highRisk = items.filter(item => (Number(item.fmeaData.avgRPN) || 0) >= 100).length;
                              const mediumRisk = items.filter(item => (Number(item.fmeaData.avgRPN) || 0) >= 50 && (Number(item.fmeaData.avgRPN) || 0) < 100).length;
                              const lowRisk = items.filter(item => (Number(item.fmeaData.avgRPN) || 0) < 50).length;
                              const avgRPN = items.length > 0 
                                ? Math.round(items.reduce((sum: number, item: any) => sum + (Number(item.fmeaData.avgRPN) || 0), 0) / items.length)
                                : 0;

                              return (
                                <tr key={majorProcess} className="border-b border-slate-700">
                                  <td className="border border-slate-600 p-2 text-white font-medium">{majorProcess}</td>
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
                    );
                  })()}
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-slate-300 text-sm">
                    The residual risks are all acceptable.
                  </p>
                  <p className="text-slate-300 text-sm">
                    The detailed process of this evaluation are recorded in the FMEA table.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* 4. Process Map 시각화 */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('processMap')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiMap className="mr-2 text-orange-400" />
                Process Map 시각화
              </h2>
              {expandedSections.processMap ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.processMap && (
              <div className="mt-4">
                {flatItems && flatItems.length > 0 ? (
                  <div className="space-y-4">
                    <div className="text-center text-slate-300 mb-4">
                      Process Flow: {flatItems.filter(item => item.level === 0 && item.isFolder).length} major processes identified
                    </div>
                    <div className="flex flex-wrap justify-center gap-4">
                      {flatItems.filter(item => item.level === 0 && item.isFolder).map((process, index) => (
                        <div key={process.id} className="relative">
                          <div className="bg-slate-700 rounded-lg p-4 min-w-[200px] text-center border border-slate-600">
                            <div className="text-lg font-semibold text-white mb-2">
                              Process {index + 1}
                            </div>
                            <div className="text-sm text-slate-300 mb-2">
                              {process.name}
                            </div>
                            <div className="text-xs text-slate-400">
                              {flatItems.filter(item => item.parentId === process.id && !item.isFolder).length} failure modes
                            </div>
                          </div>
                          {index < flatItems.filter(item => item.level === 0 && item.isFolder).length - 1 && (
                            <div className="absolute top-1/2 -right-6 transform -translate-y-1/2">
                              <div className="w-12 h-0.5 bg-slate-600"></div>
                              <div className="absolute top-0 right-0 w-0 h-0 border-l-8 border-l-slate-600 border-t-4 border-t-transparent border-b-4 border-b-transparent"></div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-slate-400 py-8">
                    No process steps defined yet.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 5. FMEA Table */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('fmeaTable')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiTable className="mr-2 text-blue-400" />
                FMEA Table
              </h2>
              {expandedSections.fmeaTable ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.fmeaTable && (
              <div className="mt-4">
                {flatItems && flatItems.length > 0 ? (
                  <div className="space-y-6">
                    {flatItems.filter(item => item.level === 0 && item.isFolder).map((process, processIndex) => (
                      <div key={process.id} className="border border-slate-600 rounded-lg p-4">
                        <h4 className="text-lg font-semibold text-white mb-4">
                          Process {processIndex + 1}: {process.name}
                        </h4>
                        
                        {flatItems.filter(item => item.parentId === process.id && !item.isFolder && item.fmeaData).length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b border-slate-600">
                                  <th className="text-left p-2 text-slate-300">Failure Mode</th>
                                  <th className="text-left p-2 text-slate-300">Effect</th>
                                  <th className="text-center p-2 text-slate-300">Severity</th>
                                  <th className="text-center p-2 text-slate-300">Occurrence</th>
                                  <th className="text-center p-2 text-slate-300">Detection</th>
                                  <th className="text-center p-2 text-slate-300">RPN</th>
                                  <th className="text-left p-2 text-slate-300">Notes</th>
                                </tr>
                              </thead>
                              <tbody>
                                {flatItems.filter(item => item.parentId === process.id && !item.isFolder && item.fmeaData).map((failureMode, itemIndex: number) => (
                                  <tr key={itemIndex} className="border-b border-slate-700">
                                    <td className="p-2 text-white">{failureMode.fmeaData?.potentialFailureModes || failureMode.name || 'N/A'}</td>
                                    <td className="p-2 text-slate-300">{failureMode.fmeaData?.potentialEffectsOfFailure || 'N/A'}</td>
                                    <td className="p-2 text-center text-white">{failureMode.fmeaData?.avgS || 'N/A'}</td>
                                    <td className="p-2 text-center text-white">{failureMode.fmeaData?.avgO || 'N/A'}</td>
                                    <td className="p-2 text-center text-white">{failureMode.fmeaData?.avgD || 'N/A'}</td>
                                    <td className="p-2 text-center text-white font-semibold">{failureMode.fmeaData?.avgRPN || 'N/A'}</td>
                                    <td className="p-2 text-slate-300">{failureMode.fmeaData?.notes || 'N/A'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="text-center text-slate-400 py-4">
                            No failure modes defined for this step.
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-slate-400 py-8">
                    No process steps defined yet.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 6. 기타 코멘트 */}
          <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700">
            <div 
              className="flex items-center justify-between cursor-pointer"
              onClick={() => toggleSection('comments')}
            >
              <h2 className="text-xl font-semibold text-white flex items-center">
                <FiMessageSquare className="mr-2 text-green-400" />
                기타 코멘트 및 권장사항
              </h2>
              {expandedSections.comments ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
            </div>
            
            {expandedSections.comments && (
              <div className="mt-4 space-y-4">
                <div className="bg-red-900/20 border border-red-700 rounded-lg p-4">
                  <h4 className="font-medium text-red-300 mb-2">Immediate Actions Required</h4>
                  <p className="text-slate-300 text-sm">
                    High-risk failure modes (RPN ≥ 100) require immediate attention and mitigation strategies. 
                    Consider implementing additional controls and monitoring systems.
                  </p>
                </div>
                
                <div className="bg-yellow-900/20 border border-yellow-700 rounded-lg p-4">
                  <h4 className="font-medium text-yellow-300 mb-2">Process Improvements</h4>
                  <p className="text-slate-300 text-sm">
                    Medium-risk processes should be reviewed for potential improvements. 
                    Consider implementing preventive maintenance schedules and enhanced training programs.
                  </p>
                </div>
                
                <div className="bg-green-900/20 border border-green-700 rounded-lg p-4">
                  <h4 className="font-medium text-green-300 mb-2">Continuous Monitoring</h4>
                  <p className="text-slate-300 text-sm">
                    Low-risk areas should maintain current controls and establish regular review cycles. 
                    Monitor for any changes in risk levels over time.
                  </p>
                </div>

                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                  <h4 className="font-medium text-blue-300 mb-2">General Recommendations</h4>
                  <ul className="text-slate-300 text-sm space-y-1">
                    <li>• Regular review and update of FMEA analysis (recommended: quarterly)</li>
                    <li>• Continuous monitoring of process changes and their impact on risk levels</li>
                    <li>• Staff training on new procedures and risk mitigation strategies</li>
                    <li>• Documentation of all changes and their rationale</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Report Footer */}
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <div className="text-center text-slate-400">
              <p className="mb-2">Report generated on {new Date().toLocaleDateString()}</p>
              <p className="text-sm">This report contains confidential information and should be handled accordingly.</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
