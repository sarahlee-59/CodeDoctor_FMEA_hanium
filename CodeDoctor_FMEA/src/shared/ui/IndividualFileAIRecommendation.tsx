import React, { useState } from 'react';
import type { FailureModeRecommendation } from '../../entities/risk/model';
import { getFailureModeRecommendations } from '../../entities/risk/api';
import type { NodeFile } from '../../entities/risk/model';

interface IndividualFileAIRecommendationProps {
  file: NodeFile;
  nodeName: string;
  onAdoptRecommendation: (recommendation: FailureModeRecommendation) => void;
}

const IndividualFileAIRecommendation: React.FC<IndividualFileAIRecommendationProps> = ({
  file,
  nodeName,
  onAdoptRecommendation,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [recommendations, setRecommendations] = useState<FailureModeRecommendation[]>([]);
  const [error, setError] = useState<string | null>(null);

  // 개별 파일 AI 분석 시작
  const handleStartAnalysis = async () => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const request = {
        selectedNodes: {
          nodeIds: [file.nodeId],
          mode: 'perNode',
          files: [file],
        },
        modelName: 'gemini-pro',
        temperature: 0.7,
        maxTokens: 1500,
        deidentify: true,
      };

      const response = await getFailureModeRecommendations(request);
      setRecommendations(response.recommendations);
      setIsOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 추천사항 채택
  const handleAdopt = (recommendation: FailureModeRecommendation) => {
    onAdoptRecommendation(recommendation);
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  // 추천사항 수정 후 채택
  const handleModify = (recommendation: FailureModeRecommendation) => {
    onAdoptRecommendation(recommendation);
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  // 추천사항 거부
  const handleReject = (recommendation: FailureModeRecommendation, reason: string) => {
    console.log('Rejected recommendation:', recommendation.title, 'Reason:', reason);
    setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
  };

  return (
    <>
      {/* AI 추천 버튼 */}
      <button
        onClick={handleStartAnalysis}
        disabled={isAnalyzing}
        className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50"
        title={`AI recommendation for ${file.name}`}
      >
        {isAnalyzing ? (
          <>
            <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-1"></div>
            Analyzing...
          </>
        ) : (
          <>
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            AI 추천
          </>
        )}
      </button>

      {/* AI 추천 결과 모달 */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              {/* 헤더 */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    AI Failure Mode Recommendations
                  </h3>
                  <p className="text-sm text-gray-600">
                    {nodeName} - {file.name}
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 오류 메시지 */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              {/* 추천 결과 */}
              {recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map(recommendation => (
                    <div key={recommendation.id} className="border border-gray-200 rounded-lg p-4">
                      {/* 추천사항 헤더 */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 mb-1">
                            {recommendation.title}
                          </h4>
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

                      {/* 근거 */}
                      <div className="mb-3">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Rationale:</span> {recommendation.rationale}
                        </p>
                      </div>

                      {/* 액션 버튼들 */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAdopt(recommendation)}
                          className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                        >
                          Adopt
                        </button>
                        
                        <button
                          onClick={() => handleModify(recommendation)}
                          className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                        >
                          Modify & Adopt
                        </button>
                        
                        <button
                          onClick={() => handleReject(recommendation, 'User rejected')}
                          className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No recommendations available for this file.
                </div>
              )}

              {/* 닫기 버튼 */}
              <div className="mt-6 text-center">
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default IndividualFileAIRecommendation;


