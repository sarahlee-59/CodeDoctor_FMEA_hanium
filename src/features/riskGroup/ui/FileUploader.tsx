import React, { useState, useRef, ChangeEvent } from 'react';
import type { FlatItem } from '../../../entities/risk/model';
import { parseFile } from '../../../shared/utils/parseCSV';
import { saveFlatItemsToStorage, getFlatItemsFromStorage } from '../../../entities/risk/api';

interface FileUploaderProps {
  onDataParsed: (data: { flatItems: FlatItem[]; fileName?: string }) => void;
  onError: (error: Error) => void;
  onFileSelect?: (event: ChangeEvent<HTMLInputElement>) => void;
  riskGroupId?: number;
}

const FileUploader: React.FC<FileUploaderProps> = ({ 
  onDataParsed, 
  onError, 
  onFileSelect,
  riskGroupId 
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      if (onFileSelect) {
        onFileSelect(e);
      }
      await processFile(files[0]);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await processFile(files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const processFile = async (file: File) => {
    if (!riskGroupId) {
      onError(new Error('Risk Group ID가 필요합니다.'));
      return;
    }

    setIsLoading(true);
    setFileName(file.name);
    
    try {
      // 🎯 간소화된 플로우: CSV → FMEAItem → FlatItem
      const flatItems = await parseFile(file, riskGroupId);
      
      // LocalStorage에 저장
      const allFlatItems = getFlatItemsFromStorage();
      const otherRiskItems = allFlatItems.filter(item => item.riskGroupId !== riskGroupId);
      const updatedAllItems = [...otherRiskItems, ...flatItems];
      saveFlatItemsToStorage(updatedAllItems);
      
      const nameWithoutExtension = file.name.split('.').slice(0, -1).join('.');
      onDataParsed({
        flatItems,
        fileName: nameWithoutExtension || file.name
      });
    } catch (error) {
      onError(error instanceof Error ? error : new Error('파일 처리 중 오류가 발생했습니다.'));
      setFileName(null);
    } finally {
      setIsLoading(false);
    }
  };

  const preventDefaultHandler = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div 
      onDrop={handleDrop}
      onDragOver={preventDefaultHandler}
      onDragEnter={preventDefaultHandler}
    >
      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".csv,.xlsx,.xls"
        className="hidden"
      />
      
      <button
        onClick={handleButtonClick}
        className="px-4 py-2 text-gray-300 hover:bg-primary-600 transition-colors flex items-center space-x-2"
        title={fileName ? '파일 변경' : '파일 업로드'}
      >
        {isLoading ? (
          <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        ) : fileName ? (
          <>
            <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
            </svg>
            <span className="text-sm">{fileName}</span>
          </>
        ) : (
          <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
          </svg>
        )}
      </button>
    </div>
  );
};

export default FileUploader; 