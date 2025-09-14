import { ToastManager } from '../../../../shared/managers/ToastManager';

export interface NodeDetailData {
  id: string;
  name: string;
  type: string;
  rpn?: number;
  severity?: number;
  occurrence?: number;
  detection?: number;
  description?: string;
}

export class FaultTreeUIManager {
  private toastManager: ToastManager;
  private stateChangeCallback?: () => void;

  constructor() {
    this.toastManager = new ToastManager();
  }

  initialize(): void {
    console.log('FaultTreeUIManager 초기화');
    this.toastManager.initialize();
  }

  // 상태 변경 콜백 설정
  setOnStateChange(callback: () => void) {
    this.stateChangeCallback = callback;
  }

  // 상태 변경 알림
  private notifyStateChange() {
    if (this.stateChangeCallback) {
      this.stateChangeCallback();
    }
  }

  // 토스트 매니저 반환
  getToastManager(): ToastManager {
    return this.toastManager;
  }

  // 노드 클릭 처리
  handleNodeClick(node: any) {
    if (node.type === 'failure-mode' && node.rpn) {
      // Failure Mode인 경우 상세 정보 토스트 표시
      this.toastManager.showToast(
        `${node.name}\nRPN: ${node.rpn}\nSeverity: ${node.severity}\nOccurrence: ${node.occurrence}\nDetection: ${node.detection}`, 
        'info'
      );
    } else {
      // 다른 노드 타입인 경우 간단한 정보 토스트
      this.toastManager.showToast(`${node.type.replace('-', ' ').toUpperCase()}: ${node.name}`, 'info');
    }
  }

  // 정리
  cleanup() {
    this.toastManager.cleanup();
  }
} 