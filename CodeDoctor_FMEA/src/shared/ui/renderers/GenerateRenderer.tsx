import React from 'react';

interface GenerateRendererProps {
  data: any;
  onAddToDatabase?: (data: any) => void;
}

const GenerateRenderer: React.FC<GenerateRendererProps> = ({ data, onAddToDatabase }) => {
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
          {data.rankNumber && (
            <div className="mt-3 text-center">
              <span className="inline-block bg-purple-100 text-purple-800 text-sm px-3 py-1 rounded-full">
                Priority: {data.rankNumber}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Notes */}
      {data.notes && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-gray-900 mb-2">📝 Notes</h4>
          <div className="text-gray-700">{data.notes}</div>
        </div>
      )}

      {/* Mitigation Plan */}
      {data.mitigationPlan && Array.isArray(data.mitigationPlan) && data.mitigationPlan.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <h4 className="text-md font-semibold text-green-900 mb-2">✅ Mitigation Plan</h4>
          <div className="space-y-3">
            {data.mitigationPlan.map((plan: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-3 border border-green-200">
                <div className="flex items-start space-x-3">
                  <span className="text-green-600 text-lg font-bold">{index + 1}</span>
                  <div className="flex-1">
                    <div className="font-medium text-green-800">{plan.action}</div>
                    <div className="grid grid-cols-2 gap-4 mt-2 text-sm">
                      {plan.responsible && (
                        <div><span className="font-medium">Responsible:</span> {plan.responsible}</div>
                      )}
                      {plan.timeline && (
                        <div><span className="font-medium">Timeline:</span> {plan.timeline}</div>
                      )}
                      {plan.priority && (
                        <div><span className="font-medium">Priority:</span> {plan.priority}</div>
                      )}
                      {plan.estimatedCost && (
                        <div><span className="font-medium">Estimated Cost:</span> {plan.estimatedCost}</div>
                      )}
                    </div>
                    {plan.details && (
                      <div className="mt-2 text-sm text-gray-600">
                        <span className="font-medium">Details:</span> {plan.details}
                      </div>
                    )}
                    {plan.successMetrics && (
                      <div className="mt-2 text-sm text-gray-700">
                        <span className="font-medium">Success Metrics:</span> {plan.successMetrics}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🎯 Add to Database Button */}
      {onAddToDatabase && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <button
            onClick={() => onAddToDatabase(data)}
            className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            🗄️ Add to Database
          </button>
          <div className="mt-2 text-xs text-blue-700">
            이 FMEA 데이터를 데이터베이스에 저장합니다.
          </div>
        </div>
      )}
    </div>
  );
};

export default GenerateRenderer;
