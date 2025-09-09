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
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center">
            📊 Risk Assessment
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.riskAssessment.riskScore && (
              <div className="bg-white rounded-lg p-4 border border-red-200 shadow-sm">
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">{data.riskAssessment.riskScore}</div>
                  <div className="text-sm text-gray-600">Risk Score</div>
                </div>
              </div>
            )}
            {data.riskAssessment.riskFactors && data.riskAssessment.riskFactors.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-red-200 shadow-sm">
                <h5 className="font-semibold text-red-800 mb-3">Risk Factors</h5>
                <div className="space-y-2">
                  {data.riskAssessment.riskFactors.slice(0, 3).map((factor: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm text-red-700">{factor.factor}</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        factor.impact === 'High' ? 'bg-red-100 text-red-800' :
                        factor.impact === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {factor.impact}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🎯 개선 영역 */}
      {data.improvementAreas && data.improvementAreas.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-yellow-900 mb-4 flex items-center">
            🎯 Improvement Areas
          </h4>
          <div className="space-y-4">
            {data.improvementAreas.map((area: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-yellow-200 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="font-semibold text-yellow-800">{area.area}</h5>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    area.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                    area.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                    area.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {area.priority}
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  {area.currentGap && (
                    <div>
                      <span className="font-medium text-yellow-700">Current Gap:</span>
                      <p className="text-yellow-800 mt-1">{area.currentGap}</p>
                    </div>
                  )}
                  {area.recommendation && (
                    <div>
                      <span className="font-medium text-yellow-700">Recommendation:</span>
                      <p className="text-yellow-800 mt-1">{area.recommendation}</p>
                    </div>
                  )}
                  {area.expectedImpact && (
                    <div>
                      <span className="font-medium text-yellow-700">Expected Impact:</span>
                      <p className="text-yellow-800 mt-1">{area.expectedImpact}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 📈 트렌드 분석 */}
      {data.trendAnalysis && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-purple-900 mb-4 flex items-center">
            📈 Trend Analysis
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.trendAnalysis.historicalTrend && (
              <div className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
                <h5 className="font-semibold text-purple-800 mb-2">Historical Trend</h5>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  data.trendAnalysis.historicalTrend === 'Improving' ? 'bg-green-100 text-green-800' :
                  data.trendAnalysis.historicalTrend === 'Stable' ? 'bg-blue-100 text-blue-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {data.trendAnalysis.historicalTrend}
                </span>
              </div>
            )}
            {data.trendAnalysis.keyMetrics && data.trendAnalysis.keyMetrics.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
                <h5 className="font-semibold text-purple-800 mb-3">Key Metrics</h5>
                <div className="space-y-2">
                  {data.trendAnalysis.keyMetrics.slice(0, 2).map((metric: any, index: number) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm text-purple-700">{metric.metric}</span>
                      <span className="text-sm font-medium text-purple-800">
                        {metric.currentValue} / {metric.targetValue} {metric.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ✅ 액션 아이템 */}
      {data.actionItems && data.actionItems.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-green-900 mb-4 flex items-center">
            ✅ Action Items
          </h4>
          <div className="space-y-4">
            {data.actionItems.map((item: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-green-200 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="font-semibold text-green-800">{item.action}</h5>
                  <span className="text-sm text-green-600">{item.timeline}</span>
                </div>
                <div className="space-y-2 text-sm">
                  {item.owner && (
                    <div>
                      <span className="font-medium text-green-700">Owner:</span>
                      <span className="text-green-800 ml-2">{item.owner}</span>
                    </div>
                  )}
                  {item.resources && (
                    <div>
                      <span className="font-medium text-green-700">Resources:</span>
                      <span className="text-green-800 ml-2">{item.resources}</span>
                    </div>
                  )}
                  {item.successCriteria && (
                    <div>
                      <span className="font-medium text-green-700">Success Criteria:</span>
                      <p className="text-green-800 mt-1">{item.successCriteria}</p>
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

export default AnalyzeRenderer;
