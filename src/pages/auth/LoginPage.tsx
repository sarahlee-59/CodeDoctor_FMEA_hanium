import React from 'react';
import Layout from '../../app/layout';
import LoginForm from '../../features/auth/ui/LoginForm';
import LoginInfo from '../../features/auth/ui/LoginInfo';

export default function LoginPage() {
  return (
    <Layout
      title="FMEA Risk Analysis"
      activeTab="login"
      disabledTabs={['process-map', 'fmea-table', 'ai-failure-modes', 'fault-tree-analysis', 'report']}
      showTabs={false}
      isLoginPage={true}
    >
      <div className="h-full flex items-center justify-center bg-slate-900">
        <div className="max-w-md w-full space-y-8 p-8 transform -translate-y-[5%] border border-slate-600 rounded-lg bg-slate-800/50 backdrop-blur-sm">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-white">
              CodeDoctor FMEA
            </h2>
          </div>
          <LoginForm />
          <LoginInfo />
        </div>
      </div>
    </Layout>
  );
} 