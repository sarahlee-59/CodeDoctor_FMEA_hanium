import React, { useState, useEffect } from 'react';
import type { TreeNodeData, NodeFile, FailureModeRecommendation, MultiNodeSelection } from '../../entities/risk/model';
import { getFailureModeRecommendations } from '../../entities/risk/api';
import MultiNodeSelector from './MultiNodeSelector';
import FailureModeRecommendationResults from './FailureModeRecommendationResults';
import Modal from './Modal';

interface FailureModeRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: TreeNodeData[];
  onAdoptRecommendation: (recommendation: FailureModeRecommendation) => void;
}

const FailureModeRecommendationModal: React.FC<FailureModeRecommendationModalProps> = ({
  isOpen,
  onClose,
  nodes,
  onAdoptRecommendation,
}) => {
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [files, setFiles] = useState<NodeFile[]>([]);
  const [mode, setMode] = useState<'perNode' | 'crossProcess'>('perNode');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [recommendations, setRecommendations] = useState<FailureModeRecommendation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [analysisSettings, setAnalysisSettings] = useState({
    modelName: 'gemini-pro',
    temperature: 0.7,
    maxTokens: 2000,
    deidentify: true,
  });

  // 분석 시작
  const handleStartAnalysis = async () => {
    if (selectedNodeIds.length === 0) {
      setError('분석할 노드를 선택해주세요.');
      return;
    }

    if (files.length === 0) {
      setError('분석할 파일을 업로드해주세요.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const request = {
        selectedNodes: {
          nodeIds: selectedNodeIds,
          mode,
          files,
        },
        ...analysisSettings,
      };

      const response = await getFailureModeRecommendations(request);
      setRecommendations(response.recommendations);
    } catch (err) {
      setError(err instanceof Error ? err.message : '분석 중 오류가 발생했습니다.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 추천사항 채택
  const handleAdopt = (recommendation: FailureModeRecommendation) => {
    onAdoptRecommendation(recommendation);
    // 채택된 추천사항을 목록에서 제거
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  // 추천사항 수정 후 채택
  const handleModify = (recommendation: FailureModeRecommendation) => {
    // 여기서는 간단히 채택으로 처리 (실제로는 수정 모달을 띄워야 함)
    onAdoptRecommendation(recommendation);
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  // 추천사항 거부
  const handleReject = (recommendation: FailureModeRecommendation, reason: string) => {
    console.log('거부된 추천사항:', recommendation.title, '사유:', reason);
    // 거부된 추천사항을 목록에서 제거
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  // 모달 닫기 시 상태 초기화
  const handleClose = () => {
    setSelectedNodeIds([]);
    setFiles([]);
    setRecommendations([]);
    setError(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Failure Mode Title Recommendation System
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 왼쪽: 노드 선택 및 파일 관리 */}
          <div className="lg:col-span-1">
            <MultiNodeSelector
              nodes={nodes}
              selectedNodeIds={selectedNodeIds}
              onSelectionChange={setSelectedNodeIds}
              onFilesChange={setFiles}
            />
          </div>

          {/* 오른쪽: 분석 설정 및 결과 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 분석 설정 */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h4 className="text-lg font-semibold mb-4 text-gray-800">Analysis Settings</h4>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                                      <label className="block text-sm font-medium text-gray-700 mb-2">
                      Analysis Mode
                    </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'perNode' | 'crossProcess')}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="perNode">노드별 개별 분석</option>
                    <option value="crossProcess">교차 프로세스 분석</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    AI 모델
                  </label>
                  <select
                    value={analysisSettings.modelName}
                    onChange={(e) => setAnalysisSettings(prev => ({
                      ...prev,
                      modelName: e.target.value
                    }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="gemini-pro">Gemini Pro</option>
                    <option value="gpt-4">GPT-4</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    창의성 (Temperature)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={analysisSettings.temperature}
                    onChange={(e) => setAnalysisSettings(prev => ({
                      ...prev,
                      temperature: parseFloat(e.target.value)
                    }))}
                    className="w-full"
                  />
                  <div className="text-xs text-gray-500 text-center">
                    {analysisSettings.temperature}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    최대 토큰
                  </label>
                  <input
                    type="number"
                    min="1000"
                    max="4000"
                    step="500"
                    value={analysisSettings.maxTokens}
                    onChange={(e) => setAnalysisSettings(prev => ({
                      ...prev,
                      maxTokens: parseInt(e.target.value)
                    }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="flex items-center space-x-2 mt-6">
                    <input
                      type="checkbox"
                      checked={analysisSettings.deidentify}
                      onChange={(e) => setAnalysisSettings(prev => ({
                        ...prev,
                        deidentify: e.target.checked
                      }))}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">개인정보 비식별화</span>
                  </label>
                </div>
              </div>

              <button
                onClick={handleStartAnalysis}
                disabled={isAnalyzing || selectedNodeIds.length === 0 || files.length === 0}
                className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isAnalyzing ? '분석 중...' : '실패모드 추천 시작'}
              </button>
            </div>

            {/* 오류 메시지 */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 추천 결과 */}
            {recommendations.length > 0 && (
              <FailureModeRecommendationResults
                recommendations={recommendations}
                onAdopt={handleAdopt}
                onModify={handleModify}
                onReject={handleReject}
              />
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default FailureModeRecommendationModal;
