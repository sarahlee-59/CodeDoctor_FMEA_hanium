import React from 'react';

interface GenerateRendererProps {
  data: any;
  onAddToDatabase?: (data: any) => void;
}

const GenerateRenderer: React.FC<GenerateRendererProps> = ({ data, onAddToDatabase }) => {
  // 🎯 데이터베이스 저장 핸들러
  const handleAddToDatabase = () => {
    if (onAddToDatabase) {
      onAddToDatabase(data);
    }
  };

  return (
    <div className="space-y-4">
      {/* Process Information */}
      {(data.stepNumber || data.majorProcesses || data.step || data.substep) && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            📋 Process Information
          </h3>
          <div className="space-y-2 text-sm">
            {data.stepNumber && (
              <div><span className="font-medium">Step Number:</span> {data.stepNumber}</div>
            )}
            {data.majorProcesses && (
              <div><span className="font-medium">Major Process:</span> {data.majorProcesses}</div>
            )}
            {data.step && (
              <div><span className="font-medium">Step:</span> {data.step}</div>
            )}
            {data.substep && (
              <div><span className="font-medium">Substep:</span> {data.substep}</div>
            )}
          </div>
        </div>
      )}

      {/* Failure Mode */}
      {data.potentialFailureModes && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-red-900 mb-2">⚠️ Potential Failure Mode</h4>
          <div className="text-red-800">{data.potentialFailureModes}</div>
        </div>
      )}

      {/* Potential Causes */}
      {data.potentialCausesOfFailure && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-yellow-900 mb-2">🔍 Failure Causes</h4>
          <div className="text-yellow-800">{data.potentialCausesOfFailure}</div>
        </div>
      )}

      {/* Effects */}
      {data.potentialEffectsOfFailure && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-orange-900 mb-2">💥 Failure Effects</h4>
          <div className="text-orange-800">{data.potentialEffectsOfFailure}</div>
        </div>
      )}

      {/* Risk Assessment */}
      {(data.avgO || data.avgS || data.avgD || data.avgRPN) && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-purple-900 mb-2">📈 Risk Assessment</h4>
          <div className="grid grid-cols-2 gap-4">
            {data.avgO && (
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{data.avgO}</div>
                <div className="text-sm text-gray-600">Occurrence (O)</div>
              </div>
            )}
            {data.avgS && (
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{data.avgS}</div>
                <div className="text-sm text-gray-600">Severity (S)</div>
              </div>
            )}
            {data.avgD && (
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{data.avgD}</div>
                <div className="text-sm text-gray-600">Detection (D)</div>
              </div>
            )}
            {data.avgRPN && (
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{data.avgRPN}</div>
                <div className="text-sm text-gray-600">RPN</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rank */}
      {data.rankNumber && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-gray-900 mb-2">🏆 Rank</h4>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-600">{data.rankNumber}</div>
            <div className="text-sm text-gray-600">Priority Rank</div>
          </div>
        </div>
      )}

      {/* Notes */}
      {data.notes && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-gray-900 mb-2">📝 Notes</h4>
          <div className="text-gray-800">{data.notes}</div>
        </div>
      )}

      {/* Mitigation Plan */}
      {data.mitigationPlan && data.mitigationPlan.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-green-900 mb-2">🛡️ Mitigation Plan</h4>
          <div className="space-y-3">
            {data.mitigationPlan.map((plan: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-3 border border-green-200">
                <div className="flex items-start justify-between mb-2">
                  <h5 className="font-semibold text-green-800">{plan.action}</h5>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    plan.priority === 'High' ? 'bg-red-100 text-red-800' :
                    plan.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {plan.priority}
                  </span>
                </div>
                <div className="space-y-1 text-sm">
                  {plan.responsible && (
                    <div>
                      <span className="font-medium text-green-700">Responsible:</span>
                      <span className="text-green-800 ml-2">{plan.responsible}</span>
                    </div>
                  )}
                  {plan.timeline && (
                    <div>
                      <span className="font-medium text-green-700">Timeline:</span>
                      <span className="text-green-800 ml-2">{plan.timeline}</span>
                    </div>
                  )}
                  {plan.details && (
                    <div>
                      <span className="font-medium text-green-700">Details:</span>
                      <p className="text-green-800 mt-1">{plan.details}</p>
                    </div>
                  )}
                  {plan.estimatedCost && (
                    <div>
                      <span className="font-medium text-green-700">Estimated Cost:</span>
                      <span className="text-green-800 ml-2">{plan.estimatedCost}</span>
                    </div>
                  )}
                  {plan.successMetrics && (
                    <div>
                      <span className="font-medium text-green-700">Success Metrics:</span>
                      <p className="text-green-800 mt-1">{plan.successMetrics}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add to Database Button */}
      {onAddToDatabase && (
        <div className="flex justify-center pt-4">
          <button
            onClick={handleAddToDatabase}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            💾 Add to Database
          </button>
        </div>
      )}
    </div>
  );
};

export default GenerateRenderer;
