import React, { useEffect } from 'react';
import { useToast } from '../contexts/ToastContext';
import ToastContainer from './ToastContainer';

const GlobalToastContainer: React.FC = () => {
  const { getToastManager } = useToast();
  const toastManager = getToastManager();

  useEffect(() => {
    // 컴포넌트 마운트 시 초기화
    toastManager.initialize();
    
    return () => {
      // 컴포넌트 언마운트 시 정리
      toastManager.cleanup();
    };
  }, [toastManager]);

  return (
    <ToastContainer 
      toastManager={toastManager}
      enableRichFormatting={true}
    />
  );
};

export default GlobalToastContainer; 