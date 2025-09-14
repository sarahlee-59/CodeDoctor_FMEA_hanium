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
      
      console.log('? 로컬 스토리지 정보:', storageInfo);
      alert(`로컬 스토리지 정보가 콘솔에 출력되었습니다.\n총 키 수: ${storageInfo.totalKeys}\n총 크기: ${(storageInfo.totalSize / 1024).toFixed(2)}KB`);
    } catch (error) {
      console.error('스토리지 정보 조회 중 오류 발생:', error);
      alert('스토리지 정보 조회 중 오류가 발생했습니다.');
    }
  };

  // CSV 내보내기
  const handleExportCSV = () => {
    try {
      const risks = JSON.parse(localStorage.getItem('risks') || '[]');
      const riskGroups = JSON.parse(localStorage.getItem('risk_groups') || '[]');
      
      if (risks.length === 0 && riskGroups.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }

      let csvContent = '';
      
      if (riskGroups.length > 0) {
        csvContent += 'Risk Groups\n';
        csvContent += 'ID,Name,Description,Risk Count,Status,Created At,Updated At\n';
        riskGroups.forEach(group => {
          csvContent += `${group.id},${group.name},${group.description},${group.riskCount},${group.status},${group.createdAt},${group.updatedAt}\n`;
        });
        csvContent += '\n';
      }

      if (risks.length > 0) {
        csvContent += 'Risks\n';
        csvContent += 'ID,Risk Group ID,Name,Total,Green,Yellow,Red,NEFF,Status,Updated\n';
        risks.forEach(risk => {
          csvContent += `${risk.id},${risk.riskGroupId},${risk.name},${risk.total},${risk.green},${risk.yellow},${risk.red},${risk.neff},${risk.status},${risk.updated}\n`;
        });
      }

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `fmea_data_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('CSV 파일이 다운로드되었습니다.');
    } catch (error) {
      console.error('CSV 내보내기 중 오류 발생:', error);
      alert('CSV 내보내기 중 오류가 발생했습니다.');
    }
  };

  // MySQL 내보내기
  const handleExportMySQL = () => {
    try {
      const risks = JSON.parse(localStorage.getItem('risks') || '[]');
      const riskGroups = JSON.parse(localStorage.getItem('risk_groups') || '[]');
      
      if (risks.length === 0 && riskGroups.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }

      let sqlContent = '-- FMEA Data Export\n';
      sqlContent += `-- Generated: ${new Date().toISOString()}\n\n`;
      
      if (riskGroups.length > 0) {
        sqlContent += '-- Risk Groups\n';
        sqlContent += 'INSERT INTO risk_groups (id, name, description, risk_count, status, created_at, updated_at) VALUES\n';
        riskGroups.forEach((group, index) => {
          sqlContent += `(${group.id}, '${group.name}', '${group.description}', ${group.riskCount}, '${group.status}', '${group.createdAt}', '${group.updatedAt}')`;
          if (index < riskGroups.length - 1) sqlContent += ',';
          sqlContent += '\n';
        });
        sqlContent += ';\n\n';
      }

      if (risks.length > 0) {
        sqlContent += '-- Risks\n';
        sqlContent += 'INSERT INTO risks (id, risk_group_id, name, total, green, yellow, red, neff, status, updated) VALUES\n';
        risks.forEach((risk, index) => {
          sqlContent += `(${risk.id}, ${risk.riskGroupId}, '${risk.name}', ${risk.total}, ${risk.green}, ${risk.yellow}, ${risk.red}, ${risk.neff}, '${risk.status}', '${risk.updated}')`;
          if (index < risks.length - 1) sqlContent += ',';
          sqlContent += '\n';
        });
        sqlContent += ';\n';
      }

      const blob = new Blob([sqlContent], { type: 'text/plain;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `fmea_data_${new Date().toISOString().split('T')[0]}.sql`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('MySQL 파일이 다운로드되었습니다.');
    } catch (error) {
      console.error('MySQL 내보내기 중 오류 발생:', error);
      alert('MySQL 내보내기 중 오류가 발생했습니다.');
    }
  };

  // JSON 내보내기
  const handleExportJSON = () => {
    try {
      const risks = JSON.parse(localStorage.getItem('risks') || '[]');
      const riskGroups = JSON.parse(localStorage.getItem('risk_groups') || '[]');
      const flatItems = JSON.parse(localStorage.getItem('flat_items') || '[]');
      
      if (risks.length === 0 && riskGroups.length === 0 && flatItems.length === 0) {
        alert('내보낼 데이터가 없습니다.');
        return;
      }

      const exportData = {
        exportDate: new Date().toISOString(),
        riskGroups,
        risks,
        flatItems
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `fmea_data_${new Date().toISOString().split('T')[0]}.json`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      alert('JSON 파일이 다운로드되었습니다.');
    } catch (error) {
      console.error('JSON 내보내기 중 오류 발생:', error);
      alert('JSON 내보내기 중 오류가 발생했습니다.');
    }
  };

  // JSON 가져오기
  const handleImportJSON = () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            
            if (data.riskGroups) {
              localStorage.setItem('risk_groups', JSON.stringify(data.riskGroups));
            }
            if (data.risks) {
              localStorage.setItem('risks', JSON.stringify(data.risks));
            }
            if (data.flatItems) {
              localStorage.setItem('flat_items', JSON.stringify(data.flatItems));
            }
            
            alert('JSON 파일을 성공적으로 가져왔습니다. 페이지를 새로고침하세요.');
          } catch (error) {
            console.error('JSON 파싱 중 오류 발생:', error);
            alert('JSON 파일 형식이 올바르지 않습니다.');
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
        <div className="border-t border-gray-200 my-2"></div>

        {/* 데이터 내보내기/가져오기 */}
        <button
          onClick={handleExportCSV}
          className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
        >
          <FiDownload className="w-4 h-4 mr-3 text-blue-500 flex-shrink-0" />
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
          <FiDownload className="w-4 h-4 mr-3 text-blue-500 flex-shrink-0" />
          <span>JSON 내보내기</span>
        </button>

        <button
          onClick={handleImportJSON}
          className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
        >
          <FiUpload className="w-4 h-4 mr-3 text-green-500 flex-shrink-0" />
          <span>JSON 가져오기</span>
        </button>

        {/* 구분선 */}
        <div className="border-t border-gray-200 my-2"></div>
        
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
