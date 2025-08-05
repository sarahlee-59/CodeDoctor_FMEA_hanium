import React, { useEffect, useState } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';

export interface ToastState {
  show: boolean;
  message: string;
  type: ToastType;
  isClosing: boolean;
}

interface ToastProps {
  toast: ToastState;
  position?: ToastPosition;
  autoClose?: boolean;
  duration?: number;
  onClose?: () => void;
  className?: string;
  enableRichFormatting?: boolean; // 리치 포맷팅 활성화 옵션
}

const Toast: React.FC<ToastProps> = ({
  toast,
  position = 'bottom-right',
  autoClose = true,
  duration = 3000,
  onClose,
  className = '',
  enableRichFormatting = false
}) => {
  // 자동 닫힘 타이머 및 게이지 바 관리
  useEffect(() => {
    if (!toast.show || !autoClose || toast.isClosing) {
      return;
    }

    const timer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [toast.show, toast.isClosing, autoClose, duration, onClose]);

  if (!toast.show) return null;

  // 포지션 클래스 매핑
  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'top-center': 'top-4 left-1/2 transform -translate-x-1/2',
    'bottom-center': 'bottom-4 left-1/2 transform -translate-x-1/2'
  };

  // 타입별 아이콘 및 색상
  const getTypeStyles = () => {
    switch (toast.type) {
      case 'success':
        return {
          bgColor: 'bg-green-300',
          progressColor: 'bg-green-500',
          icon: (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
          )
        };
      case 'error':
        return {
          bgColor: 'bg-red-300',
          progressColor: 'bg-red-500',
          icon: (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
            </svg>
          )
        };
      case 'warning':
        return {
          bgColor: 'bg-yellow-300',
          progressColor: 'bg-yellow-500',
          icon: (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          )
        };
      case 'info':
        return {
          bgColor: 'bg-blue-300',
          progressColor: 'bg-blue-500',
          icon: (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )
        };
      default:
        return {
          bgColor: 'bg-gray-300',
          progressColor: 'bg-gray-500',
          icon: null
        };
    }
  };

  const { bgColor, progressColor, icon } = getTypeStyles();

  // 리치 포맷팅 함수 (기존 TreeToasts 로직)
  const renderRichMessage = () => {
    const message = toast.message;

    // 화살표가 있는 변경 메시지 처리
    if (message.includes('→')) {
      const changePattern = /^(.*?):\s*(.+?)\s*→\s*(.+)$/;
      const changeMatch = message.match(changePattern);
      
      if (changeMatch) {
        const [, prefix, oldName, newName] = changeMatch;
        const truncatedOldName = oldName.length > 20 ? oldName.substring(0, 20) + '...' : oldName;
        const truncatedNewName = newName.length > 20 ? newName.substring(0, 20) + '...' : newName;
        
        return (
          <div className="text-sm text-gray-700 flex items-center space-x-2">
            <span className="text-gray-600">{prefix}:</span>
            <div className="flex items-center space-x-1">
              <span className="inline-flex items-center px-2 py-1 bg-gray-50 text-gray-700 rounded text-xs font-semibold border border-gray-200"
                    title={oldName}>
                {truncatedOldName}
              </span>
              <span className="text-gray-400 font-bold">→</span>
              <span className="inline-flex items-center px-2 py-1 bg-green-50 text-green-700 rounded text-xs font-semibold border border-green-200"
                    title={newName}>
                {truncatedNewName}
              </span>
            </div>
          </div>
        );
      }
    }

    // 다른 패턴들 처리
    const patterns = [
      {
        regex: /^(.*Added):\s*(.+)$/,
        color: 'bg-green-50 text-green-700 border-green-200'
      },
      {
        regex: /^(.*deleted):\s*(.+)$/,
        color: 'bg-red-50 text-red-700 border-red-200'
      },
      {
        regex: /^(.*completed):\s*(.+)$/,
        color: 'bg-blue-50 text-blue-700 border-blue-200'
      }
    ];

    for (const pattern of patterns) {
      const match = message.match(pattern.regex);
      if (match) {
        const [, prefix, itemName] = match;
        const truncatedName = itemName.length > 40 ? itemName.substring(0, 40) + '...' : itemName;
        return (
          <>
            <span className="text-sm text-gray-700">{prefix}: </span>
            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold border ${pattern.color}`}
                  title={itemName}>
              {truncatedName}
            </span>
          </>
        );
      }
    }

    // 기본 메시지
    return <span className="text-sm text-gray-700">{message}</span>;
  };

  return (
    <div className={`
      fixed ${positionClasses[position]} z-[60] max-w-[90vw] sm:max-w-[50vw] lg:max-w-[33vw] 
      rounded-md shadow-lg bg-white border border-gray-200
      transform transition-all duration-300 ease-out
      ${toast.isClosing ? 'animate-slideOutDown' : 'animate-slideInUp'}
      ${className}
      overflow-hidden
    `}>
      <div className="flex items-center px-4 py-3">
        {/* 아이콘 */}
        <div className={`
          flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mr-3
          ${bgColor}
        `}>
          {icon}
        </div>

        {/* 메시지 영역 */}
        <div className="flex-1 mr-3">
          <div className="truncate" title={toast.message}>
            {enableRichFormatting ? renderRichMessage() : (
              <span className="text-sm text-gray-700">{toast.message}</span>
            )}
          </div>
        </div>

        {/* 닫기 버튼 */}
        {onClose && (
          <button
            onClick={onClose}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* 게이지 바 */}
      {autoClose && (
        <div className="w-full h-1 bg-gray-200 overflow-hidden">
          <div 
            className={`h-full ${progressColor} animate-progress`}
            style={{ 
              animationDuration: `${duration}ms`,
              animationFillMode: 'forwards'
            }}
          />
        </div>
      )}
    </div>
  );
};

export default Toast;
