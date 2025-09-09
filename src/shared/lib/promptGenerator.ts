import type { AIPredictionResult } from '../../entities/aiPrediction';

// 🎯 AI 예측 프롬프트 생성기
export class PromptGenerator {
  // 🎯 여러 예시 생성 프롬프트 (데이터셋 기반)
  static generateMultipleExamplesPrompt(
    stepName: string,
    stepDescription: string,
    dataset: AIPredictionResult[],
    selectedContent?: string
  ): string {
    const datasetExamples = dataset
      .slice(0, 5) // 최대 5개 예시만 사용
      .map((item, index) => `
Example ${index + 1}:
- Failure Mode: ${item.failureModes}
- Causes: ${item.causes}
- Effects: ${item.effects}
- Occurrence: ${item.occurrence}
- Severity: ${item.severity}
- Detection: ${item.detection}
- RPN: ${item.rpn}
- Rank: ${item.rank}
- Notes: ${item.notes}`)
      .join('\n');

    const contentContext = selectedContent ? `\n선택된 콘텐츠 정보:\n${selectedContent}` : '';

    return `다음은 의료 장비 FMEA 분석을 위한 단계입니다:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

기존 FMEA 데이터셋 예시:
${datasetExamples}

위의 예시들을 참고하여, 주어진 Step에 대해 정확히 3개의 실패 모드 예시를 생성해주세요.

응답은 반드시 다음 JSON 형식으로 제공해주세요:
[
  {
    "failureModes": "실패 모드 설명",
    "causes": "실패 원인",
    "effects": "실패 효과",
    "occurrence": 1-10 사이의 숫자,
    "severity": 1-10 사이의 숫자,
    "detection": 1-10 사이의 숫자,
    "rpn": occurrence * severity * detection,
    "rank": 1-10 사이의 숫자,
    "notes": "추가 참고사항"
  }
]

정확히 3개의 예시를 JSON 배열로 제공해주세요.`;
  }

  // 🎯 일반 예측 프롬프트 (데이터셋 없음)
  static generateGeneralPrompt(
    stepName: string,
    stepDescription: string,
    selectedContent?: string
  ): string {
    const contentContext = selectedContent ? `\n선택된 콘텐츠 정보:\n${selectedContent}` : '';

    return `다음은 의료 장비 FMEA 분석을 위한 단계입니다:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

이 Step에 대해 정확히 3개의 실패 모드 예시를 생성해주세요.

응답은 반드시 다음 JSON 형식으로 제공해주세요:
[
  {
    "failureModes": "실패 모드 설명",
    "causes": "실패 원인",
    "effects": "실패 효과",
    "occurrence": 1-10 사이의 숫자,
    "severity": 1-10 사이의 숫자,
    "detection": 1-10 사이의 숫자,
    "rpn": occurrence * severity * detection,
    "rank": 1-10 사이의 숫자,
    "notes": "추가 참고사항"
  }
]

정확히 3개의 예시를 JSON 배열로 제공해주세요.`;
  }

  // 🎯 단일 예시 생성 프롬프트
  static generateSingleExamplePrompt(
    stepName: string,
    stepDescription: string,
    dataset?: AIPredictionResult[],
    selectedContent?: string
  ): string {
    const contentContext = selectedContent ? `\n선택된 콘텐츠 정보:\n${selectedContent}` : '';

    if (dataset && dataset.length > 0) {
      const datasetExample = dataset[0];
      return `다음은 의료 장비 FMEA 분석을 위한 단계입니다:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

기존 FMEA 데이터 예시:
- Failure Mode: ${datasetExample.failureModes}
- Causes: ${datasetExample.causes}
- Effects: ${datasetExample.effects}
- Occurrence: ${datasetExample.occurrence}
- Severity: ${datasetExample.severity}
- Detection: ${datasetExample.detection}
- RPN: ${datasetExample.rpn}
- Rank: ${datasetExample.rank}
- Notes: ${datasetExample.notes}

위의 예시를 참고하여, 주어진 Step에 대해 1개의 실패 모드를 생성해주세요.

응답은 반드시 다음 JSON 형식으로 제공해주세요:
{
  "failureModes": "실패 모드 설명",
  "causes": "실패 원인",
  "effects": "실패 효과",
  "occurrence": 1-10 사이의 숫자,
  "severity": 1-10 사이의 숫자,
  "detection": 1-10 사이의 숫자,
  "rpn": occurrence * severity * detection,
  "rank": 1-10 사이의 숫자,
  "notes": "추가 참고사항"
}`;
    } else {
      return `다음은 의료 장비 FMEA 분석을 위한 단계입니다:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

이 Step에 대해 1개의 실패 모드를 생성해주세요.

응답은 반드시 다음 JSON 형식으로 제공해주세요:
{
  "failureModes": "실패 모드 설명",
  "causes": "실패 원인",
  "effects": "실패 효과",
  "occurrence": 1-10 사이의 숫자,
  "severity": 1-10 사이의 숫자,
  "detection": 1-10 사이의 숫자,
  "rpn": occurrence * severity * detection,
  "rank": 1-10 사이의 숫자,
  "notes": "추가 참고사항"
}`;
    }
  }
}
