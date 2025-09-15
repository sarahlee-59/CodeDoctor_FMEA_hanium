import React, { useState, useRef, useEffect } from 'react';
import { FiCpu, FiX, FiSave, FiRefreshCw } from 'react-icons/fi';
import { useAISettings } from '../features/AI/AISetting/hooks/useAISettings';

interface AISettingsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const AISettingsDropdown: React.FC<AISettingsDropdownProps> = ({ isOpen, onClose, isClosing = false }) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { settings, updateSettings } = useAISettings();
  const [localSettings, setLocalSettings] = useState(settings);

  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  // 설정값 변경 핸들러
  const handleSettingChange = (key: string, value: any) => {
    setLocalSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // 설정 저장
  const handleSave = () => {
    updateSettings(localSettings);
    onClose();
  };

  // 설정 초기화
  const handleReset = () => {
    setLocalSettings(settings);
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div
      ref={dropdownRef}
      className={`absolute right-0 top-full mt-2 w-80 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50 transform origin-top-right ${
        isClosing ? 'animate-fadeOutScale' : ''
      }`}
      style={{
        animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
      }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-600">
        <div className="flex items-center gap-2">
          <FiCpu className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">AI Settings</h3>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <FiX className="w-5 h-5" />
        </button>
      </div>

      {/* 설정 내용 */}
      <div className="p-4 space-y-4">
        {/* AI 모델 선택 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            AI Model
          </label>
          <select
            value={localSettings.modelName || 'gemini-2.0-flash'}
            onChange={(e) => handleSettingChange('modelName', e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
            <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
          </select>
        </div>

        {/* 창의성 설정 (Temperature) */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Creativity (Temperature): {localSettings.temperature || 0.7}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={localSettings.temperature || 0.7}
            onChange={(e) => handleSettingChange('temperature', parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Conservative</span>
            <span>Creative</span>
          </div>
        </div>

        {/* 최대 토큰 수 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Max Tokens
          </label>
          <input
            type="number"
            min="100"
            max="4000"
            step="100"
            value={localSettings.maxTokens || 1000}
            onChange={(e) => handleSettingChange('maxTokens', parseInt(e.target.value))}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* 데이터 비식별화 */}
        <div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={localSettings.deidentify || false}
              onChange={(e) => handleSettingChange('deidentify', e.target.checked)}
              className="w-4 h-4 text-blue-600 bg-slate-700 border-slate-600 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-300">
              Data De-identification
            </span>
          </label>
          <p className="text-xs text-gray-400 mt-1">
            Automatically remove sensitive information
          </p>
        </div>

        {/* API 키 상태 */}
        <div className="p-3 bg-slate-700 rounded-lg">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${import.meta.env.VITE_GEMINI_API_KEY ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm text-gray-300">
              {import.meta.env.VITE_GEMINI_API_KEY ? 'API Key Set' : 'API Key Not Set'}
            </span>
          </div>
        </div>

      </div>

      {/* 하단 버튼들 */}
      <div className="flex items-center justify-between p-4 border-t border-slate-600">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-3 py-2 text-gray-400 hover:text-white transition-colors"
        >
          <FiRefreshCw className="w-4 h-4" />
          <span className="text-sm">Reset</span>
        </button>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          <FiSave className="w-4 h-4" />
          <span className="text-sm">Save</span>
        </button>
      </div>
    </div>
  );
};

export default AISettingsDropdown;
