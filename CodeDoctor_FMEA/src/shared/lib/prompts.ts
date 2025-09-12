// ? FMEA 분석을 위한 프롬프트 관리 파일
// 각 시퀀스별로 다른 프롬프트를 체계적으로 관리

export interface PromptContext {
  type: 'majorProcess' | 'step' | 'failureMode';
  name: string;
  description?: string;
  metadata?: {
    severity?: string;
    occurrence?: string;
    detection?: string;
    rpn?: number;
    [key: string]: any;
  };
}

// ? 기본 컨텍스트 생성
export const createBaseContext = (item?: PromptContext): string => {
  if (!item) return '일반적인 FMEA 분석';
  
  const metadataInfo = item.metadata ? 
    `\n현재 데이터: S=${item.metadata.severity || 'N/A'}, O=${item.metadata.occurrence || 'N/A'}, D=${item.metadata.detection || 'N/A'}, RPN=${item.metadata.rpn || 'N/A'}` : '';
  
  return `첨부된 항목: ${item.type} - ${item.name}\n${item.description || ''}${metadataInfo}`;
};

// ? 새로운 특화 프롬프트 함수들
export const createSpecializedPrompt = (type: 'analysis' | 'prediction' | 'explanation', item?: PromptContext): string => {
  const context = createBaseContext(item);
  
  switch (type) {
    case 'analysis':
      return createAnalysisPrompt(context);
    case 'prediction':
      return createPredictionPrompt(context);
    case 'explanation':
      return createExplanationPrompt(context);
    default:
      return createAnalysisPrompt(context);
  }
};

// ? 분석 특화 프롬프트 - 위험도 분석, 개선점 제안
export const createAnalysisPrompt = (context: string): string => `${context}

?? Important: Please respond in the following JSON format for analysis:

{
  "analysisType": "FMEA Risk Analysis",
  "targetItem": {
    "name": "Item Name",
    "type": "Process/Step/Failure Mode",
    "currentStatus": "Active/Inactive/Under Review"
  },
  "riskAssessment": {
    "overallRiskLevel": "High/Medium/Low",
    "riskScore": 85,
    "riskFactors": [
      {
        "factor": "Factor Name",
        "impact": "High/Medium/Low",
        "probability": "High/Medium/Low",
        "description": "Detailed description"
      }
    ]
  },
  "improvementAreas": [
    {
      "area": "Area Name",
      "priority": "Critical/High/Medium/Low",
      "currentGap": "Current gap description",
      "recommendation": "Specific improvement recommendation",
      "expectedImpact": "Expected improvement impact",
      "implementationDifficulty": "Easy/Medium/Hard"
    }
  ],
  "trendAnalysis": {
    "historicalTrend": "Improving/Stable/Declining",
    "keyMetrics": [
      {
        "metric": "Metric Name",
        "currentValue": 75,
        "targetValue": 90,
        "unit": "Percentage/Count/Score"
      }
    ]
  },
  "actionItems": [
    {
      "action": "Action description",
      "owner": "Responsible person/team",
      "timeline": "1 week/1 month/3 months",
      "resources": "Required resources",
      "successCriteria": "Success measurement criteria"
    }
  ]
}`;

