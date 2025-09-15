import React from 'react';
import { FiMail, FiMessageCircle, FiAlertTriangle, FiGithub, FiExternalLink, FiInfo } from 'react-icons/fi';

interface InfoDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const InfoDropdown: React.FC<InfoDropdownProps> = ({ isOpen, onClose, isClosing = false }) => {
  // 🎯 실제 시스템 정보
  const systemInfo = {
    version: '1.0.0 (onDev)',
    lastUpdate: '2025.08.03',
    environment: import.meta.env.DEV ? 'Development' : 'Production',
    projectName: 'FMEA Analytics',
    company: '2025 safeRT'
  };

  const handleContactSupport = () => {
    // 실제 지원 이메일로 변경
    window.open('mailto:cariano0212@gmail.com?subject=FMEA Analytics Support Request', '_blank');
  };

  const handleBugReport = () => {
    // 실제 GitHub 저장소로 변경
    window.open('https://github.com/Floyre/safeRT_FMEA/issues', '_blank');
  };

  const handleDocumentation = () => {
    // 실제 문서 링크로 변경
    window.open('https://github.com/Floyre/safeRT_FMEA/wiki', '_blank');
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div 
      className={`absolute right-0 mt-3 w-80 bg-slate-800 rounded-lg shadow-xl z-50 border border-slate-600 transform origin-top-right ${
        isClosing ? 'animate-fadeOutScale' : ''
      }`}
      style={{
        animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
      }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-600">
        <div className="flex items-center gap-2">
          <FiInfo className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Information & Support</h3>
        </div>
      </div>

      {/* 시스템 정보 섹션 */}
      <div className="p-4 border-b border-slate-600">
        <h4 className="text-sm font-medium text-gray-300 mb-3">
          System Information
        </h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Project</span>
            <span className="text-white font-medium">{systemInfo.projectName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Version</span>
            <span className="text-white font-medium">{systemInfo.version}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Environment</span>
            <span className={`font-medium ${
              systemInfo.environment === 'Development' ? 'text-yellow-400' : 'text-green-400'
            }`}>
              {systemInfo.environment}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Last Update</span>
            <span className="text-white font-medium">{systemInfo.lastUpdate}</span>
          </div>
        </div>
      </div>

      {/* 지원 섹션 */}
      <div className="p-4">
        <h4 className="text-sm font-medium text-gray-300 mb-3">
          Support & Contact
        </h4>
        <div className="space-y-2">
          {/* 이메일 지원 */}
          <button
            onClick={handleContactSupport}
            className="w-full flex items-center justify-between p-2 text-left text-sm text-gray-300 hover:bg-slate-700 rounded-md transition-colors"
          >
            <div className="flex items-center">
              <FiMail className="w-4 h-4 mr-3 text-blue-400" />
              <div>
                <div className="font-medium">Email Support</div>
                <div className="text-xs text-gray-400">cariano0212@gmail.com</div>
              </div>
            </div>
            <FiExternalLink className="w-4 h-4 text-gray-500" />
          </button>

          {/* GitHub 저장소 */}
          <button
            onClick={handleDocumentation}
            className="w-full flex items-center justify-between p-2 text-left text-sm text-gray-300 hover:bg-slate-700 rounded-md transition-colors"
          >
            <div className="flex items-center">
              <FiGithub className="w-4 h-4 mr-3 text-gray-400" />
              <div>
                <div className="font-medium">Documentation</div>
                <div className="text-xs text-gray-400">GitHub Wiki</div>
              </div>
            </div>
            <FiExternalLink className="w-4 h-4 text-gray-500" />
          </button>

          {/* 버그 리포트 */}
          <button
            onClick={handleBugReport}
            className="w-full flex items-center justify-between p-2 text-left text-sm text-gray-300 hover:bg-slate-700 rounded-md transition-colors"
          >
            <div className="flex items-center">
              <FiAlertTriangle className="w-4 h-4 mr-3 text-red-400" />
              <div>
                <div className="font-medium">Bug Report</div>
                <div className="text-xs text-gray-400">Create New Issue</div>
              </div>
            </div>
            <FiExternalLink className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {/* 푸터 */}
      <div className="p-3 border-t border-slate-600 bg-slate-700">
        <div className="text-xs text-gray-400 text-center">
          © 2025 safeRT. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default InfoDropdown; 