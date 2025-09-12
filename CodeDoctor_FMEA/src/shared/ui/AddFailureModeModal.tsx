import React, { useState } from 'react';
import type { AIPredictionResult } from '../../entities/risk/model';
import { PromptGenerator } from '../lib/promptGenerator';
import { PredictionParser, fetchGeminiPrediction } from '../../utils/fetchPrediction';
import { getFMEADatasetFromRisk, getAllFMEADataset } from '../../entities/risk/api';
import AIPredictionToast from './AIPredictionToast';

interface AddFailureModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (prediction: AIPredictionResult, stepNodeId: string) => void;
  stepName: string;
  stepNodeId: string;
  riskId: number;
}

const AddFailureModeModal: React.FC<AddFailureModeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  stepName,
  stepNodeId,
  riskId
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [predictions, setPredictions] = useState<AIPredictionResult[]>([]);
  const [showPredictionToast, setShowPredictionToast] = useState(false);
  const [error, setError] = useState('');

  const handleAIPrediction = async () => {
    if (!title.trim()) {
      setError('제목을 입력해주세요.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // API 키 가져오기 (환경변수 또는 설정에서)
      console.log('환경 변수 확인:', import.meta.env);
      console.log('VITE_GEMINI_API_KEY:', import.meta.env.VITE_GEMINI_API_KEY);
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
      if (!apiKey) {
        throw new Error('Gemini API 키가 설정되지 않았습니다.');
      }

      // 데이터셋 가져오기
      let dataset = getFMEADatasetFromRisk(riskId);
      if (dataset.length === 0) {
        dataset = getAllFMEADataset();
      }

      // 프롬프트 생성
      const prompt = dataset.length > 0
        ? PromptGenerator.generateMultipleExamplesPrompt(title, description, dataset)
        : PromptGenerator.generateGeneralPrompt(title, description);

      // AI 예측 실행
      const response = await fetchGeminiPrediction(prompt, apiKey);
      
      // 결과 파싱
      const parsedPredictions = PredictionParser.parseMultipleFMEAResponse(response);
      
      if (parsedPredictions.length === 0) {
        throw new Error('AI 예측 결과를 파싱할 수 없습니다.');
      }

      setPredictions(parsedPredictions);
      setShowPredictionToast(true);
    } catch (error) {
      console.error('AI 예측 오류:', error);
      setError(error instanceof Error ? error.message : 'AI 예측 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSavePrediction = (prediction: AIPredictionResult, stepNodeId: string) => {
    onSave(prediction, stepNodeId);
    setShowPredictionToast(false);
    setPredictions([]);
    onClose();
  };

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setError('');
    setPredictions([]);
    setShowPredictionToast(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
          {/* 헤더 */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 text-sm">🧠</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">AI 실패 모드 예측</h3>
                <p className="text-sm text-gray-500">Step: {stepName}</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* 폼 */}
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                제목 *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="실패 모드 제목을 입력하세요"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                상세 설명
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="실패 모드에 대한 상세한 설명을 입력하세요"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
          </div>

          {/* 액션 버튼 */}
          <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              취소
            </button>
            <button
              onClick={handleAIPrediction}
              disabled={isLoading || !title.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>예측 중...</span>
                </>
              ) : (
                <>
                  <span>🧠</span>
                  <span>AI Auto-Complete</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* AI 예측 결과 토스트 */}
      <AIPredictionToast
        isOpen={showPredictionToast}
        onClose={() => setShowPredictionToast(false)}
        predictions={predictions}
        onSave={handleSavePrediction}
        stepNodeId={stepNodeId}
      />
    </>
  );
};

export default AddFailureModeModal;