// ? 예측 특화 프롬프트 - 발생 확률, 시나리오 예측
export const createPredictionPrompt = (context: string): string => `${context}

?? Important: Please respond in the following JSON format for prediction:

{
  "predictionType": "FMEA Risk Prediction",
  "targetItem": {
    "name": "Item Name",
    "type": "Process/Step/Failure Mode"
  },
  "probabilityForecast": {
    "shortTerm": {
      "period": "Next 3 months",
      "failureProbability": 0.15,
      "confidence": 0.85,
      "factors": ["Factor 1", "Factor 2"]
    },
    "mediumTerm": {
      "period": "Next 6 months",
      "failureProbability": 0.25,
      "confidence": 0.75,
      "factors": ["Factor 1", "Factor 2", "Factor 3"]
    },
    "longTerm": {
      "period": "Next 12 months",
      "failureProbability": 0.35,
      "confidence": 0.65,
      "factors": ["Factor 1", "Factor 2", "Factor 3", "Factor 4"]
    }
  },
  "scenarioAnalysis": [
    {
      "scenario": "Best Case",
      "probability": 0.20,
      "outcome": "Minimal failures, high efficiency",
      "conditions": ["Condition 1", "Condition 2"]
    },
    {
      "scenario": "Most Likely",
      "probability": 0.60,
      "outcome": "Moderate failures, acceptable efficiency",
      "conditions": ["Condition 1", "Condition 2", "Condition 3"]
    },
    {
      "scenario": "Worst Case",
      "probability": 0.20,
      "outcome": "High failures, low efficiency",
      "conditions": ["Condition 1", "Condition 2", "Condition 3", "Condition 4"]
    }
  ],
  "trendPrediction": {
    "direction": "Increasing/Decreasing/Stable",
    "confidence": 0.80,
    "drivingFactors": ["Factor 1", "Factor 2"],
    "mitigationEffectiveness": "High/Medium/Low"
  },
  "earlyWarningSignals": [
    {
      "signal": "Signal description",
      "threshold": "Threshold value",
      "action": "Required action when threshold is reached"
    }
  ]
}`;

// ? 설명 특화 프롬프트 - 개념, 절차, 방법론
export const createExplanationPrompt = (context: string): string => `${context}

?? Important: Please respond in the following JSON format for explanation:

{
  "explanationType": "FMEA Concept & Methodology",
  "topic": {
    "title": "Topic Title",
    "category": "Concept/Procedure/Methodology/Tool"
  },
  "conceptOverview": {
    "definition": "Clear definition of the concept",
    "purpose": "Why this concept is important",
    "keyPrinciples": ["Principle 1", "Principle 2", "Principle 3"]
  },
  "stepByStepGuide": [
    {
      "step": 1,
      "title": "Step Title",
      "description": "Detailed step description",
      "importantNotes": "Key points to remember",
      "commonMistakes": "Common mistakes to avoid"
    }
  ],
  "bestPractices": [
    {
      "practice": "Practice description",
      "benefit": "Why this practice is beneficial",
      "implementation": "How to implement this practice"
    }
  ],
  "examples": [
    {
      "scenario": "Scenario description",
      "application": "How the concept applies",
      "outcome": "Expected outcome"
    }
  ],
  "relatedConcepts": [
    {
      "concept": "Related concept name",
      "relationship": "How it relates to the main topic",
      "whenToUse": "When to use this related concept"
    }
  ],
  "troubleshooting": [
    {
      "problem": "Common problem description",
      "solution": "Solution approach",
      "prevention": "How to prevent this problem"
    }
  ]
}`;

