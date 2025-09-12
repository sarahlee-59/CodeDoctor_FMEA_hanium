import React, { useEffect, useState } from 'react';
import type { ToastManager } from '../managers/ToastManager';
import Toast from './Toast';

interface ToastContainerProps {
  toastManager: ToastManager;
  enableRichFormatting?: boolean;
  className?: string;
}

const ToastContainer: React.FC<ToastContainerProps> = ({
  toastManager,
  enableRichFormatting = false,
  className = ''
}) => {
  const [, forceUpdate] = useState({});
  const triggerRerender = () => forceUpdate({});

  useEffect(() => {
    toastManager.initialize();
    toastManager.setOnStateChange(triggerRerender);
    return () => {
      toastManager.cleanup();
    };
  }, [toastManager]);

  const toastState = toastManager.getToastState();
  const options = toastManager.getOptions();

  return (
    <Toast
      toast={toastState}
      position={options.position}
      autoClose={options.autoClose}
      duration={options.duration}
      onClose={() => toastManager.closeToast()}
      className={className}
      enableRichFormatting={enableRichFormatting}
    />
  );
};

export default ToastContainer;
