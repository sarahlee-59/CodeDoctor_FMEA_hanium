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
            {/* 단기 예측 */}
            {data.probabilityForecast.shortTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-3">{data.probabilityForecast.shortTerm.period}</h5>
                <div className="text-center mb-3">
                  <div className="text-3xl font-bold text-blue-600">
                    {(data.probabilityForecast.shortTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-blue-700 text-sm">Failure Probability</div>
                </div>
                <div className="mb-3">
                  <div className="flex justify-between text-sm text-blue-600 mb-1">
                    <span>Confidence</span>
                    <span>{(data.probabilityForecast.shortTerm.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${data.probabilityForecast.shortTerm.confidence * 100}%` }}
                    ></div>
                  </div>
                </div>
                {data.probabilityForecast.shortTerm.factors && (
                  <div className="text-xs text-blue-600">
                    <span className="font-medium">Factors:</span> {data.probabilityForecast.shortTerm.factors.join(', ')}
                  </div>
                )}
              </div>
            )}

            {/* 중기 예측 */}
            {data.probabilityForecast.mediumTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-3">{data.probabilityForecast.mediumTerm.period}</h5>
                <div className="text-center mb-3">
                  <div className="text-3xl font-bold text-blue-600">
                    {(data.probabilityForecast.mediumTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-blue-700 text-sm">Failure Probability</div>
                </div>
                <div className="mb-3">
                  <div className="flex justify-between text-sm text-blue-600 mb-1">
                    <span>Confidence</span>
                    <span>{(data.probabilityForecast.mediumTerm.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${data.probabilityForecast.mediumTerm.confidence * 100}%` }}
                    ></div>
                  </div>
                </div>
                {data.probabilityForecast.mediumTerm.factors && (
                  <div className="text-xs text-blue-600">
                    <span className="font-medium">Factors:</span> {data.probabilityForecast.mediumTerm.factors.join(', ')}
                  </div>
                )}
              </div>
            )}

            {/* 장기 예측 */}
            {data.probabilityForecast.longTerm && (
              <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
                <h5 className="font-semibold text-blue-800 mb-3">{data.probabilityForecast.longTerm.period}</h5>
                <div className="text-center mb-3">
                  <div className="text-3xl font-bold text-blue-600">
                    {(data.probabilityForecast.longTerm.failureProbability * 100).toFixed(1)}%
                  </div>
                  <div className="text-blue-700 text-sm">Failure Probability</div>
                </div>
                <div className="mb-3">
                  <div className="flex justify-between text-sm text-blue-600 mb-1">
                    <span>Confidence</span>
                    <span>{(data.probabilityForecast.longTerm.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${data.probabilityForecast.longTerm.confidence * 100}%` }}
                    ></div>
                  </div>
                </div>
                {data.probabilityForecast.longTerm.factors && (
                  <div className="text-xs text-blue-600">
                    <span className="font-medium">Factors:</span> {data.probabilityForecast.longTerm.factors.join(', ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

             {/* 🎭 시나리오 분석 */}
       {data.scenarioAnalysis && Array.isArray(data.scenarioAnalysis) && (
         <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
           <h4 className="text-lg font-bold text-purple-900 mb-4 flex items-center">
             🎭 Scenario Analysis
           </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.scenarioAnalysis.map((scenario: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
                <div className="text-center mb-3">
                  <h5 className="font-semibold text-purple-800 text-lg mb-2">{scenario.scenario}</h5>
                  <div className="text-2xl font-bold text-purple-600 mb-1">
                    {(scenario.probability * 100).toFixed(0)}%
                  </div>
                  <div className="text-purple-600 text-sm">Probability</div>
                </div>
                
                <div className="mb-3">
                  <span className="text-sm font-medium text-purple-700">Outcome</span>
                  <p className="text-purple-800 mt-1 text-sm">{scenario.outcome}</p>
                </div>
                
                {scenario.conditions && Array.isArray(scenario.conditions) && (
                  <div>
                    <span className="text-sm font-medium text-purple-700">Conditions</span>
                    <div className="mt-1 space-y-1">
                      {scenario.conditions.map((condition: string, condIndex: number) => (
                        <div key={condIndex} className="flex items-center text-sm text-purple-700">
                          <span className="w-2 h-2 bg-purple-400 rounded-full mr-2"></span>
                          {condition}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg p-4 border border-orange-200">
              <h5 className="font-semibold text-orange-800 mb-3">Direction</h5>
              <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                data.trendPrediction.direction === 'Increasing' ? 'bg-red-100 text-red-800' :
                data.trendPrediction.direction === 'Decreasing' ? 'bg-green-100 text-green-800' :
                'bg-blue-100 text-blue-800'
              }`}>
                {data.trendPrediction.direction}
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-orange-200">
              <h5 className="font-semibold text-orange-800 mb-3">Confidence</h5>
              <div className="mb-2">
                <div className="flex justify-between text-sm text-orange-600 mb-1">
                  <span>{(data.trendPrediction.confidence * 100).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-orange-200 rounded-full h-3">
                  <div 
                    className="bg-orange-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${data.trendPrediction.confidence * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
          
          {data.trendPrediction.drivingFactors && Array.isArray(data.trendPrediction.drivingFactors) && (
            <div className="mt-4 bg-white rounded-lg p-4 border border-orange-200">
              <h5 className="font-semibold text-orange-800 mb-3">Driving Factors</h5>
              <div className="flex flex-wrap gap-2">
                {data.trendPrediction.drivingFactors.map((factor: string, index: number) => (
                  <span key={index} className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">
                    {factor}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {data.trendPrediction.mitigationEffectiveness && (
            <div className="mt-4 bg-white rounded-lg p-4 border border-orange-200">
              <h5 className="font-semibold text-orange-800 mb-3">Mitigation Effectiveness</h5>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                data.trendPrediction.mitigationEffectiveness === 'High' ? 'bg-green-100 text-green-800' :
                data.trendPrediction.mitigationEffectiveness === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {data.trendPrediction.mitigationEffectiveness}
              </span>
            </div>
          )}
        </div>
      )}

             {/* ⚠️ 조기 경고 신호 */}
       {data.earlyWarningSignals && Array.isArray(data.earlyWarningSignals) && (
         <div className="bg-red-50 border border-red-200 rounded-xl p-6">
           <h4 className="text-lg font-bold text-red-900 mb-4 flex items-center">
             ⚠️ Early Warning Signals
           </h4>
          <div className="space-y-4">
            {data.earlyWarningSignals.map((signal: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-red-200 shadow-sm">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-red-600 font-bold text-sm">{index + 1}</span>
                  </div>
                  <div className="flex-1">
                    <h5 className="font-semibold text-red-900 mb-2">{signal.signal}</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium text-red-700">Threshold</span>
                        <p className="text-red-800 mt-1">{signal.threshold}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-red-700">Required Action</span>
                        <p className="text-red-800 mt-1">{signal.action}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🚀 Generate Failure Mode with this prediction result */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-3">
        <h4 className="text-lg font-bold text-indigo-900 mb-4 flex items-center">
          🚀 Generate Failure Mode with this prediction result
        </h4>
        <div className="bg-white rounded-lg p-4 border border-indigo-200 shadow-sm">
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-indigo-700 text-sm mb-3">
                Based on the prediction analysis, you can now generate a comprehensive Failure Mode entry
              </p>
              <button 
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors duration-200 flex items-center mx-auto space-x-2"
                onClick={handleSwitchToGenerate}
              >
                <span>🎯</span>
                <span>Generate Failure Mode</span>
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="bg-indigo-50 rounded-lg p-3">
                <h5 className="font-semibold text-indigo-800 mb-2">Prediction Summary</h5>
                <div className="space-y-2 text-sm">
                  {data.targetItem?.name && (
                    <div>
                      <span className="text-indigo-600 font-medium">Target:</span>
                      <span className="text-indigo-800 ml-2">{data.targetItem.name}</span>
                    </div>
                  )}
                  {data.probabilityForecast?.shortTerm && (
                    <div>
                      <span className="text-indigo-600 font-medium">Short-term Risk:</span>
                      <span className="text-indigo-800 ml-2">
                        {((data.probabilityForecast.shortTerm.failureProbability || 0) * 100).toFixed(1)}%
                      </span>
                    </div>
                  )}
                  {data.trendPrediction?.direction && (
                    <div>
                      <span className="text-indigo-600 font-medium">Trend:</span>
                      <span className="text-indigo-800 ml-2">{data.trendPrediction.direction}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="bg-purple-50 rounded-lg p-3">
                <h5 className="font-semibold text-purple-800 mb-2">Key Insights</h5>
                <div className="space-y-2 text-sm">
                  {data.earlyWarningSignals && data.earlyWarningSignals.length > 0 && (
                    <div>
                      <span className="text-purple-600 font-medium">Warning Signals:</span>
                      <span className="text-purple-800 ml-2">{data.earlyWarningSignals.length} detected</span>
                    </div>
                  )}
                  {data.scenarioAnalysis && data.scenarioAnalysis.length > 0 && (
                    <div>
                      <span className="text-purple-600 font-medium">Scenarios:</span>
                      <span className="text-purple-800 ml-2">{data.scenarioAnalysis.length} analyzed</span>
                    </div>
                  )}
                  {data.trendPrediction?.mitigationEffectiveness && (
                    <div>
                      <span className="text-purple-600 font-medium">Mitigation:</span>
                      <span className="text-purple-800 ml-2">{data.trendPrediction.mitigationEffectiveness}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-lg border border-indigo-200">
              <p className="text-indigo-800 text-sm text-center">
                <strong>💡 Tip:</strong> This prediction data will be automatically populated into the Failure Mode generation form, 
                helping you create more accurate and data-driven risk assessments.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PredictRenderer;
