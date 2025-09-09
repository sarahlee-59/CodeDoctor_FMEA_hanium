import React from 'react';

interface PredictRendererProps {
  data: any;
  onGenerateFromPrediction?: (predictionData: any) => void;
  onSwitchToGenerate?: (predictionData: any) => void;
}

const PredictRenderer: React.FC<PredictRendererProps> = ({ data, onGenerateFromPrediction, onSwitchToGenerate }) => {
  if (!data) return null;

  // 🚀 예측 결과를 바탕으로 Failure Mode 생성
  const handleGenerateFromPrediction = () => {
    if (onGenerateFromPrediction) {
      onGenerateFromPrediction(data);
    }
  };

  // 🎯 Predict → Generate 모드 전환
  const handleSwitchToGenerate = () => {
    if (onSwitchToGenerate) {
      onSwitchToGenerate(data);
    }
  };

  return (
    <div className="space-y-6">
      {/* 🔮 예측 개요 */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6">
        <h3 className="text-xl font-bold text-green-900 mb-4 flex items-center">
          🔮 {data.predictionType || 'FMEA Risk Prediction'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.targetItem?.name && (
            <div className="bg-white rounded-lg p-4 border border-green-200 shadow-sm">
              <span className="text-sm font-medium text-green-700">예측 대상</span>
              <div className="text-green-900 font-semibold mt-2 text-lg">{data.targetItem.name}</div>
              <div className="text-green-600 text-sm mt-1">{data.targetItem.type}</div>
            </div>
          )}
        </div>
      </div>

      {/* 📊 확률 예측 */}
      {data.probabilityForecast && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-blue-900 mb-4 flex items-center">
            📊 Probability Forecast
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.probabilityForecast.shortTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-2">{data.probabilityForecast.shortTerm.period}</h5>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {(data.probabilityForecast.shortTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Failure Probability</div>
                </div>
                <div className="mt-2 text-xs text-blue-700">
                  Confidence: {(data.probabilityForecast.shortTerm.confidence * 100).toFixed(0)}%
                </div>
              </div>
            )}
            {data.probabilityForecast.mediumTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-2">{data.probabilityForecast.mediumTerm.period}</h5>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {(data.probabilityForecast.mediumTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Failure Probability</div>
                </div>
                <div className="mt-2 text-xs text-blue-700">
                  Confidence: {(data.probabilityForecast.mediumTerm.confidence * 100).toFixed(0)}%
                </div>
              </div>
            )}
            {data.probabilityForecast.longTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-2">{data.probabilityForecast.longTerm.period}</h5>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {(data.probabilityForecast.longTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Failure Probability</div>
                </div>
                <div className="mt-2 text-xs text-blue-700">
                  Confidence: {(data.probabilityForecast.longTerm.confidence * 100).toFixed(0)}%
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🎭 시나리오 분석 */}
      {data.scenarioAnalysis && data.scenarioAnalysis.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-purple-900 mb-4 flex items-center">
            🎭 Scenario Analysis
          </h4>
          <div className="space-y-4">
            {data.scenarioAnalysis.map((scenario: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="font-semibold text-purple-800">{scenario.scenario}</h5>
                  <span className="text-sm font-medium text-purple-600">
                    {(scenario.probability * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium text-purple-700">Outcome:</span>
                    <p className="text-purple-800 mt-1">{scenario.outcome}</p>
                  </div>
                  {scenario.conditions && scenario.conditions.length > 0 && (
                    <div>
                      <span className="font-medium text-purple-700">Conditions:</span>
                      <ul className="text-purple-800 mt-1 list-disc list-inside">
                        {scenario.conditions.map((condition: string, condIndex: number) => (
                          <li key={condIndex}>{condition}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 📈 트렌드 예측 */}
      {data.trendPrediction && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-orange-900 mb-4 flex items-center">
            📈 Trend Prediction
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-lg p-4 border border-orange-200 shadow-sm">
              <h5 className="font-semibold text-orange-800 mb-2">Direction</h5>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                data.trendPrediction.direction === 'Increasing' ? 'bg-red-100 text-red-800' :
                data.trendPrediction.direction === 'Decreasing' ? 'bg-green-100 text-green-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {data.trendPrediction.direction}
              </span>
              <div className="mt-2 text-xs text-orange-700">
                Confidence: {(data.trendPrediction.confidence * 100).toFixed(0)}%
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 border border-orange-200 shadow-sm">
              <h5 className="font-semibold text-orange-800 mb-2">Mitigation Effectiveness</h5>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                data.trendPrediction.mitigationEffectiveness === 'High' ? 'bg-green-100 text-green-800' :
                data.trendPrediction.mitigationEffectiveness === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {data.trendPrediction.mitigationEffectiveness}
              </span>
            </div>
          </div>
          {data.trendPrediction.drivingFactors && data.trendPrediction.drivingFactors.length > 0 && (
            <div className="mt-4 bg-white rounded-lg p-4 border border-orange-200 shadow-sm">
              <h5 className="font-semibold text-orange-800 mb-2">Driving Factors</h5>
              <div className="flex flex-wrap gap-2">
                {data.trendPrediction.drivingFactors.map((factor: string, index: number) => (
                  <span key={index} className="px-2 py-1 bg-orange-100 text-orange-800 rounded text-sm">
                    {factor}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 🚨 조기 경고 신호 */}
      {data.earlyWarningSignals && data.earlyWarningSignals.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center">
            🚨 Early Warning Signals
          </h4>
          <div className="space-y-4">
            {data.earlyWarningSignals.map((signal: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-red-200 shadow-sm">
                <h5 className="font-semibold text-red-800 mb-2">{signal.signal}</h5>
                <div className="space-y-2 text-sm">
                  {signal.threshold && (
                    <div>
                      <span className="font-medium text-red-700">Threshold:</span>
                      <span className="text-red-800 ml-2">{signal.threshold}</span>
                    </div>
                  )}
                  {signal.action && (
                    <div>
                      <span className="font-medium text-red-700">Action:</span>
                      <p className="text-red-800 mt-1">{signal.action}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🎯 액션 버튼들 */}
      <div className="flex space-x-4">
        <button
          onClick={handleGenerateFromPrediction}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          🚀 Generate Failure Mode
        </button>
        <button
          onClick={handleSwitchToGenerate}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
        >
          🎯 Switch to Generate
        </button>
      </div>
    </div>
  );
};

export default PredictRenderer;
