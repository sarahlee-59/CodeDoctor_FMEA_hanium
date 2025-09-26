import React, { useState, useRef } from 'react';
import MotionModal from '../../../../shared/ui/MotionModal';
import type { NodeFile } from '../../../../entities/aiRecommendation';
import { aiRecommendationAPI } from '../../../../entities/aiRecommendation';

interface AIFileSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodeId: string;
  onFilesSelected: (files: NodeFile[]) => void;
  maxFiles?: number;
  acceptedTypes?: string[];
}

const AIFileSelectionModal: React.FC<AIFileSelectionModalProps> = ({
  isOpen,
  onClose,
  nodeId,
  onFilesSelected,
  maxFiles = 5,
  acceptedTypes = ['.pdf', '.doc', '.docx', '.txt', '.xlsx', '.xls']
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<NodeFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 파일 선택 핸들러
  const handleFileSelect = (files: FileList) => {
    const fileArray = Array.from(files);
    
    // 최대 파일 수 확인
    if (selectedFiles.length + fileArray.length > maxFiles) {
      setError(`최대 ${maxFiles}개의 파일만 선택할 수 있습니다.`);
      return;
    }

    // 파일 타입 확인
    const invalidFiles = fileArray.filter(file => {
      const extension = '.' + file.name.split('.').pop()?.toLowerCase();
      return !acceptedTypes.includes(extension);
    });

    if (invalidFiles.length > 0) {
      setError(`지원하지 않는 파일 형식입니다: ${invalidFiles.map(f => f.name).join(', ')}`);
      return;
    }

    setSelectedFiles(prev => [...prev, ...fileArray]);
    setError(null);
  };

  // 파일 삭제 핸들러
  const handleFileRemove = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 파일 업로드
  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError('업로드할 파일을 선택해주세요.');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const uploadPromises = selectedFiles.map(file => 
        aiRecommendationAPI.uploadNodeFile(nodeId, file)
      );
      
      const uploadedFiles = await Promise.all(uploadPromises);
      setUploadedFiles(prev => [...prev, ...uploadedFiles]);
      
      // 성공 시 콜백 호출
      onFilesSelected(uploadedFiles);
      
      // 상태 초기화
      setSelectedFiles([]);
      onClose();
    } catch (err) {
      console.error('파일 업로드 중 오류:', err);
      setError('파일 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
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
      handleFileSelect(files);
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

  // 모달 닫기 시 상태 초기화
  const handleClose = () => {
    setSelectedFiles([]);
    setUploadedFiles([]);
    setError(null);
    onClose();
  };

  return (
    <MotionModal open={isOpen} onClose={handleClose} maxWidth="2xl" mobileSheet>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
          <h2 className="text-xl font-semibold text-white">파일 선택 및 업로드</h2>
          <button
            className="text-gray-400 hover:text-white transition-colors"
            onClick={handleClose}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="space-y-6">
        {/* 파일 업로드 영역 */}
        <div
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="space-y-4">
            <div className="text-gray-500">
              <span className="text-4xl">📄</span>
              <p className="mt-3 text-lg font-medium">파일을 드래그하거나 클릭하여 선택</p>
              <p className="text-sm text-gray-400">
                지원 형식: {acceptedTypes.join(', ')} (최대 {maxFiles}개)
              </p>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={acceptedTypes.join(',')}
              onChange={(e) => {
                if (e.target.files) {
                  handleFileSelect(e.target.files);
                }
              }}
              className="hidden"
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              파일 선택
            </button>
          </div>
        </div>

        {/* 선택된 파일 목록 */}
        {selectedFiles.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">선택된 파일:</h4>
            <div className="space-y-2">
              {selectedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">📄</span>
                    <div>
                      <p className="font-medium text-gray-900">{file.name}</p>
                      <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleFileRemove(index)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 업로드된 파일 목록 */}
        {uploadedFiles.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">업로드된 파일:</h4>
            <div className="space-y-2">
              {uploadedFiles.map(file => (
                <div key={file.id} className="flex items-center justify-between bg-green-50 p-3 rounded-lg border border-green-200">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">✅</span>
                    <div>
                      <p className="font-medium text-gray-900">{file.name}</p>
                      <p className="text-sm text-gray-500">
                        {formatFileSize((file as any).size || 0)} • {new Date(file.uploadedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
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

        {/* 액션 버튼 */}
        <div className="flex justify-end gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleUpload}
            disabled={isUploading || selectedFiles.length === 0}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isUploading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                업로드 중...
              </div>
            ) : (
              `업로드 (${selectedFiles.length}개)`
            )}
          </button>
        </div>
        </div>
      </div>
    </MotionModal>
  );
};

export default AIFileSelectionModal;
