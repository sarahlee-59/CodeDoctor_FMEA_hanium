import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import { generateFailureModeId } from '../../shared/utils/flatItemIdGenerator';
import type { AIPredictionResult, AIPredictionRequest, AIPredictionResponse } from './model';
import type { FlatItem } from '../flatItem';

// 🎯 AI 예측 데이터셋 관련 함수들
export async function getFMEADatasetFromRiskGroup(riskGroupId: number): Promise<AIPredictionResult[]> {
  // 최신 브랜치의 flatItem API 사용
  const { getFlatItemsForRiskGroup } = await import('../flatItem');
  const flatItems = getFlatItemsForRiskGroup(riskGroupId);
  
  return flatItems
    .filter(item => item.fmeaData && item.level === 2) // Failure Mode 레벨만
    .map(item => ({
      failureModes: item.fmeaData!.potentialFailureModes,
      causes: item.fmeaData!.potentialCausesOfFailure,
      effects: item.fmeaData!.potentialEffectsOfFailure,
      occurrence: item.fmeaData!.avgO,
      severity: item.fmeaData!.avgS,
      detection: item.fmeaData!.avgD,
      rpn: item.fmeaData!.avgRPN,
      rank: item.fmeaData!.rankNumber,
      notes: item.fmeaData!.notes
    }));
}

export async function getAllFMEADataset(): Promise<AIPredictionResult[]> {
  // 최신 브랜치의 flatItem API 사용
  const { getFlatItemsFromStorage } = await import('../flatItem');
  const allFlatItems = getFlatItemsFromStorage();
  
  return allFlatItems
    .filter(item => item.fmeaData && item.level === 2)
    .map(item => ({
      failureModes: item.fmeaData!.potentialFailureModes,
      causes: item.fmeaData!.potentialCausesOfFailure,
      effects: item.fmeaData!.potentialEffectsOfFailure,
      occurrence: item.fmeaData!.avgO,
      severity: item.fmeaData!.avgS,
      detection: item.fmeaData!.avgD,
      rpn: item.fmeaData!.avgRPN,
      rank: item.fmeaData!.rankNumber,
      notes: item.fmeaData!.notes
    }));
}

// 🎯 AI 예측 결과를 FlatItem으로 변환하는 함수
export function convertAIPredictionToFlatItem(
  prediction: AIPredictionResult,
  riskGroupId: number,
  parentId: string,
  order: number
): FlatItem {
  return {
    id: generateFailureModeId(riskGroupId),
    riskGroupId,
    name: prediction.failureModes,
    level: 2, // Failure Mode 레벨
    parentId,
    isFolder: false,
    order,
    fmeaData: {
      id: `fmea_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      riskGroupId,
      flatItemId: generateFailureModeId(riskGroupId),
      potentialFailureModes: prediction.failureModes,
      potentialCausesOfFailure: prediction.causes,
      potentialEffectsOfFailure: prediction.effects,
      avgO: prediction.occurrence,
      avgS: prediction.severity,
      avgD: prediction.detection,
      avgRPN: prediction.rpn,
      rankNumber: prediction.rank,
      notes: prediction.notes,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp()
    },
    createdAt: getCurrentTimestamp(),
    updatedAt: getCurrentTimestamp()
  };
}

// 🎯 AI 예측 요청 처리 함수
export async function processAIPredictionRequest(
  request: AIPredictionRequest
): Promise<AIPredictionResponse> {
  try {
    // AI 예측 로직 구현
    const { fetchGeminiPrediction } = await import('../../shared/utils/fetchPrediction');
    const { PromptGenerator } = await import('../../shared/lib/promptGenerator');
    
    // 프롬프트 생성
    const prompt = request.dataset && request.dataset.length > 0
      ? PromptGenerator.generateMultipleExamplesPrompt(
          request.stepName,
          request.stepDescription,
          request.dataset,
          request.selectedContent
        )
      : PromptGenerator.generateGeneralPrompt(
          request.stepName,
          request.stepDescription,
          request.selectedContent
        );
    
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
    
    // 응답 파싱
    const { PredictionParser } = await import('../../shared/utils/fetchPrediction');
    const examples = PredictionParser.parseMultipleFMEAResponse(response);
    
    return {
      examples,
      processingTime: Date.now(),
      modelUsed: request.modelName || 'gemini-1.5-flash',
      requestId: `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    } as AIPredictionResponse;
    
  } catch (error) {
    console.error('AI 예측 요청 처리 중 오류:', error);
    throw error;
  }
}

// 🎯 AI 예측 API 객체
export const aiPredictionAPI = {
  getFMEADatasetFromRiskGroup,
  getAllFMEADataset,
  convertAIPredictionToFlatItem,
  processAIPredictionRequest
};
