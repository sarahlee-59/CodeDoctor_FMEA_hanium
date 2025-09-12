import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface MotionModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: 'sm'|'md'|'lg'|'xl'|'2xl'|'3xl'|'4xl';
  // 모바일에서 바텀시트처럼 보이게
  mobileSheet?: boolean;
  // 배경 클릭으로 닫기 허용
  closeOnBackdrop?: boolean;
}

const MAX_W_CLASS: Record<NonNullable<MotionModalProps['maxWidth']>, string> = {
  sm:'max-w-sm', md:'max-w-md', lg:'max-w-lg', xl:'max-w-xl',
  '2xl':'max-w-2xl', '3xl':'max-w-3xl', '4xl':'max-w-4xl'
};

const MotionModal: React.FC<MotionModalProps> = ({
  open,
  onClose,
  children,
  maxWidth = '4xl',
  mobileSheet = true,
  closeOnBackdrop = true
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => closeOnBackdrop && onClose()}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Panel wrapper (centering on md+, bottom-sheet on mobile) */}
          <div className={`absolute inset-x-0 ${mobileSheet ? 'bottom-0 md:inset-y-0 md:grid md:place-items-center' : 'inset-y-0 grid place-items-center'}`}>
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              // 모바일: 아래서 위로 / 데스크탑: 살짝 줌 팝
              initial={{ y: mobileSheet ? 40 : 0, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: mobileSheet ? 40 : 0, scale: 0.98, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28, mass: 0.7 }}
              className={`
                w-full ${MAX_W_CLASS[maxWidth]}
                md:rounded-xl ${mobileSheet ? 'rounded-t-xl md:rounded-xl' : 'rounded-xl'}
                bg-slate-800 border border-slate-700 shadow-2xl
                md:mx-4 overflow-hidden
              `}
              onClick={(e) => e.stopPropagation()}
            >
              {children}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MotionModal;



