import React, { useState } from 'react';
import type { AIPredictionResult } from '../../entities/risk/model';

interface AIPredictionToastProps {
  isOpen: boolean;
  onClose: () => void;
  predictions: AIPredictionResult[];
  onSave: (prediction: AIPredictionResult, stepNodeId: string) => void;
  stepNodeId: string;
}

const AIPredictionToast: React.FC<AIPredictionToastProps> = ({
  isOpen,
  onClose,
  predictions,
  onSave,
  stepNodeId
}) => {
  const [selectedExample, setSelectedExample] = useState(0);

  if (!isOpen || predictions.length === 0) {
    return null;
  }

  const currentPrediction = predictions[selectedExample];

  const handleSave = () => {
    onSave(currentPrediction, stepNodeId);
    onClose();
  };

  const getSeverityColor = (value: number) => {
    if (value >= 7) return 'text-red-600 font-bold';
    if (value >= 4) return 'text-yellow-600 font-semibold';
    return 'text-green-600';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* 헤더 */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 text-xl">🧠</span>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">AI 실패 모드 예측 결과</h3>
              <p className="text-sm text-gray-500">다음 예시들 중 하나를 선택하여 저장하세요</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 예시 탭 */}
        <div className="flex border-b border-gray-200">
          {predictions.map((_, index) => (
            <button
              key={index}
              onClick={() => setSelectedExample(index)}
              className={`px-4 py-3 text-sm font-medium transition-colors ${
                selectedExample === index
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Example {index + 1}
            </button>
          ))}
        </div>

        {/* 예측 결과 내용 */}
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 왼쪽: 기본 정보 */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  실패 모드 (Failure Mode)
                </label>
                <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                  {currentPrediction.failureModes}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  실패 원인 (Causes)
                </label>
                <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                  {currentPrediction.causes}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  실패 효과 (Effects)
                </label>
                <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                  {currentPrediction.effects}
                </div>
              </div>

              {currentPrediction.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    참고사항 (Notes)
                  </label>
                  <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                    {currentPrediction.notes}
                  </div>
                </div>
              )}
            </div>

            {/* 오른쪽: Severity Ratings */}
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">Severity Ratings</h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                  <span className="text-sm font-medium text-gray-700">Occurrence (O)</span>
                  <span className={`text-lg font-semibold ${getSeverityColor(currentPrediction.occurrence)}`}>
                    {currentPrediction.occurrence}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                  <span className="text-sm font-medium text-gray-700">Severity (S)</span>
                  <span className={`text-lg font-semibold ${getSeverityColor(currentPrediction.severity)}`}>
                    {currentPrediction.severity}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                  <span className="text-sm font-medium text-gray-700">Detection (D)</span>
                  <span className={`text-lg font-semibold ${getSeverityColor(currentPrediction.detection)}`}>
                    {currentPrediction.detection}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-md border border-blue-200">
                  <span className="text-sm font-medium text-blue-700">RPN (O × S × D)</span>
                  <span className="text-lg font-bold text-blue-700">
                    {currentPrediction.rpn}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-md border border-purple-200">
                  <span className="text-sm font-medium text-purple-700">Rank</span>
                  <span className="text-lg font-bold text-purple-700">
                    {currentPrediction.rank}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 액션 버튼 */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Save This Example
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIPredictionToast;