// ? FMEA 분석 프롬프트
export const ANALYSIS_PROMPTS = {
  // 기본 FMEA 분석
  basic: (context: string) => `${context}

?? 중요: 아래 형식으로 응답하세요. JSON 앞에 이해 복기를, JSON 뒤에 상세한 Note를 포함하세요.

## 사용자 질문 이해 및 분석 시작

사용자님이 전달해주신 내용을 분석하여 FMEA 분석을 진행하겠습니다.

## FMEA 분석 결과

{
  "stepNumber": "1.1",
  "majorProcesses": "데이터 품질 관리",
  "step": "구조 명칭 및 라벨 검증",
  "substep": "윤곽선 품질 확인",
  "potentialFailureModes": "불량하게 그려진 윤곽선",
  "potentialCausesOfFailure": "부적절한 소프트웨어/하드웨어, 숙련되지 않은 작업자, 시간 제약, 부적절한 검토 절차, 데이터 불일치",
  "potentialEffectsOfFailure": "측정 오류, 시각적 이해 저하, 후속 작업 지연, 잘못된 치료 계획 수립",
  "avgO": 4,
  "avgS": 7,
  "avgD": 3,
  "avgRPN": 84,
  "rankNumber": 1,
  "notes": "윤곽선 그리기 과정에서 발생 가능한 오류 모드 분석. 특히 데이터 품질과 시스템 안정성에 중점을 두어, 사용자 경험 향상과 오류 발생 가능성을 최소화하는 것을 목표로 합니다. 정기적인 검토와 업데이트를 통해 지속적인 개선이 필요하며, 팀원들의 교육과 인식 제고도 중요한 요소입니다.",
  "mitigationPlan": [
    {
      "action": "고해상도 디스플레이 및 최신 그리기 도구 사용",
      "responsible": "IT 부서",
      "timeline": "1개월",
      "details": "저해상도 디스플레이를 고해상도로 교체하고, 오래된 그리기 도구를 최신 버전으로 업그레이드하여 윤곽선 그리기 품질을 향상시킵니다.",
      "priority": "High",
      "estimatedCost": "중간",
      "successMetrics": "윤곽선 품질 점수 20% 향상, 사용자 만족도 증가"
    },
    {
      "action": "작업자에 대한 윤곽선 그리기 교육 실시",
      "responsible": "훈련 담당자",
      "timeline": "2주",
      "details": "윤곽선 그리기 기법, 품질 기준, 검토 방법에 대한 체계적인 교육 프로그램을 개발하고 모든 관련 작업자에게 실시합니다.",
      "priority": "High",
      "estimatedCost": "낮음",
      "successMetrics": "교육 완료율 100%, 윤곽선 품질 표준 준수율 90% 이상"
    },
    {
      "action": "철저한 검토 절차 마련 및 시행",
      "responsible": "품질 관리팀",
      "timeline": "1개월",
      "details": "윤곽선 품질을 확인하고 수정하는 다단계 검토 프로세스를 구축하며, 자동화된 품질 검사 도구를 도입합니다.",
      "priority": "Medium",
      "estimatedCost": "중간",
      "successMetrics": "검토 프로세스 준수율 95%, 오류 발견율 30% 향상"
    },
    {
      "action": "데이터 소스 관리 및 일관성 유지",
      "responsible": "데이터 관리팀",
      "timeline": "1개월",
      "details": "윤곽선 그리기에 사용되는 데이터 소스의 표준화를 진행하고, 데이터 품질 검증 시스템을 구축하여 일관성을 유지합니다.",
      "priority": "Medium",
      "estimatedCost": "중간",
      "successMetrics": "데이터 일관성 95% 이상, 중복 데이터 80% 감소"
    }
  ]
}

## 추가 고려사항

위 분석 결과는 실제 DB에 저장되는 형식과 동일합니다. stepNumber는 기존 프로세스와 연계하여 설정하고, avgO(발생도), avgS(심각도), avgD(검출도)는 1-10 척도로 평가됩니다. avgRPN은 자동 계산되며, rankNumber는 우선순위를 나타냅니다.

?? 완화 계획은 반드시 상세하게 작성해주세요:
- action: 구체적이고 실행 가능한 조치사항
- responsible: 명확한 책임자 지정
- timeline: 현실적인 완료 기한
- details: 조치사항의 구체적인 실행 방법과 세부 내용
- priority: 우선순위 (High/Medium/Low)
- estimatedCost: 예상 비용 (높음/중간/낮음)
- successMetrics: 성공 지표 및 측정 방법

실제 적용 시에는 프로젝트의 특성과 환경에 맞게 조정이 필요할 수 있습니다.`,

  // Major Process 전용 분석
  majorProcess: (context: string) => `${context}

?? 중요: Major Process에 특화된 FMEA 분석을 진행해주세요. 프로세스 레벨의 위험 요소와 전체 워크플로우에 미치는 영향을 중점적으로 분석해주세요.

## Major Process FMEA 분석 결과

{
  "stepNumber": "MP.1",
  "majorProcesses": "데이터 품질 관리",
  "step": "전체 데이터 검증 프로세스",
  "substep": "종합 품질 관리",
  "potentialFailureModes": "데이터 품질 관리 프로세스 실패",
  "potentialCausesOfFailure": "표준화 부족, 담당자 교육 부족, 검증 절차 미흡, 기술적 한계, 리소스 부족",
  "potentialEffectsOfFailure": "전체 시스템 품질 저하, 사용자 신뢰도 하락, 비즈니스 프로세스 중단, 규정 준수 실패",
  "avgO": 3,
  "avgS": 9,
  "avgD": 4,
  "avgRPN": 108,
  "rankNumber": 1,
  "notes": "Major Process 레벨에서의 FMEA 분석으로, 전체 워크플로우에 미치는 영향을 종합적으로 평가했습니다. 프로세스 개선과 표준화가 가장 중요한 요소로 나타났습니다.",
  "mitigationPlan": [
    {
      "action": "프로세스 표준화 및 문서화",
      "responsible": "프로세스 관리팀",
      "timeline": "2개월",
      "details": "데이터 품질 관리 프로세스를 표준화하고 상세한 작업 지침서를 작성하여 모든 담당자가 일관된 방식으로 작업할 수 있도록 합니다.",
      "priority": "High",
      "estimatedCost": "중간",
      "successMetrics": "프로세스 준수율 95% 이상, 오류 발생률 50% 감소"
    }
  ]
}`,

  // Step 전용 분석
  step: (context: string) => `${context}

?? 중요: Step 레벨의 상세한 FMEA 분석을 진행해주세요. 구체적인 작업 단계에서 발생할 수 있는 위험 요소를 세밀하게 분석해주세요.

## Step FMEA 분석 결과

{
  "stepNumber": "1.2",
  "majorProcesses": "데이터 품질 관리",
  "step": "구조 명칭 및 라벨 검증",
  "substep": "윤곽선 품질 확인",
  "potentialFailureModes": "윤곽선 그리기 품질 저하",
  "potentialCausesOfFailure": "부적절한 도구, 숙련도 부족, 시간 압박, 검토 절차 부족, 데이터 불일치",
  "potentialEffectsOfFailure": "측정 정확도 저하, 후속 작업 지연, 품질 기준 미달, 사용자 불만",
  "avgO": 5,
  "avgS": 6,
  "avgD": 4,
  "avgRPN": 120,
  "rankNumber": 1,
  "notes": "Step 레벨에서의 구체적인 위험 요소 분석으로, 작업자 교육과 도구 개선이 가장 효과적인 개선 방안으로 나타났습니다.",
  "mitigationPlan": [
    {
      "action": "작업자 숙련도 향상 교육",
      "responsible": "인사팀",
      "timeline": "1개월",
      "details": "윤곽선 그리기 기법과 품질 기준에 대한 체계적인 교육 프로그램을 개발하고 정기적으로 실시합니다.",
      "priority": "High",
      "estimatedCost": "낮음",
      "successMetrics": "교육 완료율 100%, 품질 기준 준수율 90% 이상"
    }
  ]
}`,

  // Failure Mode 전용 분석
  failureMode: (context: string) => `${context}

?? 중요: Failure Mode에 대한 심층 분석을 진행해주세요. 구체적인 실패 시나리오와 그에 대한 대응 방안을 상세히 분석해주세요.

## Failure Mode 상세 분석 결과

{
  "stepNumber": "1.2.1",
  "majorProcesses": "데이터 품질 관리",
  "step": "구조 명칭 및 라벨 검증",
  "substep": "윤곽선 품질 확인",
  "potentialFailureModes": "불량한 윤곽선 그리기",
  "potentialCausesOfFailure": "도구 성능 한계, 작업자 실수, 시간 제약, 검토 부족, 기준 불명확",
  "potentialEffectsOfFailure": "데이터 신뢰성 저하, 분석 결과 오류, 의사결정 오류, 품질 기준 미달",
  "avgO": 6,
  "avgS": 7,
  "avgD": 3,
  "avgRPN": 126,
  "rankNumber": 1,
  "notes": "Failure Mode 레벨에서의 세밀한 분석으로, 실패의 구체적인 원인과 영향, 그리고 효과적인 대응 방안을 제시했습니다.",
  "mitigationPlan": [
    {
      "action": "자동화된 품질 검사 도구 도입",
      "responsible": "개발팀",
      "timeline": "3개월",
      "details": "AI 기반 윤곽선 품질 검사 도구를 개발하여 자동으로 품질을 평가하고 개선점을 제시합니다.",
      "priority": "High",
      "estimatedCost": "높음",
      "successMetrics": "품질 검사 자동화율 80% 이상, 오류 발견율 40% 향상"
    }
  ]
}`
};

