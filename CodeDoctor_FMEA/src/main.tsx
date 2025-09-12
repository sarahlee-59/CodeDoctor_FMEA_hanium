import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from './shared/contexts/ToastContext'
import { migrateStorageIfNeeded } from './entities/risk/api'

import App from './app/index.tsx'
import './index.css'

// 🎯 AI 예측 기능 마이그레이션 실행
migrateStorageIfNeeded();

// MSW 초기화 (개발 환경에서만)
async function enableMocking() {
  if (process.env.NODE_ENV !== 'development') {
    return;
  }

  const { worker } = await import('./mocks/browser');
  return worker.start({
    onUnhandledRequest: 'bypass', // 처리되지 않은 요청은 실제 네트워크로 전달
  });
}

// TanStack Query 클라이언트 설정
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
        <App />
        </ToastProvider>
      </QueryClientProvider>
    </React.StrictMode>,
  )
})
