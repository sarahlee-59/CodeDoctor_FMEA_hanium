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
  // onClose, 
  isClosing = false 
}) => {
  const [showDevtools, setShowDevtools] = useState(false);
  
  const handleClearLocalStorage = () => {
    if (window.confirm('Are you sure you want to clear all local storage data?\nThis action cannot be undone.')) {
      try {
        // 모든 로컬 스토리지 키 삭제
        localStorage.clear();
        
        // 페이지 새로고침
        window.location.reload();
      } catch (error) {
        console.error('Error occurred while clearing local storage:', error);
        alert('An error occurred while clearing local storage.');
      }
    }
  };

  const handleClearRiskData = () => {
    if (window.confirm('Do you want to clear only Risk-related data?')) {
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
        
        alert('Risk data has been cleared. Refreshing the page.');
        window.location.reload();
      } catch (error) {
        console.error('Error occurred while clearing Risk data:', error);
        alert('An error occurred while clearing Risk data.');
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
      
      console.log('🔍 Local Storage Info:', storageInfo);
      alert(`Local storage info has been logged to console.\nTotal keys: ${storageInfo.totalKeys}\nTotal size: ${(storageInfo.totalSize / 1024).toFixed(2)}KB`);
    } catch (error) {
      console.error('Error occurred while retrieving storage info:', error);
      alert('An error occurred while retrieving storage info.');
    }
  };

  // Process Steps에서 가져온 내보내기/가져오기 기능들
  const handleExportCSV = () => {
    try {
      // 현재 활성 Risk Group ID 가져오기
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('This feature is only available on Risk Group pages.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      
      // FlatItems 데이터 가져오기
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('No data to export.');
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
      
      alert('CSV file exported successfully.');
    } catch (error) {
      console.error('Error occurred during CSV export:', error);
      alert('An error occurred during CSV export.');
    }
  };

  const handleExportMySQL = () => {
    try {
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('This feature is only available on Risk Group pages.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('No data to export.');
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
      
      alert('MySQL file exported successfully.');
    } catch (error) {
      console.error('Error occurred during MySQL export:', error);
      alert('An error occurred during MySQL export.');
    }
  };

  const handleExportJSON = () => {
    try {
      const currentPath = window.location.pathname;
      const riskGroupMatch = currentPath.match(/\/riskGroup\/(\d+)/);
      
      if (!riskGroupMatch) {
        alert('This feature is only available on Risk Group pages.');
        return;
      }
      
      const riskGroupId = parseInt(riskGroupMatch[1]);
      const flatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
      const riskGroupItems = flatItems.filter((item: any) => item.riskGroupId === riskGroupId);
      
      if (riskGroupItems.length === 0) {
        alert('No data to export.');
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
      
      alert('JSON file exported successfully.');
    } catch (error) {
      console.error('Error occurred during JSON export:', error);
      alert('An error occurred during JSON export.');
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
              alert('Invalid JSON format.');
              return;
            }
            
            // 기존 flatItems와 병합
            const existingFlatItems = JSON.parse(localStorage.getItem('flatItems') || '[]');
            const updatedFlatItems = [...existingFlatItems, ...importedData];
            
            localStorage.setItem('flatItems', JSON.stringify(updatedFlatItems));
            
            alert('JSON file imported successfully. Refreshing the page.');
            window.location.reload();
          } catch (error) {
            console.error('Error occurred during JSON parsing:', error);
            alert('An error occurred during JSON file parsing.');
          }
        };
        
        reader.readAsText(file);
      };
      
      input.click();
    } catch (error) {
      console.error('Error occurred during JSON import:', error);
      alert('An error occurred during JSON import.');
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
        className={`absolute right-0 mt-3 w-64 bg-slate-800 rounded-lg shadow-xl z-50 border border-slate-600 transform origin-top-right ${
          isClosing ? 'animate-fadeOutScale' : ''
        }`}
        style={{
          animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
        }}
      >
        {/* 헤더 */}
        <div className="flex items-center p-4 border-b border-slate-600">
          <FiDatabase className="w-4 h-4 mr-2 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Debug Tools</h3>
        </div>

        {/* 메뉴 아이템들 */}
        <div className="py-2">
          {/* 스토리지 정보 보기 */}
          <button
            onClick={handleShowStorageInfo}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiInfo className="w-4 h-4 mr-3 text-blue-400 flex-shrink-0" />
            <span>View Storage Info</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-slate-600 my-2"></div>
          
          {/* 데이터 내보내기 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Data Export
          </div>
          
          <button
            onClick={handleExportCSV}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiDownload className="w-4 h-4 mr-3 text-green-400 flex-shrink-0" />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={handleExportMySQL}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiDownload className="w-4 h-4 mr-3 text-blue-400 flex-shrink-0" />
            <span>Export MySQL</span>
          </button>
          
          <button
            onClick={handleExportJSON}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiDownload className="w-4 h-4 mr-3 text-purple-400 flex-shrink-0" />
            <span>Export JSON</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-slate-600 my-2"></div>
          
          {/* 데이터 가져오기 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Data Import
          </div>
          
          <button
            onClick={handleImportJSON}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiUpload className="w-4 h-4 mr-3 text-orange-400 flex-shrink-0" />
            <span>Import JSON</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-slate-600 my-2"></div>
          
          {/* 관리 도구 섹션 */}
          <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Management Tools
          </div>
          
          {/* Risk 데이터만 초기화 */}
          <button
            onClick={handleClearRiskData}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiRefreshCw className="w-4 h-4 mr-3 text-yellow-400 flex-shrink-0" />
            <span>Reset Risk Data</span>
          </button>
          
          {/* React Query Devtools */}
          <button
            onClick={() => setShowDevtools(!showDevtools)}
            className="w-full px-4 py-3 text-left hover:bg-slate-700 cursor-pointer transition-colors flex items-center text-sm text-gray-300"
          >
            <FiCode className="w-4 h-4 mr-3 text-green-400 flex-shrink-0" />
            <span>React Query Devtools {showDevtools ? '(Close)' : '(Open)'}</span>
          </button>
          
          {/* 구분선 */}
          <div className="border-t border-slate-600 my-2"></div>
          
          {/* 전체 초기화 */}
          <button
            onClick={handleClearLocalStorage}
            className="w-full px-4 py-3 text-left hover:bg-red-900/20 cursor-pointer transition-colors flex items-center text-sm text-red-400"
          >
            <FiTrash2 className="w-4 h-4 mr-3 flex-shrink-0" />
            <span>Clear All Local Storage</span>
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
