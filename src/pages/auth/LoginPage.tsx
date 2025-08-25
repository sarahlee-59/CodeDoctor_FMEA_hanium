import React from 'react';
import Layout from '../../app/layout';
import LoginForm from '../../features/auth/ui/LoginForm';
import bgImage from '../../assets/bg4.png';

export default function LoginPage() {
  return (
    <Layout
      title="FMEA Risk Analysis"
      activeTab="login"
      disabledTabs={['process-map', 'fmea-table', 'ai-failure-modes', 'fault-tree-analysis', 'report']}
      showTabs={false}
      isLoginPage={true}
    >
      <div 
        className="h-full flex items-center justify-center relative"
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* 어두운 오버레이 (30%) */}
        <div 
          className="absolute inset-0 bg-black opacity-30 pointer-events-none"
          style={{ zIndex: 0 }}
        />
        
        <div className="max-w-md w-full space-y-8 p-8 transform -translate-y-[5%] border border-slate-600 rounded-lg bg-slate-800/50 backdrop-blur-sm relative" style={{ zIndex: 1 }}>
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white">
              CodeDoctor FMEA
            </h2>
          </div>
          <LoginForm />
        </div>
      </div>
    </Layout>
  );
} 