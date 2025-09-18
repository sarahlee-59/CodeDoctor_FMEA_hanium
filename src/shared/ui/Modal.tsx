import type { ReactNode } from 'react';
import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footerContent?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' | 'ultra';
}

interface UpdateConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  originalValue: string;
  newValue: string;
  title?: string;
}

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  itemName: string;
  title?: string;
}

interface CreateConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  itemName: string;
  isCancelMode?: boolean; // 생성 취소 모드인지 여부
  title?: string;
}

const Modal: React.FC<ModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  footerContent,
  size = 'md'
}) => {
  if (!isOpen) return null;

  // 사이즈별 클래스 매핑
  const sizeClasses = {
    sm: 'w-1/3 max-w-sm',
    md: 'w-2/5 max-w-md',
    lg: 'w-3/4 max-w-2xl',
    xl: 'w-11/12 max-w-5xl',
    full: 'w-11/12 max-w-7xl',
    ultra: 'w-11/12 max-w-[90vw]' // 🎯 화면 너비의 90%까지 확장
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className={`bg-slate-800 rounded-lg shadow-xl p-4 ${sizeClasses[size]} relative border border-slate-600`}>
        <div className="flex items-center space-x-2 mb-3 border-b border-slate-600 pb-2">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
        </div>
        
        <div className="py-2">
          {children}
        </div>
        
        {footerContent && (
          <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-600">
            {footerContent}
          </div>
        )}
        
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-white transition-colors"
          onClick={onClose}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

const UpdateConfirmModal: React.FC<UpdateConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
  originalValue,
  newValue,
  title = 'Update Item'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 min-w-[600px]">
        <div className="flex items-center mb-4">
          <div className="bg-yellow-100 p-2 rounded-full mr-3 flex-shrink-0">
            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 19.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
            {title}
          </h3>
        </div>
        
        <div className="mb-6 text-sm text-gray-600">
          <p className="text-base">
            Update{' '}
            <span className="bg-orange-100 text-orange-800 font-bold px-1 rounded text-sm">{originalValue}</span>
            {' '}to{' '}
            <span className="bg-green-100 text-green-800 font-bold px-1 rounded text-sm">{newValue}</span>
            ?
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 text-white bg-blue-500 hover:bg-blue-600 rounded-md transition-colors"
            onClick={onConfirm}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
  itemName,
  title = 'Delete Item'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 min-w-[600px]">
        <div className="flex items-center mb-4">
          <div className="bg-red-100 p-2 rounded-full mr-3 flex-shrink-0">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
            {title}
          </h3>
        </div>
        
        <div className="mb-6 text-sm text-gray-600">
          <p className="text-base">
            Are you sure you want to delete{' '}
            <span className="bg-orange-100 text-orange-800 font-bold px-1 rounded text-sm">{itemName}</span>
            ?
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 text-white bg-red-500 hover:bg-red-600 rounded-md transition-colors"
            onClick={onConfirm}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

const CreateConfirmModal: React.FC<CreateConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
  itemName,
  isCancelMode = false,
  title = 'Create Item'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 min-w-[600px]">
        <div className="flex items-center mb-4">
          <div className="bg-blue-100 p-2 rounded-full mr-3 flex-shrink-0">
            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 whitespace-nowrap">
            {title}
          </h3>
        </div>
        
        <div className="mb-6 text-sm text-gray-600">
          <p className="text-base">
            {isCancelMode ? (
              <>
                Cancel creating{' '}
                <span className="bg-orange-100 text-orange-800 font-bold px-1 rounded text-sm">{itemName}</span>
                ?
              </>
            ) : (
              <>
                Create{' '}
                <span className="bg-green-100 text-green-800 font-bold px-1 rounded text-sm">{itemName}</span>
                ?
              </>
            )}
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 text-white bg-blue-500 hover:bg-blue-600 rounded-md transition-colors"
            onClick={onConfirm}
          >
            {isCancelMode ? 'Delete' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Modal;
export { Modal, CreateConfirmModal, DeleteConfirmModal, UpdateConfirmModal };