// ? 예측 프롬프트
export const PREDICTION_PROMPTS = {
  // 위험도 예측
  riskAssessment: (context: string) => `${context}

위 항목의 위험도와 발생 가능성을 예측해주세요. 과거 데이터와 유사 사례를 바탕으로 한 정량적 예측과 정성적 평가를 제공해주세요.

## 예측 결과

### ? 위험도 예측
- **발생 가능성**: [예측값] (1-10 척도)
- **심각도**: [예측값] (1-10 척도)  
- **검출도**: [예측값] (1-10 척도)
- **예상 RPN**: [계산값]

### ? 향후 전망
- **단기 (1-3개월)**: [예측 내용]
- **중기 (3-12개월)**: [예측 내용]
- **장기 (1년 이상)**: [예측 내용]

### ? 신뢰도
- **예측 신뢰도**: [%]
- **주요 변수**: [변수들]
- **불확실성 요인**: [요인들]`,

  // 트렌드 예측
  trendAnalysis: (context: string) => `${context}

위 항목의 향후 트렌드와 변화 패턴을 예측해주세요. 시계열 분석과 패턴 인식을 통해 미래 동향을 분석해주세요.

## 트렌드 예측 결과

### ? 변화 패턴
- **현재 상태**: [현재 상황]
- **변화 방향**: [향후 방향]
- **변화 속도**: [변화 속도]

### ? 미래 시나리오
- **낙관적 시나리오**: [최선의 경우]
- **현실적 시나리오**: [가능성이 높은 경우]
- **비관적 시나리오**: [최악의 경우]

### ? 예측 근거
- **데이터 기반**: [데이터 분석 결과]
- **전문가 의견**: [전문가 평가]
- **시장 동향**: [시장 변화 요인]`
};

