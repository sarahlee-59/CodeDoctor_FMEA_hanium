import type { AIPredictionResult } from '../../entities/aiPrediction';

export class PromptGenerator {
  static generateMultipleExamplesPrompt(
    stepName: string,
    stepDescription: string,
    dataset: AIPredictionResult[],
    selectedContent?: string
  ): string {
    const datasetExamples = dataset
      .slice(0, 5)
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

    return `The following is a step for medical equipment FMEA analysis:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

Existing FMEA dataset examples:
${datasetExamples}

Please generate exactly 3 failure mode examples for the given Step, referencing the above examples.

Please respond in the following JSON format:
[
  {
    "failureModes": "Failure mode description",
    "causes": "Failure causes",
    "effects": "Failure effects",
    "occurrence": Number between 1-10,
    "severity": Number between 1-10,
    "detection": Number between 1-10,
    "rpn": occurrence * severity * detection,
    "rank": Number between 1-10,
    "notes": "Additional notes"
  }
]

Please provide exactly 3 examples as a JSON array.`;
  }

  static generateGeneralPrompt(
    stepName: string,
    stepDescription: string,
    selectedContent?: string
  ): string {
    const contentContext = selectedContent ? `\nSelected content information:\n${selectedContent}` : '';

    return `The following is a step for medical equipment FMEA analysis:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

Please generate exactly 3 failure mode examples for this Step.

Please respond in the following JSON format:
[
  {
    "failureModes": "Failure mode description",
    "causes": "Failure causes",
    "effects": "Failure effects",
    "occurrence": Number between 1-10,
    "severity": Number between 1-10,
    "detection": Number between 1-10,
    "rpn": occurrence * severity * detection,
    "rank": Number between 1-10,
    "notes": "Additional notes"
  }
]

Please provide exactly 3 examples as a JSON array.`;
  }

  static generateSingleExamplePrompt(
    stepName: string,
    stepDescription: string,
    dataset?: AIPredictionResult[],
    selectedContent?: string
  ): string {
    const contentContext = selectedContent ? `\nSelected content information:\n${selectedContent}` : '';

    if (dataset && dataset.length > 0) {
      const datasetExample = dataset[0];
      return `The following is a step for medical equipment FMEA analysis:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

Existing FMEA data example:
- Failure Mode: ${datasetExample.failureModes}
- Causes: ${datasetExample.causes}
- Effects: ${datasetExample.effects}
- Occurrence: ${datasetExample.occurrence}
- Severity: ${datasetExample.severity}
- Detection: ${datasetExample.detection}
- RPN: ${datasetExample.rpn}
- Rank: ${datasetExample.rank}
- Notes: ${datasetExample.notes}

Please generate 1 failure mode for the given Step, referencing the above example.

Please respond in the following JSON format:
{
  "failureModes": "Failure mode description",
  "causes": "Failure causes",
  "effects": "Failure effects",
  "occurrence": Number between 1-10,
  "severity": Number between 1-10,
  "detection": Number between 1-10,
  "rpn": occurrence * severity * detection,
  "rank": Number between 1-10,
  "notes": "Additional notes"
}`;
    } else {
      return `The following is a step for medical equipment FMEA analysis:

Step: ${stepName}
Description: ${stepDescription}${contentContext}

Please generate 1 failure mode for this Step.

Please respond in the following JSON format:
{
  "failureModes": "Failure mode description",
  "causes": "Failure causes",
  "effects": "Failure effects",
  "occurrence": Number between 1-10,
  "severity": Number between 1-10,
  "detection": Number between 1-10,
  "rpn": occurrence * severity * detection,
  "rank": Number between 1-10,
  "notes": "Additional notes"
}`;
    }
  }
}
