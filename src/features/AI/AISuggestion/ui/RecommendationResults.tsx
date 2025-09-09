import React, { useState } from 'react';
import type { FailureModeRecommendation } from '../../../../entities/aiRecommendation';

interface FailureModeRecommendationResultsProps {
  recommendations: FailureModeRecommendation[];
  onAdoptRecommendation: (recommendation: FailureModeRecommendation) => void;
}

const FailureModeRecommendationResults: React.FC<FailureModeRecommendationResultsProps> = ({
  recommendations,
  onAdoptRecommendation
}) => {
  const [selectedRecommendation, setSelectedRecommendation] = useState<FailureModeRecommendation | null>(null);
  const [expandedRecommendation, setExpandedRecommendation] = useState<string | null>(null);

  const handleAdopt = (recommendation: FailureModeRecommendation) => {
    onAdoptRecommendation(recommendation);
  };

  const toggleExpanded = (recommendationId: string) => {
    setExpandedRecommendation(
      expandedRecommendation === recommendationId ? null : recommendationId
    );
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return '높음';
    if (score >= 60) return '보통';
    return '낮음';
  };

  return (
    <div className="space-y-4">
      {recommendations.map((recommendation) => (
        <div
          key={recommendation.id}
          className={`border rounded-lg p-4 transition-colors ${
            selectedRecommendation?.id === recommendation.id
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h4 className="font-semibold text-gray-900">
                  {recommendation.title}
                </h4>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreColor(recommendation.score)}`}>
                  {recommendation.score}점 ({getScoreLabel(recommendation.score)})
                </span>
                {recommendation.group && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
                    {recommendation.group}
                  </span>
                )}
              </div>
              
              <p className="text-gray-600 text-sm mb-3">
                {recommendation.description}
              </p>

              {/* 태그 */}
              {recommendation.tags && recommendation.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {recommendation.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* 확장 가능한 상세 정보 */}
              <div className="space-y-2">
                <button
                  onClick={() => toggleExpanded(recommendation.id)}
                  className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
                >
                  {expandedRecommendation === recommendation.id ? '▼' : '▶'} 상세 정보
                </button>

                {expandedRecommendation === recommendation.id && (
                  <div className="bg-gray-50 rounded-lg p-3 space-y-3">
                    {/* 근거 */}
                    {recommendation.rationale && (
                      <div>
                        <h5 className="font-medium text-gray-900 mb-1">근거</h5>
                        <p className="text-sm text-gray-600">{recommendation.rationale}</p>
                      </div>
                    )}

                    {/* 증거 */}
                    {recommendation.evidence && recommendation.evidence.length > 0 && (
                      <div>
                        <h5 className="font-medium text-gray-900 mb-1">증거</h5>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {recommendation.evidence.map((evidence, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-blue-500">•</span>
                              <span>{evidence}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 관련 항목 */}
                    {recommendation.relatedTo && recommendation.relatedTo.length > 0 && (
                      <div>
                        <h5 className="font-medium text-gray-900 mb-1">관련 항목</h5>
                        <div className="flex flex-wrap gap-1">
                          {recommendation.relatedTo.map((related, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs"
                            >
                              {related}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="ml-4 flex flex-col gap-2">
              <button
                onClick={() => setSelectedRecommendation(recommendation)}
                className={`w-4 h-4 rounded-full border-2 ${
                  selectedRecommendation?.id === recommendation.id
                    ? 'border-blue-500 bg-blue-500'
                    : 'border-gray-300'
                }`}
              >
                {selectedRecommendation?.id === recommendation.id && (
                  <div className="w-full h-full rounded-full bg-white scale-50"></div>
                )}
              </button>
            </div>
          </div>

          {/* 액션 버튼 */}
          <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-200">
            <button
              onClick={() => handleAdopt(recommendation)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
            >
              ✅ 채택
            </button>
            <button
              onClick={() => toggleExpanded(recommendation.id)}
              className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors"
            >
              {expandedRecommendation === recommendation.id ? '접기' : '자세히'}
            </button>
          </div>
        </div>
      ))}

      {/* 선택된 추천 요약 */}
      {selectedRecommendation && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 mb-2">
            선택된 추천: {selectedRecommendation.title}
          </h4>
          <p className="text-blue-700 text-sm mb-3">
            {selectedRecommendation.description}
          </p>
          <div className="flex justify-end">
            <button
              onClick={() => handleAdopt(selectedRecommendation)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              🎯 이 추천 채택하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FailureModeRecommendationResults;
