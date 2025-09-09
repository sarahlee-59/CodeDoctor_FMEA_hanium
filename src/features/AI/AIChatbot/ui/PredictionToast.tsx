import React, { useState, useEffect } from 'react';
import type { AIPredictionResult } from '../../../../entities/aiPrediction';

interface AIPredictionToastProps {
  prediction: AIPredictionResult;
  isVisible: boolean;
  onClose: () => void;
  onAddToDatabase?: (prediction: AIPredictionResult) => void;
  autoHide?: boolean;
  duration?: number;
}

const AIPredictionToast: React.FC<AIPredictionToastProps> = ({
  prediction,
  isVisible,
  onClose,
  onAddToDatabase,
  autoHide = true,
  duration = 5000
}) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      
      if (autoHide) {
        const timer = setTimeout(() => {
          handleClose();
        }, duration);
        
        return () => clearTimeout(timer);
      }
    }
  }, [isVisible, autoHide, duration]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const handleAddToDatabase = () => {
    if (onAddToDatabase) {
      onAddToDatabase(prediction);
    }
    handleClose();
  };

  if (!isVisible) return null;

  return (
    <div className={`fixed top-4 right-4 z-50 transition-all duration-300 ${
      isAnimating ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
    }`}>
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 max-w-sm">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              🤖
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">AI 예측 결과</h3>
              <p className="text-xs text-gray-500">FMEA 분석 완료</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2 mb-4">
          <div className="bg-red-50 border border-red-200 rounded p-2">
            <p className="text-sm font-medium text-red-900">실패모드</p>
            <p className="text-sm text-red-700">{prediction.failureModes}</p>
          </div>
          
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-yellow-50 border border-yellow-200 rounded p-2 text-center">
              <p className="font-medium text-yellow-900">O</p>
              <p className="text-yellow-700">{prediction.occurrence}</p>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded p-2 text-center">
              <p className="font-medium text-orange-900">S</p>
              <p className="text-orange-700">{prediction.severity}</p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded p-2 text-center">
              <p className="font-medium text-blue-900">D</p>
              <p className="text-blue-700">{prediction.detection}</p>
            </div>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded p-2 text-center">
            <p className="text-sm font-medium text-gray-900">RPN</p>
            <p className="text-lg font-bold text-gray-900">{prediction.rpn}</p>
          </div>
        </div>

        <div className="flex gap-2">
          {onAddToDatabase && (
            <button
              onClick={handleAddToDatabase}
              className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              📥 데이터베이스에 추가
            </button>
          )}
          <button
            onClick={handleClose}
            className="px-3 py-2 border border-gray-300 text-gray-700 rounded text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIPredictionToast;
