
import Layout from '../../app/layout';
import LoginForm from '../../features/auth/ui/LoginForm';
import bg4Image from '../../assets/bg4.png';

export default function LoginPage() {
  return (
    <Layout
      title="FMEA Risk Analysis"
      activeTab="login"
              disabledTabs={['process-map', 'fmea-table', 'ai-failure-modes', 'fault-tree-analysis']}
      showTabs={false}
      isLoginPage={true}
    >
      <div 
        className="h-full flex items-center justify-center bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bg4Image})` }}
      >
        <div className="max-w-md w-full space-y-8 p-8 transform -translate-y-[5%] border border-slate-600 rounded-lg bg-slate-800/50 backdrop-blur-sm">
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