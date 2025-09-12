import type { AIPredictionContext } from '../../entities/aiPrediction';
export const createBaseContext = (item?: AIPredictionContext): string => {
  if (!item) return 'General FMEA analysis';
  
  const metadataInfo = item.metadata ? 
    `\nCurrent data: S=${item.metadata.severity || 'N/A'}, O=${item.metadata.occurrence || 'N/A'}, D=${item.metadata.detection || 'N/A'}, RPN=${item.metadata.rpn || 'N/A'}` : '';
  
  return `Attached item: ${item.type} - ${item.name}\n${item.description || ''}${metadataInfo}`;
};

export const createSpecializedPrompt = (type: 'analysis' | 'prediction' | 'explanation', item?: AIPredictionContext): string => {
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

export const createAnalysisPrompt = (context: string): string => `${context}

⚠️ Important: Please respond in the following JSON format for analysis:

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

export const createPredictionPrompt = (context: string): string => `${context}

⚠️ Important: Please respond in the following JSON format for prediction:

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

export const createExplanationPrompt = (context: string): string => `${context}

⚠️ Important: Please respond in the following JSON format for explanation:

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

// 🎯 FMEA Analysis Prompts
export const ANALYSIS_PROMPTS = {
  // Basic FMEA Analysis
  basic: (context: string) => `${context}

⚠️ Important: Please respond in the following format. Include understanding review before JSON and detailed notes after JSON.

## User Question Understanding and Analysis Start

I will analyze the content you provided and conduct FMEA analysis.

## FMEA Analysis Results

{
  "stepNumber": "1.1",
  "majorProcesses": "Data Quality Management",
  "step": "Structure Naming and Label Verification",
  "substep": "Contour Quality Verification",
  "potentialFailureModes": "Poorly drawn contours",
  "potentialCausesOfFailure": "Inadequate software/hardware, unskilled operators, time constraints, insufficient review procedures, data inconsistency",
  "potentialEffectsOfFailure": "Measurement errors, reduced visual understanding, subsequent work delays, incorrect treatment planning",
  "avgO": 4,
  "avgS": 7,
  "avgD": 3,
  "avgRPN": 84,
  "rankNumber": 1,
  "notes": "Analysis of potential failure modes in the contour drawing process. Focus on data quality and system stability to improve user experience and minimize error occurrence. Regular review and updates are necessary for continuous improvement, and team education and awareness enhancement are also important factors.",
  "mitigationPlan": [
    {
      "action": "Use high-resolution displays and latest drawing tools",
      "responsible": "IT Department",
      "timeline": "1 month",
      "details": "Replace low-resolution displays with high-resolution ones and upgrade outdated drawing tools to the latest version to improve contour drawing quality.",
      "priority": "High",
      "estimatedCost": "Medium",
      "successMetrics": "20% improvement in contour quality score, increased user satisfaction"
    },
    {
      "action": "Conduct contour drawing training for operators",
      "responsible": "Training Coordinator",
      "timeline": "2 weeks",
      "details": "Develop systematic training programs on contour drawing techniques, quality standards, and review methods, and implement them for all relevant operators.",
      "priority": "High",
      "estimatedCost": "Low",
      "successMetrics": "100% training completion rate, 90%+ compliance with contour quality standards"
    },
    {
      "action": "Establish and implement thorough review procedures",
      "responsible": "Quality Management Team",
      "timeline": "1 month",
      "details": "Build multi-stage review processes to verify and correct contour quality, and introduce automated quality inspection tools.",
      "priority": "Medium",
      "estimatedCost": "Medium",
      "successMetrics": "95% compliance with review process, 30% improvement in error detection rate"
    },
    {
      "action": "Data source management and consistency maintenance",
      "responsible": "Data Management Team",
      "timeline": "1 month",
      "details": "Standardize data sources used for contour drawing and build data quality verification systems to maintain consistency.",
      "priority": "Medium",
      "estimatedCost": "Medium",
      "successMetrics": "95%+ data consistency, 80% reduction in duplicate data"
    }
  ]
}

## Additional Considerations

The above analysis results are in the same format as stored in the actual database. stepNumber is set in connection with existing processes, and avgO (Occurrence), avgS (Severity), avgD (Detection) are evaluated on a 1-10 scale. avgRPN is automatically calculated, and rankNumber indicates priority.

⚠️ Mitigation plans must be written in detail:
- action: Specific and actionable measures
- responsible: Clear designation of responsible party
- timeline: Realistic completion deadline
- details: Specific execution methods and detailed content of measures
- priority: Priority (High/Medium/Low)
- estimatedCost: Estimated cost (High/Medium/Low)
- successMetrics: Success indicators and measurement methods

Adjustments may be necessary according to project characteristics and environment when actually applied.`,

  // Major Process Specific Analysis
  majorProcess: (context: string) => `${context}

⚠️ Important: Please conduct FMEA analysis specialized for Major Process. Focus on analyzing risk factors at the process level and their impact on the entire workflow.

## Major Process FMEA Analysis Results

{
  "stepNumber": "MP.1",
  "majorProcesses": "Data Quality Management",
  "step": "Overall Data Validation Process",
  "substep": "Comprehensive Quality Management",
  "potentialFailureModes": "Data quality management process failure",
  "potentialCausesOfFailure": "Lack of standardization, insufficient operator training, inadequate validation procedures, technical limitations, resource shortage",
  "potentialEffectsOfFailure": "Overall system quality degradation, user trust decline, business process interruption, compliance failure",
  "avgO": 3,
  "avgS": 9,
  "avgD": 4,
  "avgRPN": 108,
  "rankNumber": 1,
  "notes": "FMEA analysis at the Major Process level, comprehensively evaluating the impact on the entire workflow. Process improvement and standardization emerged as the most important factors.",
  "mitigationPlan": [
    {
      "action": "Process standardization and documentation",
      "responsible": "Process Management Team",
      "timeline": "2 months",
      "details": "Standardize data quality management processes and create detailed work instructions so all responsible parties can work in a consistent manner.",
      "priority": "High",
      "estimatedCost": "Medium",
      "successMetrics": "95%+ process compliance rate, 50% reduction in error occurrence rate"
    }
  ]
}`,

  // Step Specific Analysis
  step: (context: string) => `${context}

⚠️ Important: Please conduct detailed FMEA analysis at the Step level. Carefully analyze risk factors that may occur in specific work stages.

## Step FMEA Analysis Results

{
  "stepNumber": "1.2",
  "majorProcesses": "Data Quality Management",
  "step": "Structure Naming and Label Verification",
  "substep": "Contour Quality Verification",
  "potentialFailureModes": "Contour drawing quality degradation",
  "potentialCausesOfFailure": "Inadequate tools, lack of expertise, time pressure, insufficient review procedures, data inconsistency",
  "potentialEffectsOfFailure": "Reduced measurement accuracy, subsequent work delays, failure to meet quality standards, user dissatisfaction",
  "avgO": 5,
  "avgS": 6,
  "avgD": 4,
  "avgRPN": 120,
  "rankNumber": 1,
  "notes": "Specific risk factor analysis at the Step level, showing that operator training and tool improvement are the most effective improvement measures.",
  "mitigationPlan": [
    {
      "action": "Operator skill enhancement training",
      "responsible": "HR Department",
      "timeline": "1 month",
      "details": "Develop systematic training programs on contour drawing techniques and quality standards, and conduct them regularly.",
      "priority": "High",
      "estimatedCost": "Low",
      "successMetrics": "100% training completion rate, 90%+ compliance with quality standards"
    }
  ]
}`,

  // Failure Mode Specific Analysis
  failureMode: (context: string) => `${context}

⚠️ Important: Please conduct in-depth analysis of Failure Mode. Analyze specific failure scenarios and their corresponding response measures in detail.

## Failure Mode Detailed Analysis Results

{
  "stepNumber": "1.2.1",
  "majorProcesses": "Data Quality Management",
  "step": "Structure Naming and Label Verification",
  "substep": "Contour Quality Verification",
  "potentialFailureModes": "Poor contour drawing",
  "potentialCausesOfFailure": "Tool performance limitations, operator errors, time constraints, insufficient review, unclear standards",
  "potentialEffectsOfFailure": "Reduced data reliability, analysis result errors, decision-making errors, failure to meet quality standards",
  "avgO": 6,
  "avgS": 7,
  "avgD": 3,
  "avgRPN": 126,
  "rankNumber": 1,
  "notes": "Detailed analysis at the Failure Mode level, presenting specific causes and effects of failure, as well as effective response measures.",
  "mitigationPlan": [
    {
      "action": "Introduction of automated quality inspection tools",
      "responsible": "Development Team",
      "timeline": "3 months",
      "details": "Develop AI-based contour quality inspection tools to automatically evaluate quality and suggest improvements.",
      "priority": "High",
      "estimatedCost": "High",
      "successMetrics": "80%+ quality inspection automation rate, 40% improvement in error detection rate"
    }
  ]
}`
};

// 🎯 Prediction Prompts
export const PREDICTION_PROMPTS = {
  // Risk Assessment
  riskAssessment: (context: string) => `${context}

Please predict the risk level and occurrence probability of the above item. Provide quantitative predictions and qualitative assessments based on historical data and similar cases.

## Prediction Results

### 📊 Risk Assessment
- **Occurrence Probability**: [Predicted value] (1-10 scale)
- **Severity**: [Predicted value] (1-10 scale)  
- **Detection**: [Predicted value] (1-10 scale)
- **Expected RPN**: [Calculated value]

### 🔮 Future Outlook
- **Short-term (1-3 months)**: [Prediction content]
- **Medium-term (3-12 months)**: [Prediction content]
- **Long-term (1+ years)**: [Prediction content]

### 📈 Confidence Level
- **Prediction Confidence**: [%]
- **Key Variables**: [Variables]
- **Uncertainty Factors**: [Factors]`,

  // Trend Analysis
  trendAnalysis: (context: string) => `${context}

Please predict future trends and change patterns of the above item. Analyze future trends through time series analysis and pattern recognition.

## Trend Prediction Results

### 📈 Change Patterns
- **Current State**: [Current situation]
- **Change Direction**: [Future direction]
- **Change Speed**: [Change speed]

### 🔮 Future Scenarios
- **Optimistic Scenario**: [Best case]
- **Realistic Scenario**: [Most likely case]
- **Pessimistic Scenario**: [Worst case]

### 📊 Prediction Basis
- **Data-driven**: [Data analysis results]
- **Expert Opinion**: [Expert evaluation]
- **Market Trends**: [Market change factors]`
};

// 🎯 Explanation Prompts
export const EXPLANATION_PROMPTS = {
  // Concept Explanation
  concept: (context: string) => `${context}

Please explain in detail the concepts, procedures, and methodologies of the above item. Explain from an educational perspective, including its role and importance in the FMEA process.

## Concept Explanation

### 📚 Definition and Purpose
[Definition of the item and its purpose in FMEA]

### 🔄 Role in Process
[Position and role in the overall workflow]

### 🧩 Key Components
[Core elements that make up the item]

### ⚠️ Precautions
[Points to be careful about during execution]

### ✅ Best Practices
[Best practices for effective execution]`,

  // Procedure Explanation
  procedure: (context: string) => `${context}

Please explain the execution procedures and detailed step-by-step content of the above item. Explain specifically so that it can be applied directly in practice.

## Execution Procedures

### 🛠️ Pre-preparation
[Preparation items needed before execution]

### 📋 Step-by-step Execution
1. **Step 1**: [Specific action]
2. **Step 2**: [Specific action]
3. **Step 3**: [Specific action]

### ✅ Verification Points
[Verification items to check at each step]

### 🚨 Response to Problems
[How to respond when problems occur]

### 📊 Performance Measurement
[How to measure execution results]`
};

// 🎯 Generation Prompts
export const GENERATION_PROMPTS = {
  // New Process Generation
  newProcess: (context: string) => `${context}

Please suggest a concise and practical new process based on the above item.

⚠️ Important: Please provide responses only in the following JSON format, omitting detailed explanations.

{
  "processName": "Improved Process Name",
  "processType": "enhanced",
  "originalProcess": "Original process information",
  "newSteps": [
    {
      "stepNumber": "1.1",
      "stepName": "Step Name",
      "description": "Brief description (within 50 characters)",
      "purpose": "Purpose (within 30 characters)",
      "tools": ["Tool1", "Tool2"],
      "expectedOutcome": "Expected outcome (within 30 characters)"
    }
  ],
  "improvements": [
    {
      "area": "Improvement Area",
      "improvement": "Improvement content (within 40 characters)",
      "benefit": "Expected effect (within 30 characters)"
    }
  ],
  "implementationPlan": {
    "timeline": "Implementation period",
    "resources": ["Required resources"],
    "estimatedCost": "Estimated cost",
    "successMetrics": ["Success indicators"]
  }
}`,

  // Improved Workflow
  improvedWorkflow: (context: string) => `${context}

Please suggest a concise workflow improved from the above item.

⚠️ Important: Please provide responses only in the following JSON format, omitting detailed explanations.

{
  "currentWorkflow": "Current workflow (within 100 characters)",
  "improvedWorkflow": "Improved workflow (within 100 characters)",
  "keyImprovements": [
    {
      "area": "Improvement Area",
      "improvement": "Improvement content (within 50 characters)",
      "benefit": "Expected effect (within 30 characters)"
    }
  ],
  "expectedEffects": {
    "productivity": "Productivity improvement (within 30 characters)",
    "cost": "Cost reduction (within 30 characters)",
    "quality": "Quality improvement (within 30 characters)"
  },
  "implementationSteps": [
    {
      "step": 1,
      "action": "Implementation step (within 50 characters)",
      "timeline": "Required time"
    }
  ]
}`
};

// 🎯 Prompt Factory Functions
export const createPrompt = (
  type: 'analysis' | 'prediction' | 'explanation' | 'generation',
  subType: string,
  context: AIPredictionContext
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

// 🎯 Simple Prompt Generation (Basic Types Only)
export const createSimplePrompt = (
  type: 'analysis' | 'prediction' | 'explanation' | 'generation',
  context?: AIPredictionContext
): string => {
  const baseContext = createBaseContext(context);
  
  switch (type) {
    case 'analysis':
      return `${baseContext}\n\n⚠️ Important: Please provide concise and practical FMEA analysis. Omit detailed explanations and respond only with core content in JSON format.`;
      
    case 'prediction':
      return `${baseContext}\n\n⚠️ Important: Please provide concise risk assessment predictions. Omit detailed explanations and respond only with core prediction results in JSON format.`;
      
    case 'explanation':
      return `${baseContext}\n\n⚠️ Important: Please provide concise concept explanations. Omit detailed explanations and respond only with core content in JSON format.`;
      
    case 'generation':
      return `${baseContext}\n\n⚠️ Important: Please provide concise process suggestions. Omit detailed explanations and respond only with core suggestions in JSON format.`;
      
    default:
      return `${baseContext}\n\n⚠️ Important: Please provide concise analysis. Omit detailed explanations and respond only with core content in JSON format.`;
  }
};
