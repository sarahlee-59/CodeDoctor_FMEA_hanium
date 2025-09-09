import React, { useState } from 'react';
import { FiTrash2, FiRefreshCw, FiDatabase, FiInfo, FiCode, FiDownload, FiUpload } from 'react-icons/fi';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

interface DebugDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const DebugDropdown: React.FC<DebugDropdownProps> = ({ 
  isOpen, 
  onClose, 
  isClosing = false 
}) => {
  const [showDevtools, setShowDevtools] = useState(false);
  
  const handleClearLocalStorage = () => {
    if (window.confirm('정말로 모든 로컬 스토리지 데이터를 초기화하시겠습니까?\n이 작업은 되돌릴 수 없습니다.')) {
      try {
        // 모든 로컬 스토리지 키 삭제
        localStorage.clear();
        
        // 페이지 새로고침
        window.location.reload();
      } catch (error) {
        console.error('로컬 스토리지 초기화 중 오류 발생:', error);
        alert('로컬 스토리지 초기화 중 오류가 발생했습니다.');
      }
    }
  };

  const handleClearRiskData = () => {
    if (window.confirm('Risk 관련 데이터만 초기화하시겠습니까?')) {
      try {
        // Risk 관련 키들만 삭제
        const riskKeys = [
          'risks',
          'riskGroups', 
          'risks_new',
          'riskGroups_new',
          'flatItems',
          'riskGroupIndex',
          'riskIndex'
        ];
        
        riskKeys.forEach(key => {
          localStorage.removeItem(key);
        });
        
        alert('Risk 데이터가 초기화되었습니다. 페이지를 새로고침합니다.');
        window.location.reload();
      } catch (error) {
        console.error('Risk 데이터 초기화 중 오류 발생:', error);
        alert('Risk 데이터 초기화 중 오류가 발생했습니다.');
      }
    }
  };

  const handleShowStorageInfo = () => {
    try {
      const storageInfo = {
        totalKeys: localStorage.length,
        totalSize: new Blob(Object.values(localStorage)).size,
        keys: Object.keys(localStorage)
      };
      
      console.log('🔍 로컬 스토리지 정보:', storageInfo);
      alert(`로컬 스토리지 정보가 콘솔에 출력되었습니다.\n총 키 수: ${storageInfo.totalKeys}\n총 크기: ${(storageInfo.totalSize / 1024).toFixed(2)}KB`);
    } catch (error) {
      console.error('스토리지 정보 조회 중 오류 발생:', error);
      alert('스토리지 정보 조회 중 오류가 발생했습니다.');
    }
  };

  // Process Steps에서 가져온 내보내기/가져오기 기능들
  const handleExportCSV = () => {
    try {
      // 현재 활성 Risk Group ID 가져오기
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('Risk Group 페이지에서만 사용할 수 있습니다.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      
      // FlatItems 데이터 가져오기
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }
      
      // CSV 변환 로직
      const csvContent = convertToCSV(riskGroupItems);
      
      // 파일 다운로드
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `risk_group_${riskGroupId}_export.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('CSV 파일이 성공적으로 내보내졌습니다.');
    } catch (error) {
      console.error('CSV 내보내기 중 오류 발생:', error);
      alert('CSV 내보내기 중 오류가 발생했습니다.');
    }
  };

  const handleExportMySQL = () => {
    try {
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('Risk Group 페이지에서만 사용할 수 있습니다.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }
      
      // MySQL INSERT 문 생성
      const mysqlContent = convertToMySQL(riskGroupItems);
      
      // 파일 다운로드
      const blob = new Blob([mysqlContent], { type: 'text/plain;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `risk_group_${riskGroupId}_export.sql`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('MySQL 파일이 성공적으로 내보내졌습니다.');
    } catch (error) {
      console.error('MySQL 내보내기 중 오류 발생:', error);
      alert('MySQL 내보내기 중 오류가 발생했습니다.');
    }
  };

  const handleExportJSON = () => {
    try {
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('Risk Group 페이지에서만 사용할 수 있습니다.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }
      
      // JSON 파일 다운로드
      const jsonContent = JSON.stringify(riskGroupItems, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `risk_group_${riskGroupId}_export.json`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('JSON 파일이 성공적으로 내보내졌습니다.');
    } catch (error) {
      console.error('JSON 내보내기 중 오류 발생:', error);
      alert('JSON 내보내기 중 오류가 발생했습니다.');
    }
  };

  const handleImportJSON = async () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = async (e: any) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e: any) => {
          try {
            const importedData = JSON.parse(e.target.result);
            
            if (!Array.isArray(importedData)) {
              alert('올바른 JSON 형식이 아닙니다.');
              return;
            }
            
            // 기존 flatItems와 병합
            const existingFlatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
            const updatedFlatItems = [...existingFlatItems, ...importedData];
            
            localStorage.setItem('flatItems', JSON.stringify(updatedFlatItems));
            
            alert('JSON 파일이 성공적으로 가져와졌습니다. 페이지를 새로고침합니다.');
            window.location.reload();
          } catch (error) {
            console.error('JSON 파싱 중 오류 발생:', error);
            alert('JSON 파일 파싱 중 오류가 발생했습니다.');
          }
        };
        
        reader.readAsText(file);
      };
      
      input.click();
    } catch (error) {
      console.error('JSON 가져오기 중 오류 발생:', error);
      alert('JSON 가져오기 중 오류가 발생했습니다.');
    }
  };

  // CSV 변환 헬퍼 함수
  const convertToCSV = (data: any[]): string => {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];
    
    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header];
        return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
      });
      csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
  };

  // MySQL 변환 헬퍼 함수
  const convertToMySQL = (data: any[]): string => {
    if (data.length === 0) return '';
    
    const tableName = 'flat_items';
    const headers = Object.keys(data[0]);
    
    let mysqlContent = `-- Risk Group 데이터 내보내기\n`;
    mysqlContent += `-- 생성일시: ${new Date().toLocaleString()}\n\n`;
    mysqlContent += `INSERT INTO \`${tableName}\` (\`${headers.join('`, `')}\`) VALUES\n`;
    
    const values = data.map(row => {
      const rowValues = headers.map(header => {
        const value = row[header];
        if (value === null || value === undefined) return 'NULL';
        if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
        if (typeof value === 'boolean') return value ? '1' : '0';
        return value;
      });
      return `(${rowValues.join(', ')})`;
    });
    
    mysqlContent += values.join(',\n') + ';';
    
    return mysqlContent;
  };

  if (!isOpen && !isClosing) return null;

  return (
    <>
      <div 
        className={`absolute right-0 mt-3 w-64 bg-white rounded-lg shadow-lg z-50 border border-gray-200 transform origin-top-right ${
          isClosing ? 'animate-fadeOutScale' : ''
        }`}
        style={{
          animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
        }}
      >
        {/* 헤더 */}
        <div className="flex items-center p-4 border-b border-gray-200">
          <FiDatabase className="w-4 h-4 mr-2 text-gray-600" />
          <h3 className="text-sm font-medium text-gray-900">디버깅 도구</h3>
        </div>

        {/* 메뉴 아이템들 */}
        <div className="py-2">
          {/* 스토리지 정보 보기 */}
          <button
            onClick={handleShowStorageInfo}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiInfo className="w-4 h-4 mr-3 text-blue-500 flex-shrink-0" />
            <span>스토리지 정보 보기</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-gray-100 my-2"></div>
          
          {/* 데이터 내보내기 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            데이터 내보내기
          </div>
          
          <button
            onClick={handleExportCSV}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiDownload className="w-4 h-4 mr-3 text-green-500 flex-shrink-0" />
            <span>CSV 내보내기</span>
          </button>
          
          <button
            onClick={handleExportMySQL}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiDownload className="w-4 h-4 mr-3 text-blue-500 flex-shrink-0" />
            <span>MySQL 내보내기</span>
          </button>
          
          <button
            onClick={handleExportJSON}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiDownload className="w-4 h-4 mr-3 text-purple-500 flex-shrink-0" />
            <span>JSON 내보내기</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-gray-100 my-2"></div>
          
          {/* 데이터 가져오기 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            데이터 가져오기
          </div>
          
          <button
            onClick={handleImportJSON}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiUpload className="w-4 h-4 mr-3 text-orange-500 flex-shrink-0" />
            <span>JSON 가져오기</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-gray-100 my-2"></div>
          
          {/* 관리 도구 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            관리 도구
          </div>
          
          {/* Risk 데이터만 초기화 */}
          <button
            onClick={handleClearRiskData}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiRefreshCw className="w-4 h-4 mr-3 text-yellow-500 flex-shrink-0" />
            <span>Risk 데이터 초기화</span>
          </button>
          
          {/* React Query Devtools */}
          <button
            onClick={() => setShowDevtools(!showDevtools)}
            className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
          >
            <FiCode className="w-4 h-4 mr-3 text-green-500 flex-shrink-0" />
            <span>React Query Devtools {showDevtools ? '(닫기)' : '(열기)'}</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-gray-100 my-2"></div>
          
          {/* 전체 초기화 */}
          <button
            onClick={handleClearLocalStorage}
            className="w-full px-4 py-3 text-left hover:bg-red-50 cursor-pointer transition-colors flex items-center text-sm text-red-600"
          >
            <FiTrash2 className="w-4 h-4 mr-3 flex-shrink-0" />
            <span>전체 로컬 스토리지 초기화</span>
          </button>
        </div>
      </div>
    
      {/* React Query Devtools 패널 */}
      {showDevtools && (
        <div
          style={{
            position: 'fixed',
            left: '20px',
            bottom: '20px',
            zIndex: 99998,
          }}
        >
          <ReactQueryDevtools 
            initialIsOpen={true}
            position="bottom"
          />
        </div>
      )}
    </>
  );
};

export default DebugDropdown;
