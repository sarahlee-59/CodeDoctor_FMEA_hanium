import React, { useState } from 'react';
import type { FailureModeRecommendation } from '../../entities/risk/model';

interface FailureModeRecommendationResultsProps {
  recommendations: FailureModeRecommendation[];
  onAdopt: (recommendation: FailureModeRecommendation) => void;
  onModify: (recommendation: FailureModeRecommendation) => void;
  onReject: (recommendation: FailureModeRecommendation, reason: string) => void;
}

const FailureModeRecommendationResults: React.FC<FailureModeRecommendationResultsProps> = ({
  recommendations,
  onAdopt,
  onModify,
  onReject,
}) => {
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);

  // 그룹별로 추천사항 정리
  const groupedRecommendations = recommendations.reduce((acc, rec) => {
    if (!acc[rec.group]) {
      acc[rec.group] = [];
    }
    acc[rec.group].push(rec);
    return acc;
  }, {} as Record<string, FailureModeRecommendation[]>);

  // 그룹별 정렬 (perNode는 노드별, cross는 마지막)
  const sortedGroups = Object.keys(groupedRecommendations).sort((a, b) => {
    if (a === 'cross') return 1;
    if (b === 'cross') return -1;
    return a.localeCompare(b);
  });

  const handleReject = (recommendation: FailureModeRecommendation) => {
    const reason = rejectReasons[recommendation.id] || '';
    if (reason.trim()) {
      onReject(recommendation, reason);
      setRejectReasons(prev => ({ ...prev, [recommendation.id]: '' }));
      setShowRejectModal(null);
    }
  };

  const getGroupTitle = (group: string) => {
    if (group === 'cross') return 'Cross-Process Risks';
    return `Node ${group}`;
  };

  const getGroupColor = (group: string) => {
    if (group === 'cross') return 'bg-purple-100 text-purple-800';
    return 'bg-blue-100 text-blue-800';
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-800">
        Failure Mode Recommendations ({recommendations.length})
      </h3>

      {sortedGroups.map(group => (
        <div key={group} className="border border-gray-200 rounded-lg overflow-hidden">
          {/* 그룹 헤더 */}
          <div className={`px-4 py-3 ${getGroupColor(group)}`}>
            <h4 className="font-medium">{getGroupTitle(group)}</h4>
            <p className="text-sm opacity-75">
              {groupedRecommendations[group].length} recommendations
            </p>
          </div>

          {/* 그룹별 추천사항들 */}
          <div className="divide-y divide-gray-200">
            {groupedRecommendations[group]
              .sort((a, b) => b.score - a.score) // 점수순 정렬
              .map(recommendation => (
                <div key={recommendation.id} className="p-4 hover:bg-gray-50">
                  {/* 추천사항 헤더 */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900 mb-1">
                        {recommendation.title}
                      </h5>
                      <p className="text-sm text-gray-600 mb-2">
                        {recommendation.description}
                      </p>
                      
                      {/* 태그들 */}
                      <div className="flex flex-wrap gap-1 mb-2">
                        {recommendation.tags.map(tag => (
                          <span
                            key={tag}
                            className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    {/* 점수 */}
                    <div className="ml-4 text-right">
                      <div className="text-lg font-semibold text-blue-600">
                        {recommendation.score.toFixed(1)}
                      </div>
                      <div className="text-xs text-gray-500">Score</div>
                    </div>
                  </div>

                  {/* 근거 및 설명 */}
                  <div className="mb-3">
                    <p className="text-sm text-gray-700 mb-2">
                      <span className="font-medium">Rationale:</span> {recommendation.rationale}
                    </p>
                    
                    {recommendation.evidence.length > 0 && (
                      <div>
                        <span className="text-sm font-medium text-gray-700">Related Evidence:</span>
                        <ul className="text-sm text-gray-600 mt-1 space-y-1">
                          {recommendation.evidence.map((evidence, index) => (
                            <li key={index} className="flex items-start">
                              <span className="text-gray-400 mr-2">•</span>
                              {evidence}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* 관련 항목들 */}
                  {recommendation.relatedTo && recommendation.relatedTo.length > 0 && (
                    <div className="mb-3 p-2 bg-yellow-50 rounded-md">
                      <p className="text-xs text-yellow-800 mb-1">
                        Similar Recommendations:
                      </p>
                      <div className="text-xs text-yellow-700">
                        {recommendation.relatedTo.join(', ')}
                      </div>
                    </div>
                  )}

                  {/* 액션 버튼들 */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAdopt(recommendation)}
                      className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                    >
                      Adopt
                    </button>
                    
                    <button
                      onClick={() => onModify(recommendation)}
                      className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Modify & Adopt
                    </button>
                    
                    <button
                      onClick={() => setShowRejectModal(recommendation.id)}
                      className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
                    >
                      Reject
                    </button>
                  </div>

                  {/* 거부 사유 입력 모달 */}
                  {showRejectModal === recommendation.id && (
                    <div className="mt-3 p-3 bg-red-50 rounded-md border border-red-200">
                      <textarea
                        value={rejectReasons[recommendation.id] || ''}
                        onChange={(e) => setRejectReasons(prev => ({
                          ...prev,
                          [recommendation.id]: e.target.value
                        }))}
                        placeholder="Please enter rejection reason..."
                        className="w-full p-2 text-sm border border-red-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        rows={2}
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() => handleReject(recommendation)}
                          className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                        >
                                                     Confirm Rejection
                         </button>
                        <button
                          onClick={() => setShowRejectModal(null)}
                          className="px-2 py-1 bg-gray-500 text-white text-xs rounded hover:bg-gray-600"
                        >
                                                     Cancel
                         </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      ))}

      {recommendations.length === 0 && (
        <div className="text-center text-gray-500 py-8">
          No recommendations available. Please select nodes and start analysis.
        </div>
      )}
    </div>
  );
};

export default FailureModeRecommendationResults;
