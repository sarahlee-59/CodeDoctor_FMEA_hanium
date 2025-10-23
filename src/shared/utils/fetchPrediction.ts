import type { AIPredictionResult } from '../../entities/aiPrediction';

export class PredictionParser {
  static parseMultipleFMEAResponse(response: string): AIPredictionResult[] {
    try {
      const cleanResponse = response.trim();
      if (cleanResponse.startsWith('[') && cleanResponse.endsWith(']')) {
        const parsed = JSON.parse(cleanResponse);
        if (Array.isArray(parsed)) {
          return parsed.map(item => this.validateAndTransformResult(item));
        }
      }

      const objectMatches = response.match(/\{[^{}]*\}/g);
      if (objectMatches) {
        return objectMatches
          .map(match => {
            try {
              return this.validateAndTransformResult(JSON.parse(match));
            } catch {
              return null;
            }
          })
          .filter(Boolean) as AIPredictionResult[];
      }

      const sections = response.split(/(?:Example|예시)\s*\d+:/i);
      if (sections.length > 1) {
        return sections
          .slice(1)
          .map(section => this.parseSectionToResult(section))
          .filter(Boolean) as AIPredictionResult[];
      }

      throw new Error('파싱할 수 있는 형식을 찾을 수 없습니다.');
    } catch (error) {
      console.error('AI 응답 파싱 오류:', error);
      return [];
    }
  }

  static parseSingleFMEAResponse(response: string): AIPredictionResult | null {
    try {
      const cleanResponse = response.trim();
      
      if (cleanResponse.startsWith('{') && cleanResponse.endsWith('}')) {
        const parsed = JSON.parse(cleanResponse);
        return this.validateAndTransformResult(parsed);
      }

      return this.parseTextToResult(cleanResponse);
    } catch (error) {
      console.error('단일 AI 응답 파싱 오류:', error);
      return null;
    }
  }

  // 🎯 섹션 텍스트를 결과로 파싱
  private static parseSectionToResult(section: string): AIPredictionResult | null {
    const lines = section.split('\n').filter(line => line.trim());
    const result: Partial<AIPredictionResult> = {};

    for (const line of lines) {
      const [key, ...valueParts] = line.split(':').map(part => part.trim());
      const value = valueParts.join(':').trim();

      if (!key || !value) continue;

      const lowerKey = key.toLowerCase();
      if (lowerKey.includes('failure') || lowerKey.includes('mode')) {
        result.failureModes = value;
      } else if (lowerKey.includes('cause')) {
        result.causes = value;
      } else if (lowerKey.includes('effect')) {
        result.effects = value;
      } else if (lowerKey.includes('occurrence') || lowerKey.includes('o')) {
        result.occurrence = parseInt(value) || 1;
      } else if (lowerKey.includes('severity') || lowerKey.includes('s')) {
        result.severity = parseInt(value) || 1;
      } else if (lowerKey.includes('detection') || lowerKey.includes('d')) {
        result.detection = parseInt(value) || 1;
      } else if (lowerKey.includes('rpn')) {
        result.rpn = parseInt(value) || 1;
      } else if (lowerKey.includes('rank')) {
        result.rank = parseInt(value) || 1;
      } else if (lowerKey.includes('note')) {
        result.notes = value;
      }
    }

    return this.validateAndTransformResult(result);
  }

  // 🎯 텍스트를 결과로 파싱
  private static parseTextToResult(text: string): AIPredictionResult | null {
    const result: Record<string, unknown> = {};

    const patterns = [
      { key: 'failureModes', pattern: /(?:failure\s*mode|실패\s*모드)[:\s]+(.+?)(?:\n|$)/i },
      { key: 'causes', pattern: /(?:cause|원인)[:\s]+(.+?)(?:\n|$)/i },
      { key: 'effects', pattern: /(?:effect|영향)[:\s]+(.+?)(?:\n|$)/i },
      { key: 'occurrence', pattern: /(?:occurrence|발생도|O)[:\s]+(\d+)/i },
      { key: 'severity', pattern: /(?:severity|심각도|S)[:\s]+(\d+)/i },
      { key: 'detection', pattern: /(?:detection|탐지도|D)[:\s]+(\d+)/i },
      { key: 'rpn', pattern: /(?:rpn|위험도)[:\s]+(\d+)/i },
      { key: 'rank', pattern: /(?:rank|순위)[:\s]+(\d+)/i },
      { key: 'notes', pattern: /(?:note|비고)[:\s]+(.+?)(?:\n|$)/i }
    ];

    for (const { key, pattern } of patterns) {
      const match = text.match(pattern);
      if (match) {
        const value = match[1].trim();
        if (key === 'occurrence' || key === 'severity' || key === 'detection' || key === 'rpn' || key === 'rank') {
          result[key] = parseInt(value) || 1;
        } else {
          result[key] = value;
        }
      }
    }

    return this.validateAndTransformResult(result);
  }

