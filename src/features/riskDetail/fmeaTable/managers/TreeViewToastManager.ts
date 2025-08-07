import { ToastManager } from '../../../../shared/managers/ToastManager';
import { TOAST_MESSAGES, type ToastType } from '../../../../shared/utils/toastMessages';
import type { BaseManager } from '../../_types/types';
import { useRef } from 'react';

// 기존 인터페이스 유지 (호환성)
export interface ToastState {
  show: boolean;
  message: string;
  type: ToastType;
  isClosing: boolean;
}

export interface FMEAData {
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  avgRPN: number;
  rankNumber: number;
  notes: string;
}

export interface FMEAToastState {
  data: FMEAData | null;
  nodeName: string;
  nodeId: string;
  show: boolean;
}

export class TreeViewToastManager implements BaseManager {
  private toastManager: ToastManager; // 공용 ToastManager 사용
  private fmeaToastState: FMEAToastState;
  private onStateChange?: () => void;

  constructor() {
    // 공용 ToastManager 초기화 (리치 포맷팅 활성화)
    this.toastManager = new ToastManager({
      duration: 3000,
      position: 'bottom-right',
      autoClose: true
    });

    this.fmeaToastState = {
      data: null,
      nodeName: '',
      nodeId: '',
      show: false
    };
  }

  initialize(): void {
    console.log('TreeViewToastManager 초기화');
    this.toastManager.initialize();
    this.toastManager.setOnStateChange(() => {
      if (this.onStateChange) {
        this.onStateChange();
      }
    });
  }

  cleanup(): void {
    console.log('TreeViewToastManager 정리');
    this.toastManager.cleanup();
    this.onStateChange = undefined;
  }

  /**
   * 성공 토스트 표시 (공용 ToastManager 사용)
   */
  showSuccessToast(message: string, type: ToastType = 'success'): void {
    console.log(`📢 토스트 표시 요청: [${type}] ${message}`);
    this.toastManager.showToast(message, type);
  }

  /**
   * 성공 토스트 닫기
   */
  closeSuccessToast(): void {
    this.toastManager.closeToast();
  }

  /**
   * FMEA 토스트 표시
   */
  showFMEAToast(fmeaData: FMEAData, nodeName: string, nodeId: string): void {
    console.log('📋 FMEA 토스트 표시:', { nodeName, nodeId });
    
    this.fmeaToastState = {
      data: fmeaData,
      nodeName,
      nodeId,
      show: true
    };
    
    this.notifyStateChange();
  }

  /**
   * FMEA 토스트 닫기
   */
  closeFMEAToast(): void {
    console.log('📋 FMEA 토스트 닫기');
    
    this.fmeaToastState = {
      ...this.fmeaToastState,
      show: false
    };
    
    this.notifyStateChange();
  }

  /**
   * 상태 변경 알림
   */
  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange();
    }
  }

  // Getter 메서드들
  getSuccessToastState(): ToastState {
    const sharedState = this.toastManager.getToastState();
    return {
      show: sharedState.show,
      message: sharedState.message,
      type: sharedState.type,
      isClosing: sharedState.isClosing
    };
  }

  getFMEAToastState(): FMEAToastState {
    return { ...this.fmeaToastState };
  }

  getSharedToastManager(): ToastManager {
    return this.toastManager;
  }

  // Setter 메서드들
  setOnStateChange(onStateChange: (() => void) | undefined): void {
    this.onStateChange = onStateChange;
  }
}

// Hook for using TreeViewToastManager
export function useTreeViewToastManager(): [TreeViewToastManager] {
  const managerRef = useRef<TreeViewToastManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new TreeViewToastManager();
  }
  
  return [managerRef.current];
}
