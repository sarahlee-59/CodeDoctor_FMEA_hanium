import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiUser, FiCalendar, FiBarChart, FiMap, FiFileText, FiMessageSquare } from 'react-icons/fi';

// Import components from features/report
import ReportHeader from '../../../features/report/ui/ReportHeader';
import GeneralInfoSection from '../../../features/report/ui/GeneralInfoSection';
import UpdateLogSection from '../../../features/report/ui/UpdateLogSection';
import ResidualRiskSection from '../../../features/report/ui/ResidualRiskSection';
import ProcessMapSection from '../../../features/report/ui/ProcessMapSection';
import FMEATableSection from '../../../features/report/ui/FMEATableSection';
import CommentsSection from '../../../features/report/ui/CommentsSection';

// Import utilities from features/report
import { generateResidualRiskMatrix, calculateResidualRiskSummary } from '../../../features/report/model/reportUtils';

// Import types
import type { RiskMatrixData, ResidualRiskSummary } from '../../../features/report/types';

// Import API functions
import { getRiskGroupById } from '../../../entities/riskGroup/api';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem/api';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData/api';
import { generateAndDownloadFMEAPDF } from '../../../shared/utils/pdfGenerator';

// Import Layout and Toolbar
import Layout from '../../../app/layout';
import Toolbar from '../../../widgets/Toolbar';
import AIChatbotFloatingButton from '../../../widgets/AIChatbotFloatingButton';

