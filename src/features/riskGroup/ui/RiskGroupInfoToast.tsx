import React from 'react';
import { FiX, FiInfo, FiCalendar, FiUser, FiShield, FiTrendingUp } from 'react-icons/fi';

interface RiskGroupInfoToastProps {
  isOpen: boolean;
  riskGroup: {
    id: number;
    name: string;
    description?: string;
    status: string;
    riskCount: number;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
    lastModifiedBy?: string;
    patientsPerYear?: number;
    period?: string;
    currency?: string;
    nextDueDate?: string;
    finalGoal?: string;
    note?: string;
    version?: string;
  } | null;
  onClose: () => void;
}

const RiskGroupInfoToast: React.FC<RiskGroupInfoToastProps> = ({ 
  isOpen, 
  riskGroup, 
  onClose 
}) => {
  if (!isOpen || !riskGroup) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-800', text: '활성' },
      inactive: { color: 'bg-gray-100 text-gray-800', text: '비활성' },
      archived: { color: 'bg-yellow-100 text-yellow-800', text: '보관' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.color}`}>
        {config.text}
      </span>
    );
  };

  return (
    <div 
      className={`
        fixed right-4 bottom-4 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50 
        w-[500px] max-w-2xl max-h-[80vh] overflow-y-auto
        transition-all duration-300 ease-out
        ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
      `}
    >
      <div className="p-4">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4 border-b border-slate-600 pb-4">
          <div className="flex items-center space-x-2">
            <FiInfo className="w-4 h-4 text-blue-400" />
            <h4 className="font-semibold text-white text-sm truncate">
              {riskGroup.name}
            </h4>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg transition-colors"
            title="닫기"
          >
            <FiX />
          </button>
        </div>

        {/* RiskGroup 정보 */}
        <div className="space-y-4 text-xs">
          {/* 기본 정보 */}
          <div className="space-y-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center">
              <FiShield className="w-3 h-3 mr-1 text-blue-400" />
              기본 정보
            </h5>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">상태:</span>
                  {getStatusBadge(riskGroup.status)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">리스크 수:</span>
                  <span className="font-medium text-white">{riskGroup.riskCount}개</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">버전:</span>
                  <span className="font-medium text-white">{riskGroup.version || '1.0'}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">환자 수/년:</span>
                  <span className="font-medium text-white">{riskGroup.patientsPerYear || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">기간:</span>
                  <span className="font-medium text-white">{riskGroup.period || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">통화:</span>
                  <span className="font-medium text-white">{riskGroup.currency || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 설명 */}
          {riskGroup.description && (
            <div className="border-t border-slate-600 pt-3">
              <h5 className="font-semibold text-slate-200 mb-2">설명</h5>
              <p className="text-slate-300 leading-relaxed text-sm">
                {riskGroup.description}
              </p>
            </div>
          )}

          {/* 목표 및 참고사항 */}
          {(riskGroup.finalGoal || riskGroup.note) && (
            <div className="border-t border-slate-600 pt-3">
              <h5 className="font-semibold text-slate-200 mb-2">목표 및 참고사항</h5>
              <div className="space-y-2">
                {riskGroup.finalGoal && (
                  <div>
                    <span className="text-slate-400 text-xs">최종 목표:</span>
                    <p className="text-slate-300 text-sm mt-1">{riskGroup.finalGoal}</p>
                  </div>
                )}
                {riskGroup.note && (
                  <div>
                    <span className="text-slate-400 text-xs">참고사항:</span>
                    <p className="text-slate-300 text-sm mt-1">{riskGroup.note}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 날짜 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center">
              <FiCalendar className="w-3 h-3 mr-1 text-blue-400" />
              날짜 정보
            </h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 text-xs">생성일:</span>
                <p className="text-slate-300 text-sm mt-1">{formatDate(riskGroup.createdAt)}</p>
              </div>
              <div>
                <span className="text-slate-400 text-xs">수정일:</span>
                <p className="text-slate-300 text-sm mt-1">{formatDate(riskGroup.updatedAt)}</p>
              </div>
            </div>
            {riskGroup.nextDueDate && (
              <div className="mt-2">
                <span className="text-slate-400 text-xs">다음 예정일:</span>
                <p className="text-slate-300 text-sm mt-1">{riskGroup.nextDueDate}</p>
              </div>
            )}
          </div>

          {/* 사용자 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center">
              <FiUser className="w-3 h-3 mr-1 text-blue-400" />
              사용자 정보
            </h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 text-xs">생성자:</span>
                <p className="text-slate-300 text-sm mt-1">{riskGroup.createdBy}</p>
              </div>
              {riskGroup.lastModifiedBy && (
                <div>
                  <span className="text-slate-400 text-xs">최종 수정자:</span>
                  <p className="text-slate-300 text-sm mt-1">{riskGroup.lastModifiedBy}</p>
                </div>
              )}
            </div>
          </div>

          {/* 통계 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center">
              <FiTrendingUp className="w-3 h-3 mr-1 text-blue-400" />
              통계 정보
            </h5>
            <div className="bg-slate-700 p-3 rounded-lg">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-400">{riskGroup.id}</div>
                  <div className="text-xs text-slate-400">Risk Group ID</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-400">{riskGroup.riskCount}</div>
                  <div className="text-xs text-slate-400">Risk Count</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-400">{riskGroup.version || '1.0'}</div>
                  <div className="text-xs text-slate-400">Version</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiskGroupInfoToast;
