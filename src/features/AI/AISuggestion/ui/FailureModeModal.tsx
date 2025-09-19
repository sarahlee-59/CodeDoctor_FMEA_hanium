import React, { useState } from 'react';
import type { NodeFile, FailureModeRecommendation } from '../../../../entities/aiRecommendation';
import { useAISettings } from '../../AISetting/hooks/useAISettings';
import MultiNodeSelector from './MultiNodeSelector';
import RecommendationResults from './RecommendationResults';
import MotionModal from '../../../../shared/ui/MotionModal';

interface FailureModeRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: any[]; // TODO: 적절한 타입으로 변경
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
  
  // 🎯 AI 설정 훅 사용
  const { settings: aiSettings } = useAISettings();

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
          files
        },
        modelName: aiSettings.model,
        temperature: aiSettings.temperature,
        maxTokens: aiSettings.maxTokens
      };

      // TODO: API 호출 구현
      // const response = await aiRecommendationAPI.processFailureModeRecommendationRequest(request);
      // setRecommendations(response.recommendations);
      console.log('API 호출 요청:', request);
    } catch (err) {
      console.error('실패모드 추천 분석 중 오류:', err);
      setError(err instanceof Error ? err.message : '분석 중 오류가 발생했습니다.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 파일 업로드 핸들러
  const handleFileUpload = async (file: File, nodeId: string) => {
    try {
      // TODO: API 호출 구현
      // const uploadedFile = await aiRecommendationAPI.uploadNodeFile(nodeId, file);
      const uploadedFile: NodeFile = {
        id: `file_${Date.now()}`,
        name: file.name,
        nodeId,
        type: 'text', // TODO: 파일 확장자에 따라 적절한 타입 설정
        content: '', // TODO: 파일 내용 읽기 구현
        metadata: {
          size: file.size,
          lastModified: file.lastModified
        },
        uploadedAt: new Date().toISOString()
      };
      setFiles(prev => [...prev, uploadedFile]);
    } catch (err) {
      console.error('파일 업로드 중 오류:', err);
      setError('파일 업로드 중 오류가 발생했습니다.');
    }
  };

  // 파일 삭제 핸들러
  const handleFileRemove = (fileId: string) => {
    setFiles(prev => prev.filter(file => file.id !== fileId));
  };

  // 추천 채택 핸들러
  const handleAdoptRecommendation = (recommendation: FailureModeRecommendation) => {
    onAdoptRecommendation(recommendation);
    onClose();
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
    <MotionModal open={isOpen} onClose={handleClose} maxWidth="4xl" mobileSheet>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
          <h2 className="text-xl font-semibold text-white">AI 실패모드 추천</h2>
          <button
            className="text-gray-400 hover:text-white transition-colors"
            onClick={handleClose}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="space-y-6">
        {/* 노드 선택 섹션 */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            📋 분석할 노드 선택
          </h3>
          <MultiNodeSelector
            nodes={nodes}
            selectedNodeIds={selectedNodeIds}
            onSelectionChange={setSelectedNodeIds}
            mode={mode}
            onModeChange={setMode}
          />
        </div>

        {/* 파일 업로드 섹션 */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            📁 분석 파일 업로드
          </h3>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <div className="space-y-2">
              <div className="text-gray-500">
                <span className="text-2xl">📄</span>
                <p className="mt-2">파일을 드래그하거나 클릭하여 업로드</p>
              </div>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,.xlsx,.xls"
                onChange={(e) => {
                  const fileList = Array.from(e.target.files || []);
                  fileList.forEach(file => {
                    if (selectedNodeIds.length > 0) {
                      handleFileUpload(file, selectedNodeIds[0]);
                    }
                  });
                }}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg cursor-pointer hover:bg-blue-700 transition-colors"
              >
                파일 선택
              </label>
            </div>
          </div>
          
          {/* 업로드된 파일 목록 */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              <h4 className="font-medium text-gray-900">업로드된 파일:</h4>
              {files.map(file => (
                <div key={file.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">📄</span>
                    <span className="text-sm text-gray-700">{file.name}</span>
                    <span className="text-xs text-gray-500">({file.uploadedAt})</span>
                  </div>
                  <button
                    onClick={() => handleFileRemove(file.id)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 오류 메시지 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <span className="text-red-500">❌</span>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        {/* 분석 시작 버튼 */}
        <div className="flex justify-end">
          <button
            onClick={handleStartAnalysis}
            disabled={isAnalyzing || selectedNodeIds.length === 0 || files.length === 0}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isAnalyzing ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                분석 중...
              </div>
            ) : (
              '🔍 AI 분석 시작'
            )}
          </button>
        </div>

        {/* 추천 결과 */}
        {recommendations.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              🎯 AI 추천 결과
            </h3>
            <RecommendationResults
              recommendations={recommendations}
              onAdoptRecommendation={handleAdoptRecommendation}
            />
          </div>
        )}
        </div>
      </div>
    </MotionModal>
  );
};

export default FailureModeRecommendationModal;
