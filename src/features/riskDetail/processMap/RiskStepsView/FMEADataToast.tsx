import React, { useEffect, useState } from 'react';
import ToastContainer from '../../../../shared/ui/ToastContainer';
import type { TreeViewToastManager } from '../../fmeaTable/managers/TreeViewToastManager';

interface FMEADataToastProps {
  toastManager: TreeViewToastManager;
}

const FMEADataToast: React.FC<FMEADataToastProps> = ({ toastManager }) => {
  const [, forceUpdate] = useState({});
  const triggerRerender = () => forceUpdate({});

  useEffect(() => {
    toastManager.setOnStateChange(triggerRerender);
    return () => {
      toastManager.setOnStateChange(undefined);
    };
  }, [toastManager]);

  const fmeaToast = toastManager.getFMEAToastState();

  return (
    <>
      {/* 🎯 CRUD 성공 토스트 - 공용 ToastContainer 사용 */}
      <ToastContainer 
        toastManager={toastManager.getSharedToastManager()} 
        enableRichFormatting={true}
        className=""
      />

      {/* 🎯 FMEA 토스트 - 도메인 특화 유지 */}
      {fmeaToast.show && fmeaToast.data && (
        <div 
          className={`
            fixed right-4 bg-white border border-gray-300 rounded-lg shadow-lg z-50 w-[600px] max-w-2xl max-h-[80vh] overflow-y-auto
            transition-all duration-300 ease-out bottom-4
          `}
        >
          <div className="p-4">
            {/* 헤더 */}
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-gray-800 text-sm truncate">{fmeaToast.nodeName}</h4>
              <button
                onClick={() => toastManager.closeFMEAToast()}
                className="text-gray-400 hover:text-gray-600 text-lg"
              >
                ×
              </button>
            </div>

            {/* 전체 FMEA 정보 */}
            <div className="space-y-4 text-xs">
              {/* POTENTIAL FAILURE MODES */}
              {fmeaToast.data.potentialFailureModes && (
                <div>
                  <h5 className="font-semibold text-gray-700 mb-2">POTENTIAL FAILURE MODES</h5>
                  <p className="text-gray-600 leading-relaxed">
                    {fmeaToast.data.potentialFailureModes}
                  </p>
                </div>
              )}

              {/* POTENTIAL CAUSES OF FAILURE */}
              {fmeaToast.data.potentialCausesOfFailure && (
                <div>
                  <h5 className="font-semibold text-gray-700 mb-2">POTENTIAL CAUSES OF FAILURE</h5>
                  <p className="text-gray-600 leading-relaxed">
                    {fmeaToast.data.potentialCausesOfFailure}
                  </p>
                </div>
              )}

              {/* POTENTIAL EFFECTS OF FAILURE */}
              {fmeaToast.data.potentialEffectsOfFailure && (
                <div>
                  <h5 className="font-semibold text-gray-700 mb-2">POTENTIAL EFFECTS OF FAILURE</h5>
                  <p className="text-gray-600 leading-relaxed">
                    {fmeaToast.data.potentialEffectsOfFailure}
                  </p>
                </div>
              )}

              {/* AVG 값들과 RANK NUMBER을 한 줄로 */}
              <div className="border-t border-gray-200 pt-1.5">
                <h5 className="font-semibold text-gray-700 mb-1.5 text-xs">SEVERITY RATINGS</h5>
                <div className="grid grid-cols-5 gap-1.5">
                  <div className="text-center bg-gray-50 px-2 py-1.5 rounded text-xs">
                    <div className="text-gray-500 mb-0.5">AVG O</div>
                    <div className="font-semibold text-gray-800">{fmeaToast.data.avgO}</div>
                  </div>
                  <div className="text-center bg-gray-50 px-2 py-1.5 rounded text-xs">
                    <div className="text-gray-500 mb-0.5">AVG S</div>
                    <div className="font-semibold text-gray-800">{fmeaToast.data.avgS}</div>
                  </div>
                  <div className="text-center bg-gray-50 px-2 py-1.5 rounded text-xs">
                    <div className="text-gray-500 mb-0.5">AVG D</div>
                    <div className="font-semibold text-gray-800">{fmeaToast.data.avgD}</div>
                  </div>
                  <div className="text-center bg-blue-50 px-2 py-1.5 rounded text-xs">
                    <div className="text-gray-500 mb-0.5">AVG RPN</div>
                    <div className="font-semibold text-blue-600">{fmeaToast.data.avgRPN}</div>
                  </div>
                  <div className="text-center bg-red-50 px-2 py-1.5 rounded text-xs">
                    <div className="text-gray-500 mb-0.5">RANK</div>
                    <div className="text-sm font-bold text-red-600">{fmeaToast.data.rankNumber}</div>
                  </div>
                </div>
              </div>

              {/* NOTES AND EXAMPLES */}
              {fmeaToast.data.notes && (
                <div className="border-t border-gray-200 pt-3">
                  <h5 className="font-semibold text-gray-700 mb-2">NOTES AND EXAMPLES OF CAUSES AND FAILURES</h5>
                  <p className="text-gray-600 leading-relaxed">
                    {fmeaToast.data.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FMEADataToast;
