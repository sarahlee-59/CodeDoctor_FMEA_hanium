import { useState, useCallback } from 'react';
import type { 
  FailureModeRecommendation, 
  FailureModeRecommendationRequest,
  AISuggestion,
  AISuggestionRequest,
  NodeFile
} from '../../../../entities/aiRecommendation';
import { aiRecommendationAPI } from '../../../../entities/aiRecommendation';

interface AIRecommendationState {
  recommendations: FailureModeRecommendation[];
  suggestions: AISuggestion[];
  uploadedFiles: NodeFile[];
  isLoading: boolean;
  error: string | null;
}

export const useAIRecommendation = () => {
  const [state, setState] = useState<AIRecommendationState>({
    recommendations: [],
    suggestions: [],
    uploadedFiles: [],
    isLoading: false,
    error: null
  });

  // 실패모드 추천 요청
  const requestFailureModeRecommendations = useCallback(async (request: FailureModeRecommendationRequest) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await aiRecommendationAPI.processFailureModeRecommendationRequest(request);
      setState(prev => ({
        ...prev,
        recommendations: response.recommendations,
        isLoading: false
      }));
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '실패모드 추천 요청 중 오류가 발생했습니다.';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoading: false
      }));
      throw error;
    }
  }, []);

  // AI 제안 요청
  const requestAISuggestions = useCallback(async (request: AISuggestionRequest) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await aiRecommendationAPI.processAISuggestionRequest(request);
      setState(prev => ({
        ...prev,
        suggestions: response.suggestions,
        isLoading: false
      }));
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'AI 제안 요청 중 오류가 발생했습니다.';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoading: false
      }));
      throw error;
    }
  }, []);

  // 파일 업로드
  const uploadFile = useCallback(async (nodeId: string, file: File) => {
    try {
      const uploadedFile = await aiRecommendationAPI.uploadNodeFile(nodeId, file);
      setState(prev => ({
        ...prev,
        uploadedFiles: [...prev.uploadedFiles, uploadedFile]
      }));
      return uploadedFile;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '파일 업로드 중 오류가 발생했습니다.';
      setState(prev => ({
        ...prev,
        error: errorMessage
      }));
      throw error;
    }
  }, []);

  // 파일 삭제
  const removeFile = useCallback((fileId: string) => {
    setState(prev => ({
      ...prev,
      uploadedFiles: prev.uploadedFiles.filter(file => file.id !== fileId)
    }));
  }, []);

  // 노드 파일 목록 조회
  const getNodeFiles = useCallback(async (nodeId: string) => {
    try {
      const files = await aiRecommendationAPI.getNodeFiles(nodeId);
      setState(prev => ({
        ...prev,
        uploadedFiles: files
      }));
      return files;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '파일 목록 조회 중 오류가 발생했습니다.';
      setState(prev => ({
        ...prev,
        error: errorMessage
      }));
      throw error;
    }
  }, []);

  // 추천 채택
  const adoptRecommendation = useCallback((recommendation: FailureModeRecommendation) => {
    // 실제 데이터베이스에 추가하는 로직은 여기에 구현
    console.log('Adopting recommendation:', recommendation);
    
    setState(prev => ({
      ...prev,
      recommendations: prev.recommendations.filter(rec => rec.id !== recommendation.id)
    }));
  }, []);

  // 제안 적용
  const applySuggestion = useCallback((suggestion: AISuggestion) => {
    // 실제 데이터베이스에 적용하는 로직은 여기에 구현
    console.log('Applying suggestion:', suggestion);
    
    setState(prev => ({
      ...prev,
      suggestions: prev.suggestions.filter(sug => sug.id !== suggestion.id)
    }));
  }, []);

  // 상태 초기화
  const clearState = useCallback(() => {
    setState({
      recommendations: [],
      suggestions: [],
      uploadedFiles: [],
      isLoading: false,
      error: null
    });
  }, []);

  // 오류 초기화
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    requestFailureModeRecommendations,
    requestAISuggestions,
    uploadFile,
    removeFile,
    getNodeFiles,
    adoptRecommendation,
    applySuggestion,
    clearState,
    clearError
  };
};

// useRecommendation alias export
export const useRecommendation = useAIRecommendation;