export default function ReportPage() {
  const { riskGroupId } = useParams<{ riskGroupId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('general');
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Risk Group ������ ��ȸ
  const { data: riskGroup, isLoading: riskGroupLoading } = useQuery({
    queryKey: ['riskGroup', riskGroupId],
    queryFn: () => getRiskGroupById(Number(riskGroupId)),
    enabled: !!riskGroupId
  });

  // Flat Items ������ ��ȸ
  const { data: flatItems } = useQuery({
    queryKey: ['flatItems', riskGroupId],
    queryFn: () => getFlatItemsForRiskGroup(Number(riskGroupId)),
    enabled: !!riskGroupId
  });

  // Residual Risk Matrix ������ ����
  const residualRiskMatrix = generateResidualRiskMatrix(Number(riskGroupId));
  const residualRiskSummary = calculateResidualRiskSummary(Number(riskGroupId));

  // �� ���� �ڵ鷯
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  // �׺���̼� �ڵ鷯
  const handleNavigate = (tab: string) => {
    if (!riskGroupId) return;
    
    switch (tab) {
      case 'process-map':
        navigate(`/riskGroup/${riskGroupId}/process_map`);
        break;
      case 'fmea-table':
        navigate(`/riskGroup/${riskGroupId}/fmea_table`);
        break;
      case 'fault-tree-analysis':
        navigate(`/riskGroup/${riskGroupId}/fault_tree`);
        break;
      case 'report':
        navigate(`/riskGroup/${riskGroupId}/report`);
        break;
      default:
        break;
    }
  };

  // PDF ���� �ڵ鷯
  const generatePDF = async () => {
    try {
      if (!riskGroupId) {
        alert('Risk Group ID�� �����ϴ�.');
        return;
      }
      
      setIsGeneratingPDF(true);
      console.log('Generating PDF for risk group:', riskGroup?.name);
      
      // �ʿ��� ������ ����
      const flatItems = getFlatItemsForRiskGroup(Number(riskGroupId));
      const fmeaItems = getFMEAItemsForRiskGroup(Number(riskGroupId));
      
      // Residual Risk Matrix ������ ���� (������ ����)
      const residualRiskMatrix = [
        { probability: 5, severity: 5, count: 2 },
        { probability: 4, severity: 4, count: 5 },
        { probability: 3, severity: 3, count: 8 },
        { probability: 2, severity: 2, count: 12 },
        { probability: 1, severity: 1, count: 15 }
      ];
      
      const residualRiskSummary = {
        acceptable: 89,
        unacceptable: 127
      };
      
      // PDF ���� ����
      const pdfConfig = {
        riskGroup: riskGroup!,
        flatItems,
        fmeaItems,
        residualRiskMatrix,
        residualRiskSummary,
        creatorName: 'FMEA Analysis System',
        logoImage: undefined
      };
      
      // PDF ���� �� �ٿ�ε�
      await generateAndDownloadFMEAPDF(pdfConfig);
      
      console.log('PDF generation completed successfully');
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('PDF ������ �����߽��ϴ�. �ٽ� �õ����ּ���.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // �μ� �ڵ鷯
  const handlePrint = () => {
    window.print();
  };

  // �ε� ���� ��
  if (riskGroupLoading) {
    return (
      <Layout title="FMEA Risk Analysis" activeTab="report">
        <div className="flex items-center justify-center h-full">
          <div className="text-white">�ε� ��...</div>
        </div>
      </Layout>
    );
  }

  // Risk Group�� ���� ��
  if (!riskGroup) {
    return (
      <Layout title="FMEA Risk Analysis" activeTab="report">
        <div className="text-white p-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-red-400 mb-4">Risk Group Not Found</h1>
              <p className="text-slate-400">The requested risk group could not be found.</p>
              <button
                onClick={() => navigate('/riskGroup')}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Back to Risk Groups
              </button>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout 
      title="FMEA Risk Analysis"
      activeTab="report"
      onTabChange={handleNavigate}
      
      toolbar={
        <Toolbar
          riskName={riskGroup.name}
          onBackToList={() => navigate('/riskGroup')}
          onEditSettings={() => {}}
          patientsPerYear={1000}
          period={1}
          currency={'$'}
          nextDueDate={''}
          note={riskGroup.description}
          updated={riskGroup.updatedAt}
        />
      }
    >
      <div className="text-white">
        {/* Main Content */}
        <div className="w-full px-6 py-6">
          {/* Report Header with PDF Export */}
          <ReportHeader
            riskGroupName={riskGroup.name}
            onGeneratePDF={generatePDF}
            isGeneratingPDF={isGeneratingPDF}
            onPrint={handlePrint}
          />

          {/* Tab Navigation - ����ö �󺧸� ��Ÿ�� */}
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => handleTabChange('general')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'general'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiUser className="inline mr-2" />
              General Information
            </button>
            <button
              onClick={() => handleTabChange('updates')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'updates'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiCalendar className="inline mr-2" />
              Update Log
            </button>
            <button
              onClick={() => handleTabChange('residual')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'residual'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiBarChart className="inline mr-2" />
              Residual Risk Analysis
            </button>
            <button
              onClick={() => handleTabChange('process')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'process'
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiMap className="inline mr-2" />
              Process Map
            </button>
            <button
              onClick={() => handleTabChange('fmea')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'fmea'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiFileText className="inline mr-2" />
              FMEA Table
            </button>
                        <button
              onClick={() => handleTabChange('comments')}
              className={`px-4 py-2 font-medium transition-colors ${
                activeTab === 'comments'
                  ? 'bg-pink-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              <FiMessageSquare className="inline mr-2" />
              Comments
            </button>
          </div>

          {/* Tab Content */}
          <div className="bg-slate-800 rounded-b-lg p-6">
            {activeTab === 'general' && (
              <GeneralInfoSection 
                riskGroup={riskGroup}
              />
            )}
            {activeTab === 'updates' && (
              <UpdateLogSection 
                updateLogs={[
                  {
                    id: '1',
                    date: '2024-01-15',
                    user: 'John Doe',
                    action: 'Created',
                    description: 'Initial risk assessment created'
                  },
                  {
                    id: '2',
                    date: '2024-01-20',
                    user: 'Jane Smith',
                    action: 'Updated',
                    description: 'FMEA data added and analyzed'
                  }
                ]}
              />
            )}
            {activeTab === 'residual' && (
              <ResidualRiskSection 
                riskGroupId={Number(riskGroupId)}
                residualRiskMatrix={residualRiskMatrix || []}
                residualRiskSummary={residualRiskSummary || { acceptable: 0, unacceptable: 0 }}
              />
            )}
            {activeTab === 'process' && (
              <ProcessMapSection 
                riskGroupId={Number(riskGroupId)}
              />
            )}
            {activeTab === 'fmea' && (
              <FMEATableSection 
                riskGroupId={Number(riskGroupId)}
              />
            )}
            {activeTab === 'comments' && (
              <CommentsSection 
                riskGroupId={Number(riskGroupId)}
              />
            )}
          </div>
        </div>
      </div>
      
      {/* AI ê�� ��ư (RiskGroupDetail ���ο����� ǥ��) */}
      <AIChatbotFloatingButton />
    </Layout>
  );
}
