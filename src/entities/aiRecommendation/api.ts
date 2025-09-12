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
    
    // Major Process 제안을 위한 특화된 프롬프트 생성
    const prompt = `You are an expert in healthcare FMEA analysis. Generate 3 alternative Major Process titles for the given context.

CURRENT TITLE: "${request.originalTitle}"
CONTEXT: ${request.context}

REQUIREMENTS:
- Generate 3 different, specific Major Process titles
- Each title should be 3-8 words long
- Focus on healthcare/medical terminology
- Make titles actionable and clear
- Avoid generic terms like "Enhanced", "Improved", "Optimized"

EXAMPLES OF GOOD TITLES:
- "Patient Identity Verification and Validation"
- "Electronic Health Record Data Entry and Review" 
- "Medication Administration Safety Checks"
- "Clinical Decision Support System Integration"
- "Patient Safety Monitoring and Assessment"

CRITICAL: Respond with ONLY valid JSON. No markdown, no code blocks, no extra text.

{
  "titles": [
    {"title": "Specific Major Process Title 1", "reason": "Why this title is appropriate"},
    {"title": "Specific Major Process Title 2", "reason": "Why this title is appropriate"},
    {"title": "Specific Major Process Title 3", "reason": "Why this title is appropriate"}
  ]
}`;
    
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
    
    // 응답 파싱 (JSON 구조 처리)
    const parseAIResponse = (raw: string): string[] => {
      console.log('🔍 AI 원본 응답:', raw);
      
      try {
        // 코드블록/여분 텍스트 제거 → 중괄호 블록만 추출
        let cleaned = raw
          .replace(/```json/gi, '')
          .replace(/```/g, '')
          .trim();

        // JSON 부분만 추출 (더 강력한 정규식)
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          cleaned = jsonMatch[0];
        }

        console.log('🔍 정리된 JSON:', cleaned);

        // JSON 완성도 검사 및 수정
        if (!cleaned.startsWith('{')) {
          cleaned = '{' + cleaned;
        }
        if (!cleaned.endsWith('}')) {
          cleaned = cleaned + '}';
        }

        // 불완전한 JSON 수정 시도
        if (cleaned.includes('"titles"') && !cleaned.includes(']')) {
          cleaned = cleaned.replace(/"titles":\s*\[([^]]*)/, '"titles": [$1]');
        }

        console.log('🔍 수정된 JSON:', cleaned);

        const j = JSON.parse(cleaned);
        console.log('🔍 파싱된 객체:', j);
        
        // 다양한 JSON 구조 지원
        if (j.titles && Array.isArray(j.titles)) {
          const titles = j.titles.map((t: any) => typeof t === 'string' ? t : t.title || t.suggestion || '');
          console.log('🔍 titles 추출:', titles);
          return titles;
        } else if (j.key_proposals && Array.isArray(j.key_proposals)) {
          console.log('🔍 key_proposals 추출:', j.key_proposals);
          return j.key_proposals;
        } else if (j.suggestions && Array.isArray(j.suggestions)) {
          const suggestions = j.suggestions.map((s: any) => typeof s === 'string' ? s : s.title || s.suggestion || '');
          console.log('🔍 suggestions 추출:', suggestions);
          return suggestions;
        } else if (Array.isArray(j)) {
          const arrayResult = j.map((item: any) => typeof item === 'string' ? item : item.title || item.suggestion || '');
          console.log('🔍 배열 추출:', arrayResult);
          return arrayResult;
        }
        
        console.log('🔍 JSON 구조를 찾을 수 없음, fallback 실행');
        // JSON이 아닌 경우 줄 단위로 파싱
        const fallbackTitles = raw
          .split(/\r?\n/)
          .map((s: string) => s.replace(/^\d+[\.\)]\s*/, '').trim())
          .filter(Boolean)
          .slice(0, 3);
        
        // fallback도 비어있으면 기본 제안 생성
        if (fallbackTitles.length === 0) {
          return [
            `Patient Data Verification and Validation`,
            `Electronic Health Record Management`,
            `Clinical Data Quality Assurance`
          ];
        }
        
        return fallbackTitles;
      } catch (e) {
        console.error("JSON 파싱 실패, fallback 실행:", e);
        console.log('🔍 원본 응답:', raw);
        
        // fallback: 줄 단위에서 추출
        const fallbackTitles = raw
          .split(/\r?\n/)
          .map((s: string) => s.replace(/^\d+[\.\)]\s*/, '').trim())
          .filter(Boolean)
          .slice(0, 3);
        
        // fallback도 비어있으면 기본 제안 생성
        if (fallbackTitles.length === 0) {
          return [
            `Patient Data Verification and Validation`,
            `Electronic Health Record Management`,
            `Clinical Data Quality Assurance`
          ];
        }
        
        return fallbackTitles;
      }
    };

    const parsedTitles = parseAIResponse(response);
    const suggestions: AISuggestion[] = parsedTitles.slice(0, 3).map((title, index) => ({
      id: `suggestion_${Date.now()}_${index}`,
      type: request.type,
      originalTitle: request.originalTitle,
      suggestedTitle: title,
      candidates: [title],
      confidence: 0.8,
      reasoning: 'AI 기반 제안',
      suggestedAt: Date.now()
    }));
    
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
