import React, { useState, useRef } from 'react';
import MotionModal from '../../../shared/ui/MotionModal';
import Button from '../../../shared/ui/Button';
import useRiskGroupImport from '../model/useRiskGroupImport';
import PropertySettingModal from './PropertySettingModal';
import type { RiskGroup } from '../../../entities/riskGroup';

interface RiskGroupImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete?: () => void;
}

const RiskGroupImportModal: React.FC<RiskGroupImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [importedRiskData, setImportedRiskData] = useState<Partial<RiskGroup> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { isImporting, importFile, clearImportState } = useRiskGroupImport();

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;

    try {
      // 파일명에서 Risk 이름 추출
      const fileName = selectedFile.name.split('.').slice(0, -1).join('.');
      
      // 임시 Risk Group 데이터 생성 (설정 모달용)
      const tempRiskData: Partial<RiskGroup> = {
        name: fileName,
        description: `Imported from ${selectedFile.name}`,
        riskCount: 0,
        status: 'active',
        patientsPerYear: 1000,
        period: 12,
        currency: 'USD',
        nextDueDate: new Date().toISOString().split('T')[0],
        finalGoal: 'Successful Treatment',
        note: `Imported from ${selectedFile.name}`,
        version: 1,
        createdBy: 'System',
        lastModifiedBy: 'System'
      };
      
      // 설정 모달 표시
      setImportedRiskData(tempRiskData);
      setShowPropertyModal(true);
      
    } catch (error) {
      console.error('Import failed:', error);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setShowPropertyModal(false);
    setImportedRiskData(null);
    clearImportState();
    onClose();
  };

  const handleFileInputClick = () => {
    fileInputRef.current?.click();
  };

  const handlePropertySave = async (formData: any) => {
    if (!selectedFile) return;

    try {
      const result = await importFile(selectedFile, formData);
      if (result.success) {
        onImportComplete?.();
        handleClose();
      }
    } catch (error) {
      console.error('Import failed:', error);
    }
  };

  return (
    <MotionModal open={isOpen} onClose={handleClose} maxWidth="2xl" mobileSheet>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
          <h2 className="text-xl font-semibold text-white">Risk Group 가져오기</h2>
          <button
            className="text-gray-400 hover:text-white transition-colors"
            onClick={handleClose}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* 파일 업로드 영역 */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive 
              ? 'border-blue-500 bg-blue-50' 
              : selectedFile 
                ? 'border-green-500 bg-green-50' 
                : 'border-gray-300 bg-gray-50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {selectedFile ? (
            <div>
              <div className="text-green-600 mb-2">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-sm text-gray-600 mb-2">선택된 파일:</p>
              <p className="font-medium text-gray-900">{selectedFile.name}</p>
              <p className="text-xs text-gray-500 mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
          ) : (
            <div>
              <div className="text-gray-400 mb-4">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                파일을 드래그하여 여기에 놓거나
              </p>
              <button
                type="button"
                onClick={handleFileInputClick}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                파일 선택
              </button>
            </div>
          )}
        </div>

        {/* 숨겨진 파일 input */}
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          accept=".csv,.xlsx,.xls"
          className="hidden"
        />

        {/* 파일 형식 안내 */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <h3 className="text-sm font-medium text-blue-900 mb-2">지원되는 파일 형식:</h3>
          <ul className="text-xs text-blue-700 space-y-1">
            <li>• CSV 파일 (.csv) - 쉼표로 구분된 값</li>
            <li>• Excel 파일 (.xlsx, .xls) - Excel 스프레드시트</li>
          </ul>
          <div className="mt-2 text-xs text-blue-600">
            <p>필수 컬럼: <strong>name</strong> (또는 <strong>그룹명</strong>)</p>
            <p>선택 컬럼: <strong>description</strong> (또는 <strong>설명</strong>)</p>
          </div>
        </div>

        {/* 액션 버튼들 */}
        <div className="flex justify-end space-x-3 mt-6">
          <Button
            onClick={handleClose}
            disabled={isImporting}
            variant="secondary"
          >
            취소
          </Button>
          <Button
            onClick={handleImport}
            disabled={!selectedFile || isImporting}
            isLoading={isImporting}
          >
            {isImporting ? '가져오는 중...' : '가져오기'}
          </Button>
        </div>
      </div>

      {/* Property Setting Modal */}
      <PropertySettingModal
        isOpen={showPropertyModal}
        onClose={() => setShowPropertyModal(false)}
        onSave={handlePropertySave}
        initialData={importedRiskData || undefined}
        isImported={true}
        isNew={false}
      />
    </MotionModal>
  );
};

export default RiskGroupImportModal; 