// ? 설명 프롬프트
export const EXPLANATION_PROMPTS = {
  // 개념 설명
  concept: (context: string) => `${context}

위 항목에 대한 개념, 절차, 방법론을 자세히 설명해주세요. FMEA 프로세스에서의 역할과 중요성을 포함하여 교육적 관점에서 설명해주세요.

## 개념 설명

### ? 정의 및 목적
[항목의 정의와 FMEA에서의 목적]

### ? 프로세스 내 역할
[전체 워크플로우에서의 위치와 역할]

### ? 주요 구성 요소
[항목을 구성하는 핵심 요소들]

### ?? 주의사항
[실행 시 주의해야 할 점들]

### ? 모범 사례
[효과적인 실행을 위한 모범 사례]`,

  // 절차 설명
  procedure: (context: string) => `${context}

위 항목의 실행 절차와 단계별 상세 내용을 설명해주세요. 실무에서 바로 적용할 수 있도록 구체적으로 설명해주세요.

## 실행 절차

### ? 사전 준비
[실행 전 필요한 준비사항들]

### ? 단계별 실행
1. **1단계**: [구체적 행동]
2. **2단계**: [구체적 행동]
3. **3단계**: [구체적 행동]

### ? 검증 포인트
[각 단계에서 확인해야 할 검증 항목들]

### ? 문제 발생 시 대응
[문제 발생 시 대응 방법]

### ? 성과 측정
[실행 결과를 측정하는 방법]`
};

