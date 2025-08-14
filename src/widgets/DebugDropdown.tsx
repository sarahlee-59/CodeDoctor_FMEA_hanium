import React, { useState } from 'react';
import { FiTrash2, FiRefreshCw, FiDatabase, FiInfo, FiCode, FiArrowRight } from 'react-icons/fi';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { migrateRiskDataToRiskGroup } from '../entities/risk/api';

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

  const handleMigrateRiskData = () => {
    if (window.confirm('기존 riskId 기반 데이터를 riskGroupId 기반으로 마이그레이션하시겠습니까?\n이 작업은 중복 데이터를 정리하고 새로운 구조로 변환합니다.')) {
      try {
        migrateRiskDataToRiskGroup();
        alert('데이터 마이그레이션이 시작되었습니다. 콘솔을 확인해주세요.');
      } catch (error) {
        console.error('데이터 마이그레이션 중 오류 발생:', error);
        alert('데이터 마이그레이션 중 오류가 발생했습니다.');
      }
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
        
        {/* 데이터 마이그레이션 */}
        <button
          onClick={handleMigrateRiskData}
          className="w-full px-4 py-3 text-left hover:bg-gray-50 cursor-pointer transition-colors flex items-center text-sm text-gray-700"
        >
          <FiArrowRight className="w-4 h-4 mr-3 text-purple-500 flex-shrink-0" />
          <span>데이터 마이그레이션 (riskId → riskGroupId)</span>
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
