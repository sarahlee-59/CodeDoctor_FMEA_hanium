import React, { useState } from 'react';
import MotionModal from '../../../../shared/ui/MotionModal';
import type { FlatItem } from '../../../../entities/flatItem';
import { addFlatItem } from '../../../../entities/flatItem';

interface AddFailureModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  riskGroupId: number;
  parentId?: string;
  onSuccess?: (item: FlatItem) => void;
}

const AddFailureModeModal: React.FC<AddFailureModeModalProps> = ({
  isOpen,
  onClose,
  riskGroupId,
  parentId = null,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    potentialFailureModes: '',
    potentialCausesOfFailure: '',
    potentialEffectsOfFailure: '',
    avgO: 1,
    avgS: 1,
    avgD: 1,
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError('실패모드 이름을 입력해주세요.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // FlatItem 생성
      const newItem = addFlatItem(
        riskGroupId,
        parentId,
        formData.name,
        false, // isFolder
        2 // level (Failure Mode)
      );

      // FMEA 데이터 업데이트
      if (formData.potentialFailureModes || 
          formData.potentialCausesOfFailure || 
          formData.potentialEffectsOfFailure ||
          formData.notes) {
        
        const updatedItem = {
          ...newItem,
          fmeaData: {
            potentialFailureModes: formData.potentialFailureModes,
            potentialCausesOfFailure: formData.potentialCausesOfFailure,
            potentialEffectsOfFailure: formData.potentialEffectsOfFailure,
            avgO: formData.avgO,
            avgS: formData.avgS,
            avgD: formData.avgD,
            avgRPN: formData.avgO * formData.avgS * formData.avgD,
            rankNumber: 0,
            notes: formData.notes
          }
        };

        // 실제로는 updateFlatItem을 사용해야 하지만, 여기서는 간단히 처리
        if (onSuccess) {
          onSuccess(updatedItem);
        }
      } else {
        if (onSuccess) {
          onSuccess(newItem);
        }
      }

      // 폼 초기화
      setFormData({
        name: '',
        description: '',
        potentialFailureModes: '',
        potentialCausesOfFailure: '',
        potentialEffectsOfFailure: '',
        avgO: 1,
        avgS: 1,
        avgD: 1,
        notes: ''
      });

      onClose();
    } catch (err) {
      console.error('실패모드 추가 중 오류:', err);
      setError('실패모드 추가 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <MotionModal open={isOpen} onClose={onClose} maxWidth="2xl" mobileSheet>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6 border-b border-slate-600 pb-4">
          <h2 className="text-xl font-semibold text-white">실패모드 추가</h2>
          <button
            className="text-gray-400 hover:text-white transition-colors"
            onClick={onClose}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
        {/* 기본 정보 */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              실패모드 이름 *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="실패모드 이름을 입력하세요"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              설명
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="실패모드에 대한 설명을 입력하세요"
            />
          </div>
        </div>

        {/* FMEA 데이터 */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">FMEA 데이터</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              잠재적 실패모드
            </label>
            <input
              type="text"
              value={formData.potentialFailureModes}
              onChange={(e) => handleInputChange('potentialFailureModes', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="잠재적 실패모드를 입력하세요"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              잠재적 실패 원인
            </label>
            <input
              type="text"
              value={formData.potentialCausesOfFailure}
              onChange={(e) => handleInputChange('potentialCausesOfFailure', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="잠재적 실패 원인을 입력하세요"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              잠재적 실패 효과
            </label>
            <input
              type="text"
              value={formData.potentialEffectsOfFailure}
              onChange={(e) => handleInputChange('potentialEffectsOfFailure', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="잠재적 실패 효과를 입력하세요"
            />
          </div>

          {/* RPN 점수 */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                발생도 (O)
              </label>
              <select
                value={formData.avgO}
                onChange={(e) => handleInputChange('avgO', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(value => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                심각도 (S)
              </label>
              <select
                value={formData.avgS}
                onChange={(e) => handleInputChange('avgS', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(value => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                탐지도 (D)
              </label>
              <select
                value={formData.avgD}
                onChange={(e) => handleInputChange('avgD', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(value => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="text-sm text-gray-600">
              <span className="font-medium">RPN 점수: </span>
              <span className="font-bold text-lg text-blue-600">
                {formData.avgO * formData.avgS * formData.avgD}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              비고
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="추가 비고사항을 입력하세요"
            />
          </div>
        </div>

        {/* 오류 메시지 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* 액션 버튼 */}
        <div className="flex justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? '추가 중...' : '추가'}
          </button>
        </div>
        </form>
      </div>
    </MotionModal>
  );
};

export default AddFailureModeModal;
