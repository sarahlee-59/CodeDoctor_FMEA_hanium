import React, { type ReactNode } from 'react';
import GlobalToastContainer from '../shared/ui/GlobalToastContainer';
import Header from '../widgets/Header';

interface LayoutProps {
  title: string;
  children: ReactNode;
  headerActions?: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  disabledTabs?: string[];
  showTabs?: boolean;
  isLoginPage?: boolean;
  toolbar?: ReactNode; // 툴바 컴포넌트 (선택적)
  modals?: ReactNode; // 모달 컴포넌트들 (선택적)
  // 🎯 AI 제목 추천 관련 props
  onSuggestTitleForNode?: (nodeId: string) => Promise<{ ok: boolean; message?: string }>;
  onSuggestTitlesForChildren?: (parentId: string) => Promise<void>;
  selectedNodeId?: string | null;
}

const Layout: React.FC<LayoutProps> = ({ 
  title, 
  children, 
  headerActions,
  activeTab,
  onTabChange,
  disabledTabs,
  showTabs = true,
  isLoginPage = false,
  toolbar,
  modals,
  // 🎯 AI 제목 추천 관련 props
  onSuggestTitleForNode,
  onSuggestTitlesForChildren,
  selectedNodeId
}) => {
  return (
    <div className="h-screen bg-slate-900 flex flex-col overflow-x-auto">
      <div className="min-w-[1000px] flex flex-col h-full">
        {}
        <header className="flex-shrink-0">
          <Header 
            title={title} 
            actions={headerActions}
            activeTab={activeTab}
            onTabChange={onTabChange}
            disabledTabs={disabledTabs}
            showTabs={showTabs}
            isLoginPage={isLoginPage}
            onSuggestTitleForNode={onSuggestTitleForNode}
            onSuggestTitlesForChildren={onSuggestTitlesForChildren}
            selectedNodeId={selectedNodeId}
          />
        </header>
        
        {}
        <main className="flex-1 flex flex-col overflow-auto">
          {/* Toolbar 영역 (선택적) - 필요한 만큼만 공간 차지 */}
          {toolbar && (
            <div className="flex-shrink-0">
              {toolbar}
            </div>
          )}
          
          {}
          <div className="flex-1 px-6" style={{ paddingTop: toolbar ? '5rem' : '1rem' }}>
            {children}
          </div>
        </main>
        
        {/* Modals 영역 (선택적) */}
        {modals && (
          <div className="modals-container">
            {modals}
          </div>
        )}
      </div>
      
      {/* 전역 Toast Container */}
      <GlobalToastContainer />
    </div>
  );
};

export default Layout; 