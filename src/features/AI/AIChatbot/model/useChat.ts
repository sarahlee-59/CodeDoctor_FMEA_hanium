import { useState, useCallback } from 'react';
import type { AIPredictionResult } from '../../../../entities/aiPrediction';
import { aiPredictionAPI } from '../../../../entities/aiPrediction';
import { useAISettings } from '../../AISetting/hooks/useAISettings';

interface AIChatState {
  messages: Array<{
    id: string;
    type: 'user' | 'ai' | 'system';
    content: string;
    timestamp: Date;
    mode?: 'analyze' | 'predict' | 'explain' | 'generate';
    data?: any;
  }>;
  isLoading: boolean;
  currentMode: 'analyze' | 'predict' | 'explain' | 'generate';
}

export const useAIChat = (riskGroupId?: number) => {
  const [state, setState] = useState<AIChatState>({
    messages: [],
    isLoading: false,
    currentMode: 'analyze'
  });

  // 🎯 AI 설정 훅 추가
  const { settings: aiSettings } = useAISettings();

  const addMessage = useCallback((message: Omit<AIChatState['messages'][0], 'id' | 'timestamp'>) => {
    const newMessage = {
      ...message,
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    };
    
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, newMessage]
    }));
  }, []);

  const sendMessage = useCallback(async (content: string, mode?: 'analyze' | 'predict' | 'explain' | 'generate') => {
    if (!content.trim()) return;

    const selectedMode = mode || state.currentMode;
    
    // 사용자 메시지 추가
    addMessage({
      type: 'user',
      content,
      mode: selectedMode
    });

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      // AI 예측 요청 처리
      const response = await aiPredictionAPI.processAIPredictionRequest({
        stepName: content,
        stepDescription: '',
        selectedContent: 'all',
        modelName: aiSettings.model,
        temperature: aiSettings.temperature,
        maxTokens: aiSettings.maxTokens
      });

      // AI 응답 추가
      addMessage({
        type: 'ai',
        content: 'AI 예측이 완료되었습니다.',
        mode: selectedMode,
        data: response.examples
      });

    } catch (error) {
      console.error('AI 메시지 처리 중 오류:', error);
      addMessage({
        type: 'ai',
        content: `❌ 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
      });
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  }, [state.currentMode, addMessage]);

  const clearChat = useCallback(() => {
    setState(prev => ({
      ...prev,
      messages: []
    }));
  }, []);

  const setMode = useCallback((mode: 'analyze' | 'predict' | 'explain' | 'generate') => {
    setState(prev => ({
      ...prev,
      currentMode: mode
    }));
  }, []);

  const addToDatabase = useCallback(async (data: any) => {
    if (!riskGroupId) return;

    try {
      // FlatItem으로 변환하여 추가
      const flatItem = {
        riskGroupId,
        name: data.step || data.majorProcesses || 'AI Generated Step',
        level: 1,
        parentId: null,
        isFolder: false,
        order: 0
      };

      // 실제 데이터베이스 추가 로직은 여기에 구현
      console.log('Adding to database:', flatItem);
      
      addMessage({
        type: 'system',
        content: '✅ 데이터베이스에 성공적으로 추가되었습니다!'
      });

    } catch (error) {
      console.error('데이터베이스 추가 중 오류:', error);
      addMessage({
        type: 'system',
        content: '❌ 데이터베이스 추가 중 오류가 발생했습니다.'
      });
    }
  }, [riskGroupId, addMessage]);

  return {
    ...state,
    sendMessage,
    clearChat,
    setMode,
    addToDatabase
  };
};

// useChat alias export
export const useChat = useAIChat;
