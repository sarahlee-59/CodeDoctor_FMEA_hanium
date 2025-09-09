import React from 'react';

interface SettingsDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const SettingsDropdown: React.FC<SettingsDropdownProps> = ({ isOpen, onClose, isClosing = false }) => {
  const [theme, setTheme] = React.useState('dark');
  const [language, setLanguage] = React.useState('ko');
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
        <h3 className="text-lg font-semibold text-white">설정</h3>
      </div>

      {/* 설정 목록 */}
      <div className="p-4 space-y-4">
        {/* 테마 설정 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            테마
          </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="dark">다크 모드</option>
            <option value="light">라이트 모드</option>
            <option value="auto">시스템 설정</option>
          </select>
        </div>

        {/* 언어 설정 */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            언어
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ko">한국어</option>
            <option value="en">English</option>
            <option value="ja">日本語</option>
          </select>
        </div>

        {/* 자동 저장 설정 */}
        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-300">자동 저장</label>
            <p className="text-xs text-gray-400">작업 내용을 자동으로 저장합니다</p>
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
            <label className="text-sm font-medium text-gray-300">알림</label>
            <p className="text-xs text-gray-400">시스템 알림을 받습니다</p>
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
          <h4 className="text-sm font-medium text-gray-300 mb-3">페이지 표시</h4>
          
          {/* 헤더 높이 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">헤더 높이</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">작게</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">보통</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">크게</button>
            </div>
          </div>

          {/* 로고 크기 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">로고 크기</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">작게</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">보통</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">크게</button>
            </div>
          </div>

          {/* 탭 너비 */}
          <div className="mb-3">
            <label className="block text-xs text-gray-400 mb-1">탭 너비</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">좁게</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">보통</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">넓게</button>
            </div>
          </div>

          {/* 아이콘 크기 */}
          <div>
            <label className="block text-xs text-gray-400 mb-1">아이콘 크기</label>
            <div className="flex space-x-2">
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">작게</button>
              <button className="px-3 py-1 text-xs bg-blue-600 text-white rounded border border-blue-500">보통</button>
              <button className="px-3 py-1 text-xs bg-slate-700 text-gray-300 rounded border border-slate-600">크게</button>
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
            setLanguage('ko');
            setAutoSave(true);
            setNotifications(true);
          }}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          기본값으로 초기화
        </button>
        <div className="flex space-x-2">
          <button
            onClick={onClose}
            className="px-3 py-1 text-xs text-gray-400 hover:text-white transition-colors"
          >
            취소
          </button>
          <button
            onClick={() => {
              console.log('설정 저장:', { theme, language, autoSave, notifications });
              onClose();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsDropdown; 