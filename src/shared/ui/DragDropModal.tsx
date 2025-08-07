import React from 'react';
import Button from './Button';
import type { PendingMove } from '../../features/riskDetail/faultTreeAnalysis/managers/TreeViewDragManager';

interface DragDropModalProps {
  isOpen: boolean;
  pendingMove: PendingMove | null;
  onConfirm: () => void;
  onCancel: () => void;
}

const DragDropModal: React.FC<DragDropModalProps> = ({
  isOpen,
  pendingMove,
  onConfirm,
  onCancel
}) => {
  if (!isOpen || !pendingMove) return null;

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
            Confirm Item Movement
          </h3>
        </div>
        
        <div className="mb-6 text-sm text-gray-600">
          <p className="mb-3 text-base">
            Do you want to move <span className="font-medium text-gray-800">"{pendingMove.draggedNodeName}"</span>?
          </p>
          
          {pendingMove.moveType.type === 'order_change' ? (
            // 동일 레벨에서 순서만 변경
            <div className="bg-blue-50 p-4 rounded-md border border-blue-200">
              <p className="text-sm text-blue-800 mb-3">
                📋 <strong>Order Change</strong>
              </p>
              <div className="space-y-2">
                <p className="text-xs text-blue-700">
                  • <strong>Current position:</strong> {pendingMove.moveType.levelDesc}
                  {pendingMove.moveType.parentName && (
                    <span className="text-blue-600"> (inside "{pendingMove.moveType.parentName}")</span>
                  )}
                </p>
                <p className="text-xs text-blue-700">
                  • <strong>New position:</strong> {pendingMove.moveType.moveDescription}
                </p>
              </div>
              <p className="text-xs text-blue-600 mt-3 bg-blue-100 p-2 rounded">
                ⚠️ Only order within the same group will change, and numbers will be automatically renumbered.
              </p>
            </div>
          ) : (
            // 레벨 변경
            <div className="bg-orange-50 p-4 rounded-md border border-orange-200">
              <p className="text-sm text-orange-800 mb-3">
                🔄 <strong>Structure Change</strong>
              </p>
              <div className="space-y-2">
                <p className="text-xs text-orange-700">
                  • <strong>Current position:</strong> {pendingMove.moveType.fromLevelDesc}
                  {pendingMove.moveType.fromParentName && (
                    <span className="text-orange-600"> (inside "{pendingMove.moveType.fromParentName}")</span>
                  )}
                </p>
                <p className="text-xs text-orange-700">
                  • <strong>After move:</strong> {pendingMove.moveType.toLevelDesc}
                  {pendingMove.moveType.toParentName && (
                    <span className="text-orange-600"> (inside "{pendingMove.moveType.toParentName}")</span>
                  )}
                </p>
                <p className="text-xs text-orange-700">
                  • <strong>New position:</strong> {pendingMove.moveType.moveDescription}
                </p>
              </div>
              <p className="text-xs text-orange-600 mt-3 bg-orange-100 p-2 rounded">
                ⚠️ The structure and level of the item will change, and the entire numbering system will be renumbered.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3">
          <Button 
            variant="secondary" 
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={onConfirm}
          >
            Move
          </Button>
        </div>
      </div>
    </div>
  );
};

export default DragDropModal;
