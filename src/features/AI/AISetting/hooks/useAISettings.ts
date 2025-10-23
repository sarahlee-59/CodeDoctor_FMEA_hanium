import { useState, useEffect } from 'react';
import type { AISettings, AIModelType } from '../../../../entities/aiPrediction/model';

const AI_SETTINGS_KEY = 'fmea_ai_settings';

// 🎯 기본 AI 설정 (환경변수 우선)
const DEFAULT_AI_SETTINGS: AISettings = {
  model: (import.meta.env.VITE_AI_DEFAULT_MODEL as any) || 'gemini-2.5-flash-lite',
  temperature: parseFloat(import.meta.env.VITE_AI_DEFAULT_TEMPERATURE || '0.7'),
  maxTokens: parseInt(import.meta.env.VITE_AI_DEFAULT_MAX_TOKENS || '4096'),
  deidentify: import.meta.env.VITE_AI_DEFAULT_DEIDENTIFY === 'true'
};

export function useAISettings() {
  const [settings, setSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // 🎯 로컬 스토리지에서 설정 로드
  useEffect(() => {
    try {
      const stored = localStorage.getItem(AI_SETTINGS_KEY);
      if (stored) {
        const parsedSettings = JSON.parse(stored);
        setSettings({ ...DEFAULT_AI_SETTINGS, ...parsedSettings });
      }
    } catch (error) {
      console.error('AI 설정 로드 실패:', error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // 🎯 설정 저장
  const updateSettings = (newSettings: Partial<AISettings>) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    
    try {
      localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('AI 설정 저장 실패:', error);
    }
  };

  // 🎯 모델 변경
  const setModel = (model: AIModelType) => {
    updateSettings({ model });
  };

  // 🎯 설정 초기화
  const resetSettings = () => {
    setSettings(DEFAULT_AI_SETTINGS);
    try {
      localStorage.removeItem(AI_SETTINGS_KEY);
    } catch (error) {
      console.error('AI 설정 초기화 실패:', error);
    }
  };

  return {
    settings,
    isLoaded,
    updateSettings,
    setModel,
    resetSettings
  };
}
