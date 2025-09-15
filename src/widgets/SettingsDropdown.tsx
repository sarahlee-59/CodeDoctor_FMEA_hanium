import React from 'react';
import { FiSettings } from 'react-icons/fi';

interface SettingsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const SettingsDropdown: React.FC<SettingsDropdownProps> = ({ isOpen, onClose, isClosing = false }) => {
  const [theme, setTheme] = React.useState('dark');
  const [language, setLanguage] = React.useState('en');
  const [autoSave, setAutoSave] = React.useState(true);
  const [notifications, setNotifications] = React.useState(true);

  if (!isOpen && !isClosing) return null;

  return (
    <div 
      className={`absolute right-0 mt-3 w-72 bg-slate-800 rounded-lg shadow-xl z-50 border border-slate-600 transform origin-top-right ${
        isClosing ? 'animate-fadeOutScale' : ''
      }`}
      style={{
        animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
      }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-600">
        <div className="flex items-center gap-2">
          <FiSettings className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Settings</h3>
        </div>
      </div>

      {/* 설정 목록 */}
      <div className="p-4 space-y-4">
        {/* 테마 설정 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Theme
          </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="dark">Dark Mode</option>
            <option value="light">Light Mode</option>
            <option value="auto">System Default</option>
          </select>
        </div>

        {/* 언어 설정 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Language
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ko">Korean</option>
            <option value="en">English</option>
            <option value="ja">Japanese</option>
          </select>
        </div>

        {/* 자동 저장 설정 */}
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-300">Auto Save</label>
            <p className="text-xs text-gray-400">Automatically save your work</p>
          </div>
          <button
            onClick={() => setAutoSave(!autoSave)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              autoSave ? 'bg-blue-600' : 'bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                autoSave ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* 알림 설정 */}
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-300">Notifications</label>
            <p className="text-xs text-gray-400">Receive system notifications</p>
          </div>
          <button
            onClick={() => setNotifications(!notifications)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              notifications ? 'bg-blue-600' : 'bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                notifications ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* 페이지 표시 설정 */}
        <div className="border-t border-slate-600 pt-4">
          <h4 className="text-sm font-medium text-gray-300 mb-3">Page Display</h4>
          
          {/* 헤더 높이 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">Header Height</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">Small</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Medium</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Large</button>
            </div>
          </div>

          {/* 로고 크기 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">Logo Size</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Small</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">Medium</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Large</button>
            </div>
          </div>

          {/* 탭 너비 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">Tab Width</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Narrow</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">Medium</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Wide</button>
            </div>
          </div>

          {/* 아이콘 크기 */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">Icon Size</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Small</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">Medium</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">Large</button>
            </div>
          </div>
        </div>
      </div>

      {/* 푸터 */}
      <div className="flex items-center justify-between p-4 border-t border-slate-600">
        <button
          onClick={() => {
            // 설정 초기화
            setTheme('dark');
            setLanguage('en');
            setAutoSave(true);
            setNotifications(true);
          }}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          Reset to Default
        </button>
        <div className="flex space-x-2">
          <button
            onClick={onClose}
            className="px-3 py-1 text-xs text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              console.log('설정 저장:', { theme, language, autoSave, notifications });
              onClose();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsDropdown; 