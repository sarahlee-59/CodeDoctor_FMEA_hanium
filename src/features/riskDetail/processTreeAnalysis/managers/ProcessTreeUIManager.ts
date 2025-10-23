import { ToastManager } from '../../../../shared/managers/ToastManager';

export interface ProcessNodeDetailData {
  id: string;
  name: string;
  type: string;
  rpn?: number;
  severity?: number;
  occurrence?: number;
  detection?: number;
  description?: string;
}

export class ProcessTreeUIManager {
  private toastManager: ToastManager;
  // private stateChangeCallback?: () => void;

  constructor() {
    this.toastManager = new ToastManager();
  }

  initialize(): void {
    console.log('ProcessTreeUIManager 초기화');
    this.toastManager.initialize();
  }

  setOnStateChange(_callback: () => void) {
    // this.stateChangeCallback = callback;
  }

  // private notifyStateChange() {
  //   if (this.stateChangeCallback) {
  //     this.stateChangeCallback();
  //   }
  // }

  getToastManager(): ToastManager {
    return this.toastManager;
  }

  handleNodeClick(node: any) {
    if (node.type === 'failure-mode' && node.rpn) {
      this.toastManager.showToast(
        `${node.name}\nRPN: ${node.rpn}\nSeverity: ${node.severity}\nOccurrence: ${node.occurrence}\nDetection: ${node.detection}`,
        'info'
      );
    } else {
      this.toastManager.showToast(`${node.type.replace('-', ' ').toUpperCase()}: ${node.name}`, 'info');
    }
  }

  cleanup() {
    this.toastManager.cleanup();
  }
}


