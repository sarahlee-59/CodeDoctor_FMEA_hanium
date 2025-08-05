import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Layout from './layout';
import { loginUser } from '../shared/api/auth';
import { type LoginRequest } from '../shared/api/auth';
import { useUserStore } from '../shared/stores/userStore';
import { type UserProfile } from '../shared/api/user';
import { useToast } from '../shared/contexts/ToastContext';

export default function HomePage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setUser } = useUserStore();
  const { showToast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const loginData: LoginRequest = {
        username,
        password
      };

      const response = await loginUser(loginData);

      if (response.success && response.data) {
        // 🎯 3초 로딩 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // 토큰을 localStorage에 저장
        localStorage.setItem('authToken', response.data.token);
        
        // 사용자 정보를 Zustand store에 저장
        const userProfile: UserProfile = {
          id: response.data.user.id,
          username: response.data.user.username,
          name: response.data.user.name,
          level: response.data.user.role === 'admin' ? 'Admin' : 'User',
          email: response.data.user.username + '@codedoctor.com', // 임시 이메일
          avatar: null,
          lastLogin: new Date().toISOString()
        };
        
        setUser(userProfile);

        // TanStack Query cache에 사용자 정보 저장
        queryClient.setQueryData(['user', 'profile'], userProfile);
        
        // 알림 카운트도 초기화 (로그인 후 알림 확인 가능하도록)
        queryClient.setQueryData(['notifications', 'count'], 0);
        
        // 🎯 로그인 성공 토스트 표시
        showToast('로그인에 성공했습니다!', 'success');
        
        // /riskGroup 페이지로 리다이렉트
        navigate('/riskGroup', { replace: true });
      } else {
        setError(response.message || '로그인에 실패했습니다.');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('로그인 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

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
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-md p-3">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}
          </div>

          <form 
            className="mt-8 space-y-6" 
            onSubmit={handleLogin}
            autoComplete={process.env.NODE_ENV === 'development' ? 'off' : 'on'}
          >
            <div className="space-y-4">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-white">
                  아이디
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-600 rounded-md shadow-sm bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="아이디를 입력하세요"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-white">
                  비밀번호
                </label>
                <input
                  id="password"
                  name="password"
                  type={process.env.NODE_ENV === 'development' ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-slate-600 rounded-md shadow-sm bg-slate-800 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder={process.env.NODE_ENV === 'development' ? '비밀번호를 입력하세요' : '••••••••'}
                  autoComplete={process.env.NODE_ENV === 'development' ? 'off' : 'current-password'}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-600 rounded bg-slate-800"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-300">
                  로그인 상태 유지
                </label>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                    로그인 중...
                  </>
                ) : (
                  '로그인'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
} 