// ? 생성 프롬프트
export const GENERATION_PROMPTS = {
  // 새로운 프로세스 생성
  newProcess: (context: string) => `${context}

위 항목을 기반으로 새로운 프로세스나 단계를 생성해주세요. 개선된 워크플로우와 추가 검증 단계를 포함한 확장된 프로세스를 제안해주세요.

## 새로운 프로세스 제안

{
  "processName": "개선된 [원본 프로세스명]",
  "processType": "enhanced",
  "originalProcess": "[원본 프로세스 정보]",
  "newSteps": [
    {
      "stepNumber": "1.1",
      "stepName": "사전 검증 단계",
      "description": "입력 데이터의 기본 유효성 검증",
      "purpose": "오류 데이터 사전 차단",
      "tools": ["데이터 검증 도구", "자동화 스크립트"],
      "expectedOutcome": "데이터 품질 향상"
    }
  ],
  "improvements": [
    {
      "area": "품질 관리",
      "improvement": "자동화된 품질 검사 도입",
      "benefit": "인적 오류 감소, 일관성 향상"
    }
  ],
  "implementationPlan": {
    "timeline": "3개월",
    "resources": ["개발팀", "품질관리팀"],
    "estimatedCost": "중간",
    "successMetrics": ["품질 향상 30%", "오류 감소 50%"]
  }
}`,

  // 개선된 워크플로우
  improvedWorkflow: (context: string) => `${context}

위 항목을 개선한 새로운 워크플로우를 제안해주세요. 효율성과 품질을 동시에 향상시킬 수 있는 혁신적인 접근 방법을 제시해주세요.

## 개선된 워크플로우

### ? 현재 워크플로우
[현재 프로세스의 흐름]

### ? 개선된 워크플로우
[새로운 프로세스의 흐름]

### ? 주요 개선점
- **효율성**: [효율성 향상 방안]
- **품질**: [품질 향상 방안]
- **안전성**: [안전성 향상 방안]

### ? 예상 효과
- **생산성**: [향상 예상치]
- **비용**: [절감 예상치]
- **품질**: [향상 예상치]

### ? 구현 로드맵
[단계별 구현 계획]`
};

// ? 프롬프트 팩토리 함수
export const createPrompt = (
  type: 'analysis' | 'prediction' | 'explanation' | 'generation',
  subType: string,
  context: PromptContext
): string => {
  const baseContext = createBaseContext(context);
  
  switch (type) {
    case 'analysis':
      if (subType === 'majorProcess') return ANALYSIS_PROMPTS.majorProcess(baseContext);
      if (subType === 'step') return ANALYSIS_PROMPTS.step(baseContext);
      if (subType === 'failureMode') return ANALYSIS_PROMPTS.failureMode(baseContext);
      return ANALYSIS_PROMPTS.basic(baseContext);
      
    case 'prediction':
      if (subType === 'trend') return PREDICTION_PROMPTS.trendAnalysis(baseContext);
      return PREDICTION_PROMPTS.riskAssessment(baseContext);
      
    case 'explanation':
      if (subType === 'procedure') return EXPLANATION_PROMPTS.procedure(baseContext);
      return EXPLANATION_PROMPTS.concept(baseContext);
      
    case 'generation':
      if (subType === 'workflow') return GENERATION_PROMPTS.improvedWorkflow(baseContext);
      return GENERATION_PROMPTS.newProcess(baseContext);
      
    default:
      return ANALYSIS_PROMPTS.basic(baseContext);
  }
};

// ? 간단한 프롬프트 생성 (기본 타입만)
export const createSimplePrompt = (
  type: 'analysis' | 'prediction' | 'explanation' | 'generation',
  context?: PromptContext
): string => {
  const baseContext = createBaseContext(context);
  
  switch (type) {
    case 'analysis':
      return `${baseContext}\n\n위 항목에 대한 FMEA 분석을 진행해주세요. 잠재적 실패 모드, 원인, 영향, 위험도 평가를 포함한 상세한 분석을 제공해주세요.`;
      
    case 'prediction':
      return `${baseContext}\n\n위 항목의 위험도와 발생 가능성을 예측해주세요. 과거 데이터와 유사 사례를 바탕으로 한 정량적 예측과 정성적 평가를 제공해주세요.`;
      
    case 'explanation':
      return `${baseContext}\n\n위 항목에 대한 개념, 절차, 방법론을 자세히 설명해주세요. FMEA 프로세스에서의 역할과 중요성을 포함하여 교육적 관점에서 설명해주세요.`;
      
    case 'generation':
      return `${baseContext}\n\n위 항목을 기반으로 새로운 프로세스나 단계를 생성해주세요. 개선된 워크플로우와 추가 검증 단계를 포함한 확장된 프로세스를 제안해주세요.`;
      
    default:
      return `${baseContext}\n\n위 항목에 대한 분석을 도와드리겠습니다.`;
  }
};
