import React, { useState, useEffect, useRef, type ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FiUser, 
  FiBell, 
  FiDownload, 
  FiSettings, 
  FiInfo, 
  FiLogOut,
  FiCode,
  FiFolder,
  FiBarChart,
  FiAlertTriangle,
  FiGitBranch,
  FiFileText,
  FiCpu
} from 'react-icons/fi';
import logoImage from '../assets/logo.png';
import { useUser } from '../shared/hooks/useUser';
import { useNotificationCount } from '../shared/hooks/useNotifications';
import { useUserStore } from '../shared/stores/userStore';
import { useNotificationStore } from '../shared/stores/notificationStore';
import { useToast } from '../shared/contexts/ToastContext';
import { useAuth } from '../features/auth/model/useAuth';
import { type UserProfile } from '../shared/api/user';
import NotificationDropdown from './NotificationDropdown';
import SettingsDropdown from './SettingsDropdown';
import DownloadDropdown from './DownloadDropdown';
import InfoDropdown from './InfoDropdown';
import AISettingsDropdown from './AISettingsDropdown';
import DebugDropdown from './DebugDropdown';

interface HeaderProps {
  title: string;
  actions?: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  disabledTabs?: string[];
  showTabs?: boolean;
  isLoginPage?: boolean;
}

const Header: React.FC<HeaderProps> = ({ 
  title, 
  actions, 
  activeTab = 'process-map', 
  onTabChange,
  disabledTabs = [],
  showTabs = true,
  isLoginPage = false
}) => {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const [settingsDropdownOpen, setSettingsDropdownOpen] = useState(false);
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(false);
  const [infoDropdownOpen, setInfoDropdownOpen] = useState(false);
  const [logoutDropdownOpen, setLogoutDropdownOpen] = useState(false);
  const [debugDropdownOpen, setDebugDropdownOpen] = useState(false);
  const [aiSettingsDropdownOpen, setAiSettingsDropdownOpen] = useState(false);
  
  // 🎯 드롭다운 닫힘 애니메이션 상태
  const [userDropdownClosing, setUserDropdownClosing] = useState(false);
  const [notificationDropdownClosing, setNotificationDropdownClosing] = useState(false);
  const [settingsDropdownClosing, setSettingsDropdownClosing] = useState(false);
  const [downloadDropdownClosing, setDownloadDropdownClosing] = useState(false);
  const [infoDropdownClosing, setInfoDropdownClosing] = useState(false);
  const [logoutDropdownClosing, setLogoutDropdownClosing] = useState(false);
  const [debugDropdownClosing, setDebugDropdownClosing] = useState(false);
  const [aiSettingsDropdownClosing, setAiSettingsDropdownClosing] = useState(false);
  
  const notificationRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const downloadRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const logoutRef = useRef<HTMLDivElement>(null);
  const debugRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  
  // Zustand stores
  const { user } = useUserStore();
  const { unreadCount, setUnreadCount } = useNotificationStore();
  
  // TanStack Query hooks
  const { data: userData, isLoading: userLoading } = useUser();
  
  // Auth hook
  const { logout } = useAuth();
  
  // 로그인 상태 확인 (미사용 제거)
  
  // 현재 유저 정보 (API 데이터 우선, 없으면 store 데이터)
  const currentUser: UserProfile | null = (userData as UserProfile) || user || null;
  
  // 사용자별 알림 수 조회
  const { data: notificationCount, refetch: refetchNotificationCount } = useNotificationCount(currentUser?.id);
  
  // 현재 알림 수 (API 데이터 우선, 없으면 store 데이터)
  const currentUnreadCount: number = (notificationCount as number) ?? unreadCount ?? 0;
  
  // 🎯 경로별 탭 설정
  const getTabsByPath = () => {
    const path = location.pathname;
    
    // /riskGroup 페이지에서는 RiskGroup 탭만 표시
    if (path === '/riskGroup') {
      return [
        {
          id: 'risk-group',
          name: 'Risk Group',
          icon: <FiFolder className="w-5 h-5" />
        }
      ];
      }
      
    // /riskGroup/:id/process_map 또는 /riskGroup/:id/fmea_table 또는 /riskGroup/:id/fault_tree 또는 /riskGroup/:id/report 또는 /riskGroup/:id/process_tree 등에서는 전체 탭 표시
    if (path.includes('/riskGroup/') && (path.includes('/process_map') || path.includes('/fmea_table') || path.includes('/fault_tree') || path.includes('/report') || path.includes('/process_tree'))) {
      return [
    {
      id: 'process-map',
      name: 'Process Map',
      icon: <FiBarChart className="w-5 h-5" />
    },
    {
      id: 'fmea-table',
      name: 'FMEA Table',
      icon: <FiAlertTriangle className="w-5 h-5" />
    },

    {
      id: 'process-tree-analysis',
      name: 'Process Tree Analysis',
      icon: <FiGitBranch className="w-5 h-5" />
    },
    {
      id: 'fault-tree-analysis',
      name: 'Fault Tree Analysis',
      icon: <FiGitBranch className="w-5 h-5" />
    },
    {
      id: 'report',
      name: 'Report',
      icon: <FiFileText className="w-5 h-5" />
    }
  ];
    }
    
    // 기본값: 빈 배열 (탭 없음)
    return [];
  };

  const tabs = getTabsByPath();
  
  // 🎯 경로별 기본 활성 탭 설정
  const getDefaultActiveTab = () => {
    const path = location.pathname;
    
    // /riskGroup 페이지에서는 risk-group 탭이 기본 선택
    if (path === '/riskGroup') {
      return 'risk-group';
    }
    
    // /riskGroup/:id/process_map에서는 process-map 탭이 기본 선택
    if (path.includes('/process_map')) {
      return 'process-map';
    }
    
    // /riskGroup/:id/fmea_table에서는 fmea-table 탭이 기본 선택
    if (path.includes('/fmea_table')) {
      return 'fmea-table';
    }
    
    // /riskGroup/:id/fault_tree에서는 fault-tree-analysis 탭이 기본 선택
    if (path.includes('/fault_tree')) {
      return 'fault-tree-analysis';
    }
    
    // /riskGroup/:id/process_tree에서는 process-tree-analysis 탭이 기본 선택
    if (path.includes('/process_tree')) {
      return 'process-tree-analysis';
    }
    
    // /riskGroup/:id/report에서는 report 탭이 기본 선택
    if (path.includes('/report')) {
      return 'report';
    }
    
    // 기본값은 props에서 받은 activeTab 사용
    return activeTab;
  };

  const currentActiveTab = getDefaultActiveTab();

  // 🎯 공통 탭 클릭 시 네비게이션 처리 (페이지에서 onTabChange 미구현 시에도 동작)
  const handleTabClick = (tabId: string) => {
    const path = location.pathname;
    // 경로 세그먼트에서 riskGroup 다음 토큰을 ID로 추출 (보다 견고하게)
    const parts = path.split('/').filter(Boolean);
    const idx = parts.indexOf('riskGroup');
    const riskId = idx >= 0 && parts.length > idx + 1 ? parts[idx + 1] : undefined;
    if (!riskId) return;
    if (tabId === 'risk-group') {
      navigate('/riskGroup');
      return;
    }
    if (tabId === 'process-map') {
      navigate(`/riskGroup/${riskId}/process_map`);
      return;
    }
    if (tabId === 'fmea-table') {
      navigate(`/riskGroup/${riskId}/fmea_table`);
      return;
    }
    if (tabId === 'process-tree-analysis') {
      navigate(`/riskGroup/${riskId}/process_tree`);
      return;
    }
    if (tabId === 'fault-tree-analysis') {
      navigate(`/riskGroup/${riskId}/fault_tree`);
      return;
    }
    if (tabId === 'report') {
      navigate(`/riskGroup/${riskId}/report`);
      return;
    }
  };
  
  // 🎯 드롭다운 닫힘 애니메이션 유틸리티 함수들
  const closeDropdownWithAnimation = (
    setClosing: (closing: boolean) => void,
    setOpen: (open: boolean) => void,
    animationDuration: number = 200
  ) => {
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, animationDuration);
  };

  const closeAllDropdownsWithAnimation = () => {
    // 모든 드롭다운을 애니메이션과 함께 닫기
    if (userDropdownOpen) closeDropdownWithAnimation(setUserDropdownClosing, setUserDropdownOpen);
    if (notificationDropdownOpen) closeDropdownWithAnimation(setNotificationDropdownClosing, setNotificationDropdownOpen);
    if (settingsDropdownOpen) closeDropdownWithAnimation(setSettingsDropdownClosing, setSettingsDropdownOpen);
    if (downloadDropdownOpen) closeDropdownWithAnimation(setDownloadDropdownClosing, setDownloadDropdownOpen);
    if (infoDropdownOpen) closeDropdownWithAnimation(setInfoDropdownClosing, setInfoDropdownOpen);
    if (logoutDropdownOpen) closeDropdownWithAnimation(setLogoutDropdownClosing, setLogoutDropdownOpen);
    if (debugDropdownOpen) closeDropdownWithAnimation(setDebugDropdownClosing, setDebugDropdownOpen);
    if (aiSettingsDropdownOpen) closeDropdownWithAnimation(setAiSettingsDropdownClosing, setAiSettingsDropdownOpen);
  };
  
  // 로그아웃 처리
  const handleLogout = () => {
    // useAuth 훅의 logout 함수 사용
    logout();
    
    // 알림 카운트 초기화
    setUnreadCount(0);
    
    // 로그인 페이지로 리다이렉트
    navigate('/', { replace: true });
    showToast('Successfully logged out.', 'success');
  };
  
  // 외부 클릭 시 드롭다운 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // 유저 드롭다운 외부 클릭
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        if (userDropdownOpen) closeDropdownWithAnimation(setUserDropdownClosing, setUserDropdownOpen);
      }
      
      // 알림 드롭다운 외부 클릭
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        if (notificationDropdownOpen) closeDropdownWithAnimation(setNotificationDropdownClosing, setNotificationDropdownOpen);
      }
      
      // 설정 드롭다운 외부 클릭
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        if (settingsDropdownOpen) closeDropdownWithAnimation(setSettingsDropdownClosing, setSettingsDropdownOpen);
      }

      // 다운로드 드롭다운 외부 클릭
      if (downloadRef.current && !downloadRef.current.contains(event.target as Node)) {
        if (downloadDropdownOpen) closeDropdownWithAnimation(setDownloadDropdownClosing, setDownloadDropdownOpen);
      }

      // 정보 드롭다운 외부 클릭
      if (infoRef.current && !infoRef.current.contains(event.target as Node)) {
        if (infoDropdownOpen) closeDropdownWithAnimation(setInfoDropdownClosing, setInfoDropdownOpen);
      }

      // 로그아웃 드롭다운 외부 클릭
      if (logoutRef.current && !logoutRef.current.contains(event.target as Node)) {
        if (logoutDropdownOpen) closeDropdownWithAnimation(setLogoutDropdownClosing, setLogoutDropdownOpen);
      }

      // 디버깅 드롭다운 외부 클릭
      if (debugRef.current && !debugRef.current.contains(event.target as Node)) {
        if (debugDropdownOpen) closeDropdownWithAnimation(setDebugDropdownClosing, setDebugDropdownOpen);
      }
    };

    if (userDropdownOpen || notificationDropdownOpen || settingsDropdownOpen || downloadDropdownOpen || infoDropdownOpen || logoutDropdownOpen || debugDropdownOpen || aiSettingsDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userDropdownOpen, notificationDropdownOpen, settingsDropdownOpen, downloadDropdownOpen, infoDropdownOpen, logoutDropdownOpen, debugDropdownOpen, aiSettingsDropdownOpen]);
  
  // 드롭다운 애니메이션 효과
  useEffect(() => {
    if (userDropdownOpen && userDropdownRef.current) {
      const dropdownItems = userDropdownRef.current.querySelectorAll('.dropdown-item');
      
      // 드롭다운 아이템들 순차 애니메이션
      dropdownItems.forEach((item, index) => {
        setTimeout(() => {
          (item as HTMLElement).style.animation = `slideInLeft 0.2s ease-out ${index * 0.03}s forwards`;
        }, 50);
      });
    }
  }, [userDropdownOpen]);

  // 로그아웃 드롭다운 애니메이션 효과
  useEffect(() => {
    if (logoutDropdownOpen && logoutRef.current) {
      const messageElement = logoutRef.current.querySelector('.logout-message');
      const buttonElement = logoutRef.current.querySelector('.logout-button');
      
      // 메시지 먼저 나타나기
      if (messageElement) {
        setTimeout(() => {
          (messageElement as HTMLElement).style.animation = 'slideInDown 0.3s ease-out forwards';
        }, 100);
      }
      
      // 버튼은 메시지 다음에 나타나기
      if (buttonElement) {
        setTimeout(() => {
          (buttonElement as HTMLElement).style.animation = 'slideInUp 0.3s ease-out forwards';
        }, 300);
      }
    }
  }, [logoutDropdownOpen]);

  const handleUserClick = () => {
    if (userDropdownOpen) {
      closeDropdownWithAnimation(setUserDropdownClosing, setUserDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setUserDropdownOpen(true);
    }
  };

  const handleNotificationClick = () => {
    if (notificationDropdownOpen) {
      closeDropdownWithAnimation(setNotificationDropdownClosing, setNotificationDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setNotificationDropdownOpen(true);
    // 알림 드롭다운이 열릴 때 알림 데이터 새로고침
      refetchNotificationCount();
    }
  };

  const handleSettingsClick = () => {
    if (settingsDropdownOpen) {
      closeDropdownWithAnimation(setSettingsDropdownClosing, setSettingsDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setSettingsDropdownOpen(true);
    }
  };

  const handleDownloadClick = () => {
    if (downloadDropdownOpen) {
      closeDropdownWithAnimation(setDownloadDropdownClosing, setDownloadDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setDownloadDropdownOpen(true);
    }
  };

  const handleInfoClick = () => {
    if (infoDropdownOpen) {
      closeDropdownWithAnimation(setInfoDropdownClosing, setInfoDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setInfoDropdownOpen(true);
    }
  };

  const handleLogoutConfirmClick = () => {
    setLogoutDropdownOpen(false);
    handleLogout();
  };

  const handleDebugClick = () => {
    closeAllDropdownsWithAnimation();
    setDebugDropdownOpen(!debugDropdownOpen);
  };

  const handleAISettingsClick = () => {
    if (aiSettingsDropdownOpen) {
      closeDropdownWithAnimation(setAiSettingsDropdownClosing, setAiSettingsDropdownOpen);
    } else {
      closeAllDropdownsWithAnimation();
      setAiSettingsDropdownOpen(true);
    }
  };

  return (
    <header className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 shadow w-full h-16">
      <div className="w-full h-full px-4">
        <div className="flex items-center whitespace-nowrap h-full">
          <div className="flex items-center mr-6 pt-1" style={{ minWidth: '200px', maxWidth: '300px' }}>
            <img 
              src={logoImage} 
              alt="FMEA Analytics Logo" 
              style={{ height: '60px', width: '230px', objectFit: 'contain' }}
            />
            <span className="sr-only">{title}</span>
          </div>
          
          {/* 탭 영역 - showTabs가 true이고 탭이 있을 때만 표시 */}
          {showTabs && tabs.length > 0 && (
            <div className="flex items-center h-full">
              {tabs.map((tab) => {
                const isDisabled = disabledTabs.includes(tab.id);
                const isActive = currentActiveTab === tab.id && !isDisabled;
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (isDisabled) return;
                      handleTabClick(tab.id);
                    }}
                    disabled={isDisabled}
                    className={`text-sm px-3 w-[120px] transition-colors flex flex-col items-center justify-center flex-shrink-0 h-full relative ${
                      isDisabled
                        ? 'text-gray-500 cursor-not-allowed opacity-50'
                        : isActive
                          ? 'text-white'
                          : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <span className="flex flex-col items-center">
                      <span className="w-5 h-5 mb-1">{tab.icon}</span>
                      <span className="text-xs whitespace-nowrap">{tab.name}</span>
                    </span>
                    {/* 활성 탭 밑줄 */}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white"></div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          
          {/* 헤더 오른쪽 사용자 세션 정보 및 아이콘들 */}
          <div className="flex items-center space-x-4 ml-auto h-full">
            {/* 로그인 페이지일 때: 간단한 로그인 안내만 표시 */}
            {isLoginPage ? (
              <div className="flex items-center space-x-3 text-gray-300">
                <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                  <FiUser className="w-5 h-5" />
                </div>
                <div className="text-sm">
                  <div className="text-gray-400">Please log in</div>
                </div>
              </div>
            ) : (
              /* 일반 페이지일 때: 전체 툴셋 표시 */
              <>
                {/* 유저 정보 드롭다운 컨테이너 */}
                <div className="relative" ref={userDropdownRef}>
                  <button
                    onClick={handleUserClick}
                    className="flex items-center space-x-3 text-gray-300 cursor-pointer px-2 py-1 rounded hover:bg-slate-700 transition"
                  >
                    <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                      <FiUser className="w-5 h-5" />
                    </div>
                    <div className="text-sm text-left">
                      <div className="font-medium leading-tight">
                        {userLoading ? 'Loading...' : (currentUser?.level || 'No user info')}
                      </div>
                      <div className="text-gray-400 leading-tight">
                        {userLoading ? '...' : (currentUser?.username || 'No info')}
                      </div>
                    </div>
                  </button>
                  {/* 드롭다운 메뉴 - 클릭 방식 */}
                  {(userDropdownOpen || userDropdownClosing) && (
                    <div 
                      ref={userDropdownRef}
                      className={`absolute right-0 mt-3 w-48 bg-white rounded-lg shadow-lg z-50 py-2 text-sm text-gray-800 transform origin-top-right border border-gray-200 ${
                        userDropdownClosing ? 'animate-fadeOutScale' : ''
                      }`}
                      style={{
                        animation: userDropdownClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
                      }}
                    >
                      <div className="dropdown-item px-4 py-2 hover:bg-gray-100 cursor-pointer transition-colors">My Info</div>
                    </div>
                  )}
                </div>

                {/* 알림 아이콘 */}
                <div className="relative" ref={notificationRef}>
                  <button 
                    onClick={handleNotificationClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                  >
                    <FiBell className="w-6 h-6" />
                    {/* 알림 배지 - 읽지 않은 알림이 있을 때만 표시 */}
                    {currentUnreadCount > 0 && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                        <span className="text-xs text-white font-medium">
                          {currentUnreadCount > 99 ? '99+' : currentUnreadCount}
                        </span>
                      </div>
                    )}
                  </button>
                  
                  {/* 알림 드롭다운 */}
                  <NotificationDropdown 
                    isOpen={notificationDropdownOpen}
                    onClose={() => setNotificationDropdownOpen(false)}
                    isClosing={notificationDropdownClosing}
                  />
                </div>

                {/* 다운로드 아이콘 */}
                <div className="relative" ref={downloadRef}>
                  <button 
                    onClick={handleDownloadClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                  >
                    <FiDownload className="w-6 h-6" />
                </button>
                  
                  {/* 다운로드 드롭다운 */}
                  <DownloadDropdown 
                    isOpen={downloadDropdownOpen}
                    onClose={() => setDownloadDropdownOpen(false)}
                    isClosing={downloadDropdownClosing}
                  />
                </div>

                {/* 설정 아이콘 */}
                <div className="relative" ref={settingsRef}>
                  <button 
                    onClick={handleSettingsClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                  >
                    <FiSettings className="w-6 h-6" />
                  </button>
                  
                  {/* 설정 드롭다운 */}
                  <SettingsDropdown 
                    isOpen={settingsDropdownOpen}
                    onClose={() => setSettingsDropdownOpen(false)}
                    isClosing={settingsDropdownClosing}
                  />
                </div>

                {/* AI 설정 아이콘 */}
                <div className="relative">
                  <button 
                    onClick={handleAISettingsClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                    title="AI 설정"
                  >
                    <FiCpu className="w-6 h-6" />
                </button>
                  
                  {/* AI 설정 드롭다운 */}
                  <AISettingsDropdown 
                    isOpen={aiSettingsDropdownOpen}
                    onClose={() => setAiSettingsDropdownOpen(false)}
                    isClosing={aiSettingsDropdownClosing}
                  />
                </div>

                {/* 정보 아이콘 */}
                <div className="relative" ref={infoRef}>
                  <button 
                    onClick={handleInfoClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                  >
                    <FiInfo className="w-6 h-6" />
                </button>
                  
                  {/* 정보 드롭다운 */}
                  <InfoDropdown 
                    isOpen={infoDropdownOpen}
                    onClose={() => setInfoDropdownOpen(false)}
                    isClosing={infoDropdownClosing}
                  />
                </div>

                {/* 디버깅 아이콘 */}
                <div className="relative" ref={debugRef}>
                  <button 
                    onClick={handleDebugClick}
                    className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                  >
                    <FiCode className="w-6 h-6" />
                  </button>
                  
                  {/* 디버깅 드롭다운 */}
                  <DebugDropdown 
                    isOpen={debugDropdownOpen}
                    onClose={() => setDebugDropdownOpen(false)}
                    isClosing={debugDropdownClosing}
                  />
                </div>

                {/* 로그아웃 아이콘 */}
                <div className="relative" ref={logoutRef}>
                <button 
                    onClick={() => setLogoutDropdownOpen(!logoutDropdownOpen)}
                  className="w-8 h-8 text-gray-300 hover:text-white transition-colors flex items-center justify-center"
                >
                    <FiLogOut className="w-6 h-6" />
                </button>
                  
                  {/* 로그아웃 확인 드롭다운 */}
                  {(logoutDropdownOpen || logoutDropdownClosing) && (
                    <div 
                      ref={logoutRef}
                      className={`absolute right-0 mt-3 w-48 bg-white rounded-lg shadow-lg z-50 py-3 text-sm text-gray-800 transform origin-top-right border border-gray-200 ${
                        logoutDropdownClosing ? 'animate-fadeOutScale' : ''
                      }`}
                      style={{
                        animation: logoutDropdownClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
                      }}
                    >
                      <div className="logout-message px-4 py-2 text-center text-gray-600 border-b border-gray-100 opacity-0">
                        Are you sure you want to log out?
                      </div>
                      <div 
                        onClick={handleLogoutConfirmClick}
                        className="logout-button px-4 py-2 hover:bg-red-50 cursor-pointer flex items-center justify-center transition-colors text-red-600 font-medium opacity-0"
                      >
                        Logout
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
          
          {actions && (
            <div className="flex items-center space-x-2 ml-4">
              {actions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header; 