  // 🎯 결과 검증 및 변환
  private static validateAndTransformResult(data: unknown): AIPredictionResult {
    const typedData = data as Record<string, unknown>;
    
    const result: AIPredictionResult = {
      failureModes: String(typedData?.failureModes || typedData?.failure_mode || typedData?.failureMode || 'Unknown Failure Mode'),
      causes: String(typedData?.causes || typedData?.cause || 'Unknown Cause'),
      effects: String(typedData?.effects || typedData?.effect || 'Unknown Effect'),
      occurrence: this.safeParseInt(typedData?.occurrence) || 1,
      severity: this.safeParseInt(typedData?.severity) || 1,
      detection: this.safeParseInt(typedData?.detection) || 1,
      rpn: this.safeParseInt(typedData?.rpn) || (this.safeParseInt(typedData?.occurrence) || 1) * (this.safeParseInt(typedData?.severity) || 1) * (this.safeParseInt(typedData?.detection) || 1),
      rank: this.safeParseInt(typedData?.rank) || 1,
      notes: String(typedData?.notes || typedData?.note || '')
    };

    return result;
  }

  // 🎯 안전한 정수 파싱
  private static safeParseInt(value: unknown): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const parsed = parseInt(value);
      return isNaN(parsed) ? 1 : parsed;
    }
    return 1;
  }
}


