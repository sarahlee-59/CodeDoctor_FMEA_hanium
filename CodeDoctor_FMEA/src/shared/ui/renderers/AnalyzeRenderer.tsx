import React from 'react';

interface AnalyzeRendererProps {
  data: any;
}

const AnalyzeRenderer: React.FC<AnalyzeRendererProps> = ({ data }) => {
  if (!data) return null;

  return (
    <div className="space-y-6">
             {/* 🎯 분석 개요 */}
       <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-3">
        <h3 className="text-xl font-bold text-blue-900 mb-4 flex items-center">
          🔍 {data.analysisType || 'FMEA Risk Analysis'}
        </h3>
        <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
          <div className="space-y-3">
            {data.targetItem?.name && (
              <div>
                <span className="text-sm font-medium text-gray-800">분석 대상 - {data.targetItem.type}</span>
                <div className="text-blue-900 font-semibold mt-1 text-lg">{data.targetItem.name}</div>
              </div>
            )}
            <div className="flex items-center space-x-4">
              {data.targetItem?.currentStatus && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-800">현재 상태:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    data.targetItem.currentStatus === 'Active' ? 'bg-green-100 text-green-800' :
                    data.targetItem.currentStatus === 'Inactive' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {data.targetItem.currentStatus}
                  </span>
                </div>
              )}
              {data.riskAssessment?.overallRiskLevel && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-800">Threat:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    data.riskAssessment.overallRiskLevel === 'High' ? 'bg-red-100 text-red-800' :
                    data.riskAssessment.overallRiskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {data.riskAssessment.overallRiskLevel}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

             {/* 📊 위험도 평가 */}
       {data.riskAssessment && (
         <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center">
            📊 Risk Assessment
          </h4>
          
          {/* 위험도 점수 */}
          {data.riskAssessment.riskScore && (
            <div className="mb-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-red-600">{data.riskAssessment.riskScore}</div>
                <div className="text-red-700 font-medium">Risk Score</div>
                <div className="w-full bg-red-200 rounded-full h-3 mt-2">
                  <div 
                    className="bg-red-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(data.riskAssessment.riskScore, 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {/* 위험 요소들 */}
          {data.riskAssessment.riskFactors && Array.isArray(data.riskAssessment.riskFactors) && (
            <div className="space-y-3">
              <h5 className="font-semibold text-red-800">Risk Factors</h5>
              {data.riskAssessment.riskFactors.map((factor: any, index: number) => (
                <div key={index} className="bg-white rounded-lg p-4 border border-red-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-red-900">{factor.factor}</span>
                    <div className="flex space-x-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        factor.impact === 'High' ? 'bg-red-100 text-red-800' :
                        factor.impact === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        Impact: {factor.impact}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        factor.probability === 'High' ? 'bg-red-100 text-red-800' :
                        factor.probability === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        Probability: {factor.probability}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-red-700">{factor.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

             {/* 🚀 개선 영역 */}
       {data.improvementAreas && Array.isArray(data.improvementAreas) && (
         <div className="bg-green-50 border border-green-200 rounded-xl p-3">
          <h4 className="text-lg font-bold text-green-900 mb-4 flex items-center">
            🚀 Improvement Areas
          </h4>
          <div className="space-y-4">
            {data.improvementAreas.map((area: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-green-200 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="font-semibold text-green-900 text-lg">{area.area}</h5>
                  <div className="flex space-x-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      area.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                      area.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                      area.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {area.priority}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      area.implementationDifficulty === 'Hard' ? 'bg-red-100 text-red-800' :
                      area.implementationDifficulty === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {area.implementationDifficulty}
                    </span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-green-700">Current Gap</span>
                    <p className="text-green-800 mt-1">{area.currentGap}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-green-700">Recommendation</span>
                    <p className="text-green-800 mt-1">{area.recommendation}</p>
                  </div>
                </div>
                
                <div className="mt-3 p-3 bg-green-50 rounded-lg">
                  <span className="text-sm font-medium text-green-700">Expected Impact</span>
                  <p className="text-green-800 mt-1">{area.expectedImpact}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

             {/* 📈 트렌드 분석 */}
       {data.trendAnalysis && (
         <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
          <h4 className="text-lg font-bold text-purple-900 mb-4 flex items-center">
            📈 Trend Analysis
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 히스토리 트렌드 */}
            <div className="bg-white rounded-lg p-4 border border-purple-200">
              <h5 className="font-semibold text-purple-800 mb-3">Historical Trend</h5>
              <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                data.trendAnalysis.historicalTrend === 'Improving' ? 'bg-green-100 text-green-800' :
                data.trendAnalysis.historicalTrend === 'Stable' ? 'bg-blue-100 text-blue-800' :
                'bg-red-100 text-red-800'
              }`}>
                {data.trendAnalysis.historicalTrend}
              </div>
            </div>

            {/* 주요 메트릭 */}
            {data.trendAnalysis.keyMetrics && Array.isArray(data.trendAnalysis.keyMetrics) && (
              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <h5 className="font-semibold text-purple-800 mb-3">Key Metrics</h5>
                <div className="space-y-2">
                  {data.trendAnalysis.keyMetrics.map((metric: any, index: number) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-sm text-purple-700">{metric.metric}</span>
                      <div className="text-right">
                        <div className="font-semibold text-purple-900">{metric.currentValue} / {metric.targetValue}</div>
                        <div className="text-xs text-purple-500">{metric.unit}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

             {/* ✅ 액션 아이템 */}
       {data.actionItems && Array.isArray(data.actionItems) && (
         <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
          <h4 className="text-lg font-bold text-orange-900 mb-4 flex items-center">
            ✅ Action Items
          </h4>
          <div className="space-y-4">
            {data.actionItems.map((item: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-orange-200 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="font-semibold text-orange-900 text-lg">{item.action}</h5>
                  <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
                    {item.timeline}
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <span className="text-sm font-medium text-orange-700">Owner</span>
                    <p className="text-orange-800 mt-1">{item.owner}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-orange-700">Resources</span>
                    <p className="text-orange-800 mt-1">{item.resources}</p>
                  </div>
                </div>
                
                <div className="p-3 bg-orange-50 rounded-lg">
                  <span className="text-sm font-medium text-orange-700">Success Criteria</span>
                  <p className="text-orange-800 mt-1">{item.successCriteria}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyzeRenderer;
