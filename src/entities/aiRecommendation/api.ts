import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import type { 
  FailureModeRecommendation, 
  FailureModeRecommendationRequest, 
  FailureModeRecommendationResponse,
  NodeFile,
  AISuggestion,
  AISuggestionRequest,
  AISuggestionResponse
} from './model';

// 🎯 다중 노드 선택 기반 실패모드 제목 추천 API
export const getFailureModeRecommendations = async (
  request: FailureModeRecommendationRequest
): Promise<FailureModeRecommendationResponse> => {
  try {
    const response = await fetch('/api/failure-mode-recommendations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('실패모드 추천 요청 중 오류:', error);
    throw error;
  }
};

// 🎯 파일 업로드 API
export const uploadNodeFile = async (
  nodeId: string,
  file: File
): Promise<NodeFile> => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('nodeId', nodeId);

    const response = await fetch('/api/upload-node-file', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('파일 업로드 중 오류:', error);
    throw error;
  }
};

// 🎯 노드별 파일 목록 조회 API
export const getNodeFiles = async (nodeId: string): Promise<NodeFile[]> => {
  try {
    const response = await fetch(`/api/node-files/${nodeId}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('노드 파일 목록 조회 중 오류:', error);
    throw error;
  }
};

// 🎯 AI 제안 요청 처리 함수
export async function processAISuggestionRequest(
  request: AISuggestionRequest
): Promise<AISuggestionResponse> {
  try {
    // AI 제안 로직 구현
    const { fetchGeminiPrediction } = await import('../../shared/utils/fetchPrediction');
    const { createSimplePrompt } = await import('../../shared/lib/prompts');
    
    // 프롬프트 생성
    const prompt = createSimplePrompt('generation', {
      type: request.type,
      name: request.originalTitle,
      description: request.context
    });
    
    // AI API 호출
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API 키가 설정되지 않았습니다.');
    }
    
    const response = await fetchGeminiPrediction(
      prompt,
      apiKey,
      request.modelName || 'gemini-1.5-flash',
      'text',
      request.temperature || 0.7,
      request.maxTokens || 1000
    );
    
    // 응답 파싱 (간단한 제안 생성)
    const suggestions: AISuggestion[] = [
      {
        id: `suggestion_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: request.type,
        originalTitle: request.originalTitle,
        suggestedTitle: response.trim(),
        candidates: [response.trim()],
        confidence: 0.8,
        reasoning: 'AI 기반 제안',
        suggestedAt: Date.now()
      }
    ];
    
    return {
      suggestions,
      processingTime: Date.now(),
      modelUsed: request.modelName || 'gemini-1.5-flash',
      requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
  } catch (error) {
    console.error('AI 제안 요청 처리 중 오류:', error);
    throw error;
  }
}

// 🎯 실패모드 추천 요청 처리 함수
export async function processFailureModeRecommendationRequest(
  request: FailureModeRecommendationRequest
): Promise<FailureModeRecommendationResponse> {
  try {
    // AI 추천 로직 구현
    const { fetchGeminiPrediction } = await import('../../shared/utils/fetchPrediction');
    
    // 프롬프트 생성 (간단한 예시)
    const prompt = `다음 노드들에 대한 실패모드 추천을 생성해주세요:
    
선택된 노드: ${request.selectedNodes.nodeIds.join(', ')}
분석 모드: ${request.selectedNodes.mode}
업로드된 파일: ${request.selectedNodes.files.length}개

각 노드에 대해 3-5개의 실패모드를 추천해주세요.`;
    
    // AI API 호출
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('Gemini API 키가 설정되지 않았습니다.');
    }
    
    const response = await fetchGeminiPrediction(
      prompt,
      apiKey,
      request.modelName || 'gemini-1.5-flash',
      'text',
      request.temperature || 0.7,
      request.maxTokens || 2000
    );
    
    // 응답 파싱 (간단한 추천 생성)
    const recommendations: FailureModeRecommendation[] = [
      {
        id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: 'AI 추천 실패모드',
        description: response.trim(),
        tags: ['AI', '추천'],
        rationale: 'AI 기반 분석 결과',
        group: '1.1',
        score: 85,
        evidence: ['AI 분석 결과'],
        relatedTo: []
      }
    ];
    
    return {
      recommendations,
      processingTime: Date.now(),
      modelUsed: request.modelName || 'gemini-1.5-flash',
      requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
  } catch (error) {
    console.error('실패모드 추천 요청 처리 중 오류:', error);
    throw error;
  }
}

// 🎯 AI 추천 API 객체
export const aiRecommendationAPI = {
  getFailureModeRecommendations,
  uploadNodeFile,
  getNodeFiles,
  processAISuggestionRequest,
  processFailureModeRecommendationRequest
};
