import React, { createContext, useContext, useRef, type ReactNode } from 'react';
import { ToastManager } from '../managers/ToastManager';
import type { ToastType } from '../ui/Toast';

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
  closeToast: () => void;
  getToastManager: () => ToastManager;
}

const ToastContext = createContext<ToastContextType | null>(null);

interface ToastProviderProps {
  children: ReactNode;
  options?: {
    duration?: number;
    position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
    autoClose?: boolean;
  };
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ 
  children, 
  options = {} 
}) => {
  const toastManagerRef = useRef<ToastManager | null>(null);
  
  if (!toastManagerRef.current) {
    // 기본 옵션과 사용자 옵션을 병합
    const defaultOptions = {
      duration: 3000,
      position: 'bottom-right' as const,
      autoClose: true
    };
    
    toastManagerRef.current = new ToastManager({
      ...defaultOptions,
      ...options
    });
  }

  const showToast = (message: string, type: ToastType = 'success') => {
    toastManagerRef.current?.showToast(message, type);
  };

  const closeToast = () => {
    toastManagerRef.current?.closeToast();
  };

  const getToastManager = () => {
    return toastManagerRef.current!;
  };

  return (
    <ToastContext.Provider value={{ showToast, closeToast, getToastManager }}>
      {children}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}; 