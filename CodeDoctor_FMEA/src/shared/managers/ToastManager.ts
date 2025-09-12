import { useRef } from 'react';
import type { ToastState, ToastType } from '../ui/Toast';

export interface ToastManagerOptions {
  duration?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  autoClose?: boolean;
}

export class ToastManager {
  private toastState: ToastState;
  private timerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  private closeTimerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  private onStateChange?: () => void;
  private options: Required<ToastManagerOptions>;

  constructor(options: ToastManagerOptions = {}) {
    this.toastState = {
      show: false,
      message: '',
      type: 'success',
      isClosing: false
    };

    this.timerRef = { current: null };
    this.closeTimerRef = { current: null };
    
    this.options = {
      duration: options.duration ?? 3000,
      position: options.position ?? 'bottom-right',
      autoClose: options.autoClose ?? true
    };
  }

  initialize(): void {
    // 초기화 로직 (필요시)
  }

  cleanup(): void {
    this.clearTimers();
    this.onStateChange = undefined;
  }

  showToast(message: string, type: ToastType = 'success'): void {
    // 기존 타이머 정리
    this.clearTimers();

    // 이미 토스트가 표시 중인 경우 즉시 변경
    if (this.toastState.show) {
      this.toastState = { ...this.toastState, show: false, isClosing: false };
      this.notifyStateChange();
      
      // 약간의 지연 후 새 토스트 표시
      setTimeout(() => {
        this.toastState = {
          show: true,
          message,
          type,
          isClosing: false
        };
        this.notifyStateChange();
        this.setAutoCloseTimer();
      }, 50);
    } else {
      // 새 토스트 표시
      this.toastState = {
        show: true,
        message,
        type,
        isClosing: false
      };
      this.notifyStateChange();
      this.setAutoCloseTimer();
    }
  }

  closeToast(): void {
    if (!this.toastState.show) return;
    
    // 닫기 애니메이션 시작
    this.toastState = { ...this.toastState, isClosing: true };
    this.notifyStateChange();

    // 애니메이션 완료 후 완전히 숨김
    this.closeTimerRef.current = setTimeout(() => {
      this.toastState = { ...this.toastState, show: false, isClosing: false };
      this.notifyStateChange();
    }, 300); // 애니메이션 시간과 맞춤
  }

  private setAutoCloseTimer(): void {
    if (!this.options.autoClose) return;

    this.timerRef.current = setTimeout(() => {
      this.closeToast();
    }, this.options.duration);
  }

  private clearTimers(): void {
    if (this.timerRef.current) {
      clearTimeout(this.timerRef.current);
      this.timerRef.current = null;
    }
    if (this.closeTimerRef.current) {
      clearTimeout(this.closeTimerRef.current);
      this.closeTimerRef.current = null;
    }
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange();
    }
  }

  // Getters
  getToastState(): ToastState {
    return { ...this.toastState };
  }

  getOptions(): Required<ToastManagerOptions> {
    return { ...this.options };
  }

  // Setters
  setOnStateChange(callback: (() => void) | undefined): void {
    this.onStateChange = callback;
  }

  setOptions(options: Partial<ToastManagerOptions>): void {
    this.options = { ...this.options, ...options };
  }
}

// React Hook for ToastManager
export const useToastManager = (options?: ToastManagerOptions) => {
  const managerRef = useRef<ToastManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new ToastManager(options);
  }
  
  return managerRef.current;
};
