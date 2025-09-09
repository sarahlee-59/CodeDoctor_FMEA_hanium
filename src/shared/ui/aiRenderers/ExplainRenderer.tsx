import React from 'react';

interface ExplainRendererProps {
  data: any;
}

const ExplainRenderer: React.FC<ExplainRendererProps> = ({ data }) => {
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* 📚 설명 개요 */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
        <h3 className="text-xl font-bold text-indigo-900 mb-4 flex items-center">
          📚 {data.explanationType || 'FMEA Concept & Methodology'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.topic?.title && (
            <div className="bg-white rounded-lg p-4 border border-indigo-200 shadow-sm">
              <span className="text-sm font-medium text-indigo-700">주제</span>
              <div className="text-indigo-900 font-semibold mt-2 text-lg">{data.topic.title}</div>
            </div>
          )}
          {data.topic?.category && (
            <div className="bg-white rounded-lg p-4 border border-indigo-200 shadow-sm">
              <span className="text-sm font-medium text-indigo-700">카테고리</span>
              <div className="text-indigo-900 font-semibold mt-2 text-lg">{data.topic.category}</div>
            </div>
          )}
        </div>
      </div>

      {/* 🧠 개념 개요 */}
      {data.conceptOverview && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-blue-900 mb-4 flex items-center">
            🧠 Concept Overview
          </h4>
          <div className="space-y-4">
            {data.conceptOverview.definition && (
              <div className="bg-white rounded-lg p-4 border border-blue-200">
                <h5 className="font-semibold text-blue-800 mb-2">Definition</h5>
                <p className="text-blue-800">{data.conceptOverview.definition}</p>
              </div>
            )}
            {data.conceptOverview.purpose && (
              <div className="bg-white rounded-lg p-4 border border-blue-200">
                <h5 className="font-semibold text-blue-800 mb-2">Purpose</h5>
                <p className="text-blue-800">{data.conceptOverview.purpose}</p>
              </div>
            )}
            {data.conceptOverview.keyPrinciples && data.conceptOverview.keyPrinciples.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-blue-200">
                <h5 className="font-semibold text-blue-800 mb-2">Key Principles</h5>
                <ul className="text-blue-800 list-disc list-inside space-y-1">
                  {data.conceptOverview.keyPrinciples.map((principle: string, index: number) => (
                    <li key={index}>{principle}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 📋 단계별 가이드 */}
      {data.stepByStepGuide && data.stepByStepGuide.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-green-900 mb-4 flex items-center">
            📋 Step-by-Step Guide
          </h4>
          <div className="space-y-4">
            {data.stepByStepGuide.map((step: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-green-200 shadow-sm">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    {step.step}
                  </div>
                  <div className="flex-1">
                    <h5 className="font-semibold text-green-800 mb-2">{step.title}</h5>
                    <p className="text-green-800 mb-3">{step.description}</p>
                    {step.importantNotes && (
                      <div className="mb-2">
                        <span className="font-medium text-green-700">Important Notes:</span>
                        <p className="text-green-800 mt-1">{step.importantNotes}</p>
                      </div>
                    )}
                    {step.commonMistakes && (
                      <div>
                        <span className="font-medium text-green-700">Common Mistakes:</span>
                        <p className="text-green-800 mt-1">{step.commonMistakes}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ 모범 사례 */}
      {data.bestPractices && data.bestPractices.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-yellow-900 mb-4 flex items-center">
            ✅ Best Practices
          </h4>
          <div className="space-y-4">
            {data.bestPractices.map((practice: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-yellow-200 shadow-sm">
                <h5 className="font-semibold text-yellow-800 mb-2">{practice.practice}</h5>
                <div className="space-y-2 text-sm">
                  {practice.benefit && (
                    <div>
                      <span className="font-medium text-yellow-700">Benefit:</span>
                      <p className="text-yellow-800 mt-1">{practice.benefit}</p>
                    </div>
                  )}
                  {practice.implementation && (
                    <div>
                      <span className="font-medium text-yellow-700">Implementation:</span>
                      <p className="text-yellow-800 mt-1">{practice.implementation}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 📝 예시 */}
      {data.examples && data.examples.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-purple-900 mb-4 flex items-center">
            📝 Examples
          </h4>
          <div className="space-y-4">
            {data.examples.map((example: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
                <h5 className="font-semibold text-purple-800 mb-2">{example.scenario}</h5>
                <div className="space-y-2 text-sm">
                  {example.application && (
                    <div>
                      <span className="font-medium text-purple-700">Application:</span>
                      <p className="text-purple-800 mt-1">{example.application}</p>
                    </div>
                  )}
                  {example.outcome && (
                    <div>
                      <span className="font-medium text-purple-700">Outcome:</span>
                      <p className="text-purple-800 mt-1">{example.outcome}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🔗 관련 개념 */}
      {data.relatedConcepts && data.relatedConcepts.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-indigo-900 mb-4 flex items-center">
            🔗 Related Concepts
          </h4>
          <div className="space-y-4">
            {data.relatedConcepts.map((concept: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-indigo-200 shadow-sm">
                <h5 className="font-semibold text-indigo-800 mb-2">{concept.concept}</h5>
                <div className="space-y-2 text-sm">
                  {concept.relationship && (
                    <div>
                      <span className="font-medium text-indigo-700">Relationship:</span>
                      <p className="text-indigo-800 mt-1">{concept.relationship}</p>
                    </div>
                  )}
                  {concept.whenToUse && (
                    <div>
                      <span className="font-medium text-indigo-700">When to Use:</span>
                      <p className="text-indigo-800 mt-1">{concept.whenToUse}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🔧 문제 해결 */}
      {data.troubleshooting && data.troubleshooting.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center">
            🔧 Troubleshooting
          </h4>
          <div className="space-y-4">
            {data.troubleshooting.map((trouble: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-red-200 shadow-sm">
                <h5 className="font-semibold text-red-800 mb-2">{trouble.problem}</h5>
                <div className="space-y-2 text-sm">
                  {trouble.solution && (
                    <div>
                      <span className="font-medium text-red-700">Solution:</span>
                      <p className="text-red-800 mt-1">{trouble.solution}</p>
                    </div>
                  )}
                  {trouble.prevention && (
                    <div>
                      <span className="font-medium text-red-700">Prevention:</span>
                      <p className="text-red-800 mt-1">{trouble.prevention}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExplainRenderer;
