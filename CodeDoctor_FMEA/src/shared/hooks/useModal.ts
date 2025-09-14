import { useState, useCallback } from 'react';

interface UseModalResult {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * 모달 상태를 관리하는 커스텀 훅
 * @param initialState - 초기 모달 상태 (기본값: false)
 * @returns 모달 상태와 제어 함수들
 */
export const useModal = (initialState = false): UseModalResult => {
  const [isOpen, setIsOpen] = useState(initialState);
  
  const open = useCallback(() => {
    setIsOpen(true);
  }, []);
  
  const close = useCallback(() => {
    setIsOpen(false);
  }, []);
  
  const toggle = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);
  
  return { isOpen, open, close, toggle };
};

export default useModal; 