// 🎯 Gemini API 호출 함수 (사용자 선택 모델 사용)
export async function fetchGeminiPrediction(
  prompt: string,
  apiKey: string,
  model: string = 'gemini-2.5-flash-lite',
  responseFormat: 'text' | 'json' = 'text',
  temperature: number = 0.7,
  maxTokens: number = 4096  // Gemini 2.5는 사고 과정(thoughts)에 토큰을 많이 사용하므로 증가
): Promise<string> {
  console.log(`🔄 ${model} 모델로 AI 요청 중...`);
  
  
  // 🎯 재시도 로직 (최대 3회)
  let retryCount = 0;
  const maxRetries = 3;
  
  while (retryCount <= maxRetries) {
    try {
      // 🎯 요청 데이터 준비
      const requestBody = {
        contents: [{
          parts: [{
            text: responseFormat === 'json' 
              ? `${prompt}\n\n⚠️ 중요: 응답은 반드시 JSON 형식으로만 제공하고, 상세한 설명은 생략해주세요. 각 필드는 간결하게 작성해주세요.\n\nReturn STRICT JSON ONLY. Do NOT include \\\`\\\`\\\`json, markdown, or any text. Output must start with "{" and end with "}".`
              : `${prompt}\n\n⚠️ 중요: 간결하고 핵심적인 내용만 제공해주세요. 상세한 설명은 생략하고 요점만 정리해주세요.`
          }]
        }],
        generationConfig: {
          temperature,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: maxTokens,
        }
      };

      const requestUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      // 🎯 요청 정보 로깅
      console.group(`🚀 Gemini API 요청 (시도 ${retryCount + 1}/${maxRetries + 1})`);
      console.log('📤 요청 URL:', requestUrl);
      console.log('📤 요청 헤더:', {
        'Content-Type': 'application/json',
      });
      console.log('📤 요청 본문:', JSON.stringify(requestBody, null, 2));
      console.log('📊 예상 토큰 사용량:', {
        promptLength: requestBody.contents[0].parts[0].text.length,
        estimatedPromptTokens: Math.ceil(requestBody.contents[0].parts[0].text.length / 4),
        maxOutputTokens: maxTokens,
        totalEstimated: Math.ceil(requestBody.contents[0].parts[0].text.length / 4) + maxTokens
      });
      console.groupEnd();

      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        
        // 🚫 429 (Too Many Requests) - 쿼터 초과
        if (response.status === 429) {
          retryCount++;
          if (retryCount <= maxRetries) {
            // 🎯 지수적 백오프: 1초 → 2초 → 4초
            const backoffDelay = Math.pow(2, retryCount - 1) * 1000;
            console.warn(`⚠️ ${model} 쿼터 초과 (${retryCount}/${maxRetries}), ${backoffDelay}ms 후 재시도...`);
            await new Promise(resolve => setTimeout(resolve, backoffDelay));
            continue;
          } else {
            throw new Error(`쿼터 초과로 인한 최대 재시도 횟수 초과`);
          }
        }
        
        // 🚫 404 (Not Found) - 모델이 존재하지 않음
        if (response.status === 404) {
          throw new Error(`모델 '${model}'을 찾을 수 없습니다.`);
        }
        
        // 🚫 기타 에러
        throw new Error(errorMessage);
      }

      const data = await response.json();
      
      // 🎯 응답 정보 로깅
      console.group(`📥 Gemini API 응답 (시도 ${retryCount + 1}/${maxRetries + 1})`);
      console.log('📥 응답 상태:', response.status, response.statusText);
      console.log('📥 응답 헤더:', Object.fromEntries(response.headers.entries()));
      console.log('📥 응답 본문:', JSON.stringify(data, null, 2));
      
      // 🎯 실제 토큰 사용량 로깅
      if (data.usageMetadata) {
        console.log('📊 실제 토큰 사용량:', {
          totalTokenCount: data.usageMetadata.totalTokenCount,
          promptTokenCount: data.usageMetadata.promptTokenCount,
          candidatesTokenCount: data.usageMetadata.candidatesTokenCount
        });
      } else {
        console.warn('⚠️ usageMetadata가 응답에 없습니다.');
      }
      console.groupEnd();

      // 🎯 응답 구조 안전하게 체크
      if (!data.candidates) {
        console.error('❌ API 응답에 candidates가 없습니다:', data);
        throw new Error(`API 응답 형식 오류: candidates가 없습니다. ${data.error ? `에러: ${JSON.stringify(data.error)}` : ''}`);
      }

      if (!Array.isArray(data.candidates) || data.candidates.length === 0) {
        console.error('❌ candidates 배열이 비어있습니다:', data);
        throw new Error('API 응답에 후보가 없습니다.');
      }

      const candidate = data.candidates[0];
      if (!candidate) {
        console.error('❌ 첫 번째 candidate가 없습니다:', data);
        throw new Error('API 응답의 첫 번째 후보가 없습니다.');
      }

      if (!candidate.content) {
        console.error('❌ candidate.content가 없습니다:', candidate);
        console.error('❌ 전체 candidate 구조:', JSON.stringify(candidate, null, 2));
        throw new Error(`API 응답에 content가 없습니다. ${candidate.finishReason ? `종료 이유: ${candidate.finishReason}` : ''}`);
      }

      console.log('🔍 candidate.content 구조:', JSON.stringify(candidate.content, null, 2));

      // 🎯 MAX_TOKENS 에러 특별 처리
      if (candidate.finishReason === 'MAX_TOKENS') {
        console.error('❌ 토큰 한도 초과:', {
          finishReason: candidate.finishReason,
          promptTokenCount: data.usageMetadata?.promptTokenCount,
          thoughtsTokenCount: data.usageMetadata?.thoughtsTokenCount,
          totalTokenCount: data.usageMetadata?.totalTokenCount,
          requestedMaxTokens: maxTokens
        });
        throw new Error(`토큰 한도 초과: 요청된 ${maxTokens} 토큰으로는 응답을 생성할 수 없습니다. 사고 과정(thoughts)에 ${data.usageMetadata?.thoughtsTokenCount || 'N/A'} 토큰이 사용되었습니다. maxTokens를 증가시키거나 프롬프트를 줄여주세요.`);
      }

      if (!candidate.content.parts || !Array.isArray(candidate.content.parts) || candidate.content.parts.length === 0) {
        console.error('❌ content.parts가 없거나 비어있습니다:', candidate.content);
        console.error('❌ content의 모든 키:', Object.keys(candidate.content));
        console.error('❌ 전체 응답:', JSON.stringify(data, null, 2));
        throw new Error(`API 응답의 content.parts가 없습니다. ${candidate.finishReason ? `종료 이유: ${candidate.finishReason}` : ''}`);
      }

      if (!candidate.content.parts[0] || !candidate.content.parts[0].text) {
        console.error('❌ parts[0].text가 없습니다:', candidate.content.parts);
        throw new Error('API 응답의 텍스트 내용이 없습니다.');
      }

      console.log(`✅ ${model} 모델로 성공! (${retryCount > 0 ? `${retryCount}회 재시도 후` : '첫 시도'})`);
      return candidate.content.parts[0].text;
      
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // 🚫 네트워크 에러나 기타 예외
      if (errorMessage.includes('429')) {
        retryCount++;
        if (retryCount <= maxRetries) {
          const backoffDelay = Math.pow(2, retryCount - 1) * 1000;
          console.warn(`⚠️ ${model} 네트워크 에러 (${retryCount}/${maxRetries}), ${backoffDelay}ms 후 재시도...`);
          await new Promise(resolve => setTimeout(resolve, backoffDelay));
          continue;
        } else {
          throw new Error(`쿼터 초과로 인한 최대 재시도 횟수 초과`);
        }
      }
      
      // 🚫 기타 에러는 즉시 던지기
      throw new Error(`AI 모델 호출 실패: ${errorMessage}`);
    }
  }

  throw new Error('AI 모델 호출에 실패했습니다.');
}
