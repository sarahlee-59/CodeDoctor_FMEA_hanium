import React, { useState, useRef } from 'react';
import type { NodeFile, FailureModeRecommendation } from '../../../../entities/aiRecommendation';
import { aiRecommendationAPI } from '../../../../entities/aiRecommendation';
import { useAISettings } from '../../AISetting/hooks/useAISettings';

interface IndividualFileAIRecommendationProps {
  nodeId: string;
  onRecommendationGenerated: (recommendation: FailureModeRecommendation) => void;
}

const IndividualFileAIRecommendation: React.FC<IndividualFileAIRecommendationProps> = ({
  nodeId,
  onRecommendationGenerated
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<NodeFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [recommendations, setRecommendations] = useState<FailureModeRecommendation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 🎯 AI 설정 훅 추가
  const { settings: aiSettings } = useAISettings();

  // 파일 업로드 핸들러
  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    setError(null);

    try {
      const uploadPromises = Array.from(files).map(file => 
        aiRecommendationAPI.uploadNodeFile(nodeId, file)
      );
      
      const uploadedFiles = await Promise.all(uploadPromises);
      setUploadedFiles(prev => [...prev, ...uploadedFiles]);
    } catch (err) {
      console.error('파일 업로드 중 오류:', err);
      setError('파일 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  // 파일 삭제 핸들러
  const handleFileRemove = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(file => file.id !== fileId));
  };

  // AI 분석 시작
  const handleStartAnalysis = async () => {
    if (uploadedFiles.length === 0) {
      setError('분석할 파일을 업로드해주세요.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const request = {
        selectedNodes: {
          nodeIds: [nodeId],
          mode: 'perNode' as const,
          files: uploadedFiles
        },
        modelName: aiSettings.model,
        temperature: aiSettings.temperature,
        maxTokens: aiSettings.maxTokens
      };

      const response = await aiRecommendationAPI.processFailureModeRecommendationRequest(request);
      setRecommendations(response.recommendations);
    } catch (err) {
      console.error('AI 분석 중 오류:', err);
      setError('AI 분석 중 오류가 발생했습니다.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 드래그 앤 드롭 핸들러
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files);
    }
  };

  // 파일 크기 포맷팅
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* 파일 업로드 영역 */}
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="space-y-3">
          <div className="text-gray-500">
            <span className="text-3xl">📄</span>
            <p className="mt-2 text-lg font-medium">파일을 드래그하거나 클릭하여 업로드</p>
            <p className="text-sm">PDF, DOC, DOCX, TXT, XLSX, XLS 파일 지원</p>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.txt,.xlsx,.xls"
            onChange={(e) => {
              if (e.target.files) {
                handleFileUpload(e.target.files);
              }
            }}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isUploading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                업로드 중...
              </div>
            ) : (
              '파일 선택'
            )}
          </button>
        </div>
      </div>

      {/* 업로드된 파일 목록 */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">업로드된 파일:</h4>
          <div className="space-y-2">
            {uploadedFiles.map(file => (
              <div key={file.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-lg">📄</span>
                  <div>
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize((file as any).size || 0)} • {new Date(file.uploadedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleFileRemove(file.id)}
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 오류 메시지 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <span className="text-red-500">❌</span>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* 분석 시작 버튼 */}
      {uploadedFiles.length > 0 && (
        <div className="flex justify-center">
          <button
            onClick={handleStartAnalysis}
            disabled={isAnalyzing}
            className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isAnalyzing ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                AI 분석 중...
              </div>
            ) : (
              '🔍 AI 분석 시작'
            )}
          </button>
        </div>
      )}

      {/* 추천 결과 */}
      {recommendations.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-semibold text-gray-900">🎯 AI 추천 결과</h4>
          <div className="space-y-3">
            {recommendations.map(recommendation => (
              <div key={recommendation.id} className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h5 className="font-medium text-gray-900 mb-2">
                      {recommendation.title}
                    </h5>
                    <p className="text-gray-600 text-sm mb-3">
                      {recommendation.description}
                    </p>
                    
                    <div className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        recommendation.score >= 80 ? 'bg-green-100 text-green-700' :
                        recommendation.score >= 60 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {recommendation.score}점
                      </span>
                      
                      {recommendation.tags && recommendation.tags.map((tag, index) => (
                        <span key={index} className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => onRecommendationGenerated(recommendation)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors"
                  >
                    채택
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default IndividualFileAIRecommendation;
