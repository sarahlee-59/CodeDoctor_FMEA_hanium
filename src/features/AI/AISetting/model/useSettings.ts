import { useState, useCallback } from 'react';
import { useAISettings } from '../../AISetting/hooks/useAISettings';
import type { AISettings } from '../../../../entities/aiPrediction';

interface AISettingsFeatureState {
  isModalOpen: boolean;
  isSaving: boolean;
  error: string | null;
}

export const useAISettingsFeature = () => {
  const [state, setState] = useState<AISettingsFeatureState>({
    isModalOpen: false,
    isSaving: false,
    error: null
  });

  const { settings: aiSettings, updateSettings: updateAISettings, setModel, resetSettings: resetAISettings } = useAISettings();

  // 모달 열기
  const openModal = useCallback(() => {
    setState(prev => ({ ...prev, isModalOpen: true, error: null }));
  }, []);

  // 모달 닫기
  const closeModal = useCallback(() => {
    setState(prev => ({ ...prev, isModalOpen: false, error: null }));
  }, []);

  // 설정 저장
  const saveSettings = useCallback(async (newSettings: Partial<AISettings>) => {
    setState(prev => ({ ...prev, isSaving: true, error: null }));

    try {
      // 설정 업데이트
      updateAISettings(newSettings);
      
      // 성공 시 모달 닫기
      setState(prev => ({ 
        ...prev, 
        isSaving: false, 
        isModalOpen: false 
      }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '설정 저장 중 오류가 발생했습니다.';
      setState(prev => ({ 
        ...prev, 
        isSaving: false, 
        error: errorMessage 
      }));
    }
  }, [updateAISettings]);

  // 모델 변경
  const changeModel = useCallback((modelName: string) => {
    try {
      setModel(modelName as any);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '모델 변경 중 오류가 발생했습니다.';
      setState(prev => ({ ...prev, error: errorMessage }));
    }
  }, [setModel]);

  // 설정 초기화
  const resetSettings = useCallback(() => {
    try {
      resetAISettings();
      setState(prev => ({ ...prev, error: null }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '설정 초기화 중 오류가 발생했습니다.';
      setState(prev => ({ ...prev, error: errorMessage }));
    }
  }, [resetAISettings]);

  // 오류 초기화
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    aiSettings,
    openModal,
    closeModal,
    saveSettings,
    changeModel,
    resetSettings,
    clearError
  };
};

// useSettings alias export
export const useSettings = useAISettingsFeature;
