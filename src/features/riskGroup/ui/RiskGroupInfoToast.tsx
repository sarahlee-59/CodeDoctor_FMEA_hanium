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
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'bg-green-600 text-white', text: 'Active' },
      inactive: { color: 'bg-red-600 text-white', text: 'Inactive' },
      archived: { color: 'bg-yellow-600 text-white', text: 'Archived' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${config.color}`}>
        {config.text}
      </span>
    );
  };

  return (
    <div 
      className={`
        fixed right-4 bottom-4 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50 
        w-[500px] max-w-[90vw] max-h-[80vh] overflow-y-auto
        transition-all duration-300 ease-out
        ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
      `}
    >
      <div className="p-4">
        {/* 헤더 */}
        <div className="flex items-start justify-between mb-4 border-b border-slate-600 pb-4">
          <div className="flex items-start space-x-2 flex-1 min-w-0">
            <FiInfo className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <h4 className="font-semibold text-white text-base break-all leading-tight flex-1 min-w-0">
              {riskGroup.name}
            </h4>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg transition-colors flex-shrink-0 ml-2"
            title="Close"
          >
            <FiX />
          </button>
        </div>

        {/* RiskGroup 정보 */}
        <div className="space-y-4 text-sm">
          {/* 기본 정보 */}
          <div className="space-y-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center text-base">
              <FiShield className="w-4 h-4 mr-2 text-blue-400" />
              Basic Information
            </h5>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Status:</span>
                  {getStatusBadge(riskGroup.status)}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Risk Count:</span>
                  <span className="font-medium text-white text-sm">{riskGroup.riskCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Version:</span>
                  <span className="font-medium text-white text-sm">{riskGroup.version || '1.0'}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Patients/Year:</span>
                  <span className="font-medium text-white text-sm">{riskGroup.patientsPerYear || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Period:</span>
                  <span className="font-medium text-white text-sm">{riskGroup.period || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Currency:</span>
                  <span className="font-medium text-white text-sm">{riskGroup.currency || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 설명 */}
          {riskGroup.description && (
            <div className="border-t border-slate-600 pt-3">
              <h5 className="font-semibold text-slate-200 mb-2 text-base">Description</h5>
              <p className="text-slate-300 leading-relaxed text-sm">
                {riskGroup.description}
              </p>
            </div>
          )}

          {/* 목표 및 참고사항 */}
          {(riskGroup.finalGoal || riskGroup.note) && (
            <div className="border-t border-slate-600 pt-3">
              <h5 className="font-semibold text-slate-200 mb-2 text-base">Goals & Notes</h5>
              <div className="space-y-2">
                {riskGroup.finalGoal && (
                  <div>
                    <span className="text-slate-400 text-sm">Final Goal:</span>
                    <p className="text-slate-300 text-sm mt-1">{riskGroup.finalGoal}</p>
                  </div>
                )}
                {riskGroup.note && (
                  <div>
                    <span className="text-slate-400 text-sm">Notes:</span>
                    <p className="text-slate-300 text-sm mt-1">{riskGroup.note}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 날짜 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center text-base">
              <FiCalendar className="w-4 h-4 mr-2 text-blue-400" />
              Date Information
            </h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 text-sm">Created:</span>
                <p className="text-slate-300 text-sm mt-1">{formatDate(riskGroup.createdAt)}</p>
              </div>
              <div>
                <span className="text-slate-400 text-sm">Updated:</span>
                <p className="text-slate-300 text-sm mt-1">{formatDate(riskGroup.updatedAt)}</p>
              </div>
            </div>
            {riskGroup.nextDueDate && (
              <div className="mt-2">
                <span className="text-slate-400 text-sm">Next Due Date:</span>
                <p className="text-slate-300 text-sm mt-1">{riskGroup.nextDueDate}</p>
              </div>
            )}
          </div>

          {/* 사용자 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center text-base">
              <FiUser className="w-4 h-4 mr-2 text-blue-400" />
              User Information
            </h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 text-sm">Created By:</span>
                <p className="text-slate-300 text-sm mt-1">{riskGroup.createdBy}</p>
              </div>
              {riskGroup.lastModifiedBy && (
                <div>
                  <span className="text-slate-400 text-sm">Last Modified By:</span>
                  <p className="text-slate-300 text-sm mt-1">{riskGroup.lastModifiedBy}</p>
                </div>
              )}
            </div>
          </div>

          {/* 통계 정보 */}
          <div className="border-t border-slate-600 pt-3">
            <h5 className="font-semibold text-slate-200 mb-2 flex items-center text-base">
              <FiTrendingUp className="w-4 h-4 mr-2 text-blue-400" />
              Statistics
            </h5>
            <div className="bg-slate-700 p-3 rounded-lg">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-blue-400">{riskGroup.id}</div>
                  <div className="text-sm text-slate-400">Risk Group ID</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-400">{riskGroup.riskCount}</div>
                  <div className="text-sm text-slate-400">Risk Count</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-400">{riskGroup.version || '1.0'}</div>
                  <div className="text-sm text-slate-400">Version</div>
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
