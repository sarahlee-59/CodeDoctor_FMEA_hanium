import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // 모든 네트워크 인터페이스에서 접근 허용
    port: 5173,
    allowedHosts: true, // 모든 호스트 허용 (ngrok 포함)
    // 또는 특정 ngrok 도메인만 허용하려면:
    // allowedHosts: ['localhost', '127.0.0.1', '.ngrok-free.app'],
    hmr: {
      // 로컬 개발 환경에서는 기본 설정 사용
      // clientPort: 443, // 이 설정 제거
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React 관련 라이브러리를 별도 청크로 분리
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // ReactFlow 관련 라이브러리를 별도 청크로 분리
          'reactflow-vendor': ['reactflow'],
          // HTML/PDF 관련 라이브러리를 별도 청크로 분리
          'export-vendor': ['html2canvas', 'jspdf', 'jspdf-autotable'],
          // 유틸리티 라이브러리를 별도 청크로 분리
          'utils-vendor': ['papaparse', 'xlsx', 'zustand'],
          // 애니메이션 및 마크다운 라이브러리를 별도 청크로 분리
          'ui-vendor': ['framer-motion', 'react-markdown', 'react-icons', 'react-tabs'],
        },
      },
    },
    // 청크 크기 경고 한도를 1000kB로 증가
    chunkSizeWarningLimit: 1000,
  },
})
