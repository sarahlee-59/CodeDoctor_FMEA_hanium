import React, { useState } from 'react';

interface DBAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: any;
  onAdd: (data: any) => void;
}

const DBAddModal: React.FC<DBAddModalProps> = ({
  isOpen,
  onClose,
  data,
  onAdd
}) => {
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    try {
      setIsAdding(true);
      await onAdd(data);
    } catch (error) {
      console.error('데이터베이스 추가 중 오류:', error);
    } finally {
      setIsAdding(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              📥 데이터베이스에 추가
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-4">
            <p className="text-gray-600 mb-2">
              다음 데이터를 데이터베이스에 추가하시겠습니까?
            </p>
            
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
              <h3 className="font-medium text-gray-900 mb-2">
                {data.step || data.majorProcesses || 'AI Generated Step'}
              </h3>
              
              {data.failureModes && Array.isArray(data.failureModes) && (
                <div className="text-sm text-gray-600">
                  <p>실패모드: {data.failureModes.length}개</p>
                  <ul className="mt-1 space-y-1">
                    {data.failureModes.slice(0, 3).map((mode: any, index: number) => (
                      <li key={index} className="text-xs">
                        • {mode.failureMode || 'N/A'}
                      </li>
                    ))}
                    {data.failureModes.length > 3 && (
                      <li className="text-xs text-gray-500">
                        ... 외 {data.failureModes.length - 3}개
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
            <div className="flex items-start gap-2">
              <span className="text-yellow-600">⚠️</span>
              <div className="text-sm text-yellow-700">
                <p className="font-medium">주의사항</p>
                <p>추가된 데이터는 수정하거나 삭제할 수 있습니다.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4">
          <div className="flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleAdd}
              disabled={isAdding}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAdding ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                  추가 중...
                </div>
              ) : (
                '추가'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DBAddModal;
