import React from 'react';
import { FiZap, FiDollarSign, FiClock, FiCheck } from 'react-icons/fi';
import MotionModal from '../../../../shared/ui/MotionModal';
import { useAISettings } from '../hooks/useAISettings';
import { AI_MODELS, type AIModelType } from '../../../../entities/aiPrediction/model';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AISettingsModal: React.FC<AISettingsModalProps> = ({ isOpen, onClose }) => {
  const { settings, updateSettings, setModel, resetSettings, isLoaded } = useAISettings();

  // 🎯 설정이 로드되지 않았으면 로딩 표시
  if (!isLoaded || !settings) {
    return (
      <MotionModal open={isOpen} onClose={onClose} maxWidth="lg" mobileSheet>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
            <h2 className="text-xl font-semibold text-white">AI 설정</h2>
            <button
              className="text-gray-400 hover:text-white transition-colors"
              onClick={onClose}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="p-4 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-300">설정을 불러오는 중...</p>
          </div>
        </div>
      </MotionModal>
    );
  }

  const handleModelChange = (model: AIModelType) => {
    setModel(model);
  };

  const handleTemperatureChange = (temperature: number) => {
    updateSettings({ temperature });
  };

  const handleMaxTokensChange = (maxTokens: number) => {
    updateSettings({ maxTokens });
  };

  const handleDeidentifyChange = (deidentify: boolean) => {
    updateSettings({ deidentify });
  };

  return (
    <MotionModal open={isOpen} onClose={onClose} maxWidth="lg" mobileSheet>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
          <h2 className="text-xl font-semibold text-white">AI 설정</h2>
          <button
            className="text-gray-400 hover:text-white transition-colors"
            onClick={onClose}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* AI 모델 선택 */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FiZap className="w-5 h-5 mr-2 text-yellow-500" />
              AI 모델 선택
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(AI_MODELS).map(([modelKey, modelInfo]) => {
                const isSelected = settings?.model === modelKey;
                return (
                  <div
                    key={modelKey}
                    className={`relative border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleModelChange(modelKey as AIModelType)}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2">
                        <FiCheck className="w-5 h-5 text-blue-500" />
                      </div>
                    )}
                    
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-lg ${
                        modelKey === 'gemini-2.5-flash-lite'
                          ? 'bg-green-100 text-green-600'
                          : modelKey === 'gemini-2.5-flash'
                          ? 'bg-blue-100 text-blue-600'
                          : 'bg-purple-100 text-purple-600'
                      }`}>
                        <FiZap className="w-5 h-5" />
                      </div>
                      
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{modelInfo.name}</h4>
                        <p className="text-sm text-gray-600 mb-2">{modelInfo.description}</p>
                        
                        <div className="flex flex-wrap gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            modelInfo.cost === '저렴' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            <FiDollarSign className="w-3 h-3 inline mr-1" />
                            {modelInfo.cost}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            modelInfo.performance === '표준' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            <FiZap className="w-3 h-3 inline mr-1" />
                            {modelInfo.performance}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            modelInfo.speed === '빠름' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-orange-100 text-orange-800'
                          }`}>
                            <FiClock className="w-3 h-3 inline mr-1" />
                            {modelInfo.speed}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 고급 설정 */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">고급 설정</h3>
            
            <div className="space-y-4">
              {/* Temperature */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  창의성 (Temperature): {settings?.temperature || 0.7}
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings?.temperature || 0.7}
                  onChange={(e) => handleTemperatureChange(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>보수적 (0.0)</span>
                  <span>균형 (0.5)</span>
                  <span>창의적 (1.0)</span>
                </div>
              </div>

              {/* Max Tokens */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  최대 토큰 수
                </label>
                <select
                  value={settings?.maxTokens || 4096}
                  onChange={(e) => handleMaxTokensChange(parseInt(e.target.value))}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={2048}>2,048 토큰 (짧은 응답)</option>
                  <option value={4096}>4,096 토큰 (표준 응답, 권장)</option>
                  <option value={8192}>8,192 토큰 (긴 응답)</option>
                </select>
              </div>

              {/* 개인정보 비식별화 */}
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="deidentify"
                  checked={settings?.deidentify || false}
                  onChange={(e) => handleDeidentifyChange(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="deidentify" className="text-sm font-medium text-gray-700">
                  개인정보 자동 비식별화
                </label>
              </div>
            </div>
          </div>

          {/* 현재 설정 요약 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">현재 설정</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-blue-800">모델:</span>
                <span className="ml-2 text-blue-700">{(AI_MODELS as any)[settings.model]?.name || settings.model}</span>
              </div>
              <div>
                <span className="font-medium text-blue-800">창의성:</span>
                <span className="ml-2 text-blue-700">{settings?.temperature || 0.7}</span>
              </div>
              <div>
                <span className="font-medium text-blue-800">최대 토큰:</span>
                <span className="ml-2 text-blue-700">{(settings?.maxTokens || 4096).toLocaleString()}</span>
              </div>
              <div>
                <span className="font-medium text-blue-800">비식별화:</span>
                <span className="ml-2 text-blue-700">{(settings?.deidentify || false) ? '활성화' : '비활성화'}</span>
              </div>
            </div>
          </div>

          {/* 액션 버튼들 */}
          <div className="flex justify-between">
            <button
              onClick={resetSettings}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              기본값으로 재설정
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              저장하고 닫기
            </button>
          </div>
        </div>
      </div>
    </MotionModal>
  );
};

export default AISettingsModal;
