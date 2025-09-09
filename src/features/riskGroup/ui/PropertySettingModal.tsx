import React, { useState, useEffect } from 'react';
import Modal from '../../../shared/ui/Modal';
import Button from '../../../shared/ui/Button';
import type { RiskGroup } from '../../../entities/riskGroup';

interface FormData {
  name: string;
  description: string;
  patientsPerYear: number;
  period: number;
  currency: string;
  nextDueDate: string;
  note: string;
  finalGoal: string;
  version: number;
}

interface PropertySettingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FormData) => void;
  initialData?: Partial<RiskGroup>;
  isImported?: boolean;
  isNew?: boolean;
}

const ErrorMessage = ({ field, errors, touched }: { field: string, errors: Record<string, string>, touched: Record<string, boolean> }) => {
  if (touched[field] && errors[field]) {
    return <p className="text-red-500 text-xs mt-1">{errors[field]}</p>;
  }
  return null;
};

// 통화 옵션 정의
const CURRENCY_OPTIONS = [
  { value: '$', label: '$ (USD)', icon: '$' },
  { value: '€', label: '€ (EUR)', icon: '€' },
  { value: '₩', label: '₩ (KRW)', icon: '₩' },
  { value: '¥', label: '¥ (JPY)', icon: '¥' },
  { value: '£', label: '£ (GBP)', icon: '£' },
  { value: '₹', label: '₹ (INR)', icon: '₹' },
  { value: 'C$', label: 'C$ (CAD)', icon: 'C$' },
  { value: 'A$', label: 'A$ (AUD)', icon: 'A$' }
];

const PropertySettingModal: React.FC<PropertySettingModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  isImported = false,
  isNew = false
}) => {
  const [formData, setFormData] = useState<FormData | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [formattedPatients, setFormattedPatients] = useState<string>('');

  useEffect(() => {
    if (initialData) {
      let dataToSet = { ...initialData } as FormData;

      if (isImported || isNew) {
        // Import Risk 또는 Add Risk 시 기본값 설정
        if (!dataToSet.currency) {
          dataToSet.currency = '$';
        }
        if (dataToSet.period === undefined || dataToSet.period === null || dataToSet.period < 1) {
          dataToSet.period = 1;
        }
        // patientsPerYear 기본값 1로 설정
        if (dataToSet.patientsPerYear === undefined || dataToSet.patientsPerYear === null || dataToSet.patientsPerYear < 1) {
          dataToSet.patientsPerYear = 1;
          setFormattedPatients('1');
        } else {
          setFormattedPatients(dataToSet.patientsPerYear.toLocaleString());
        }
        // finalGoal 기본값 설정
        if (!dataToSet.finalGoal) {
          dataToSet.finalGoal = 'Successful Treatment';
        }
        // description 기본값 설정
        if (!dataToSet.description) {
          dataToSet.description = '';
        }
        // note 기본값 설정
        if (!dataToSet.note) {
          dataToSet.note = '';
        }
        // version 기본값 설정
        if (dataToSet.version === undefined || dataToSet.version === null) {
          dataToSet.version = 1;
        }
      } else {
        // 일반 편집 시
        if (dataToSet.patientsPerYear !== undefined && dataToSet.patientsPerYear !== null && dataToSet.patientsPerYear >= 1) {
          setFormattedPatients(dataToSet.patientsPerYear.toLocaleString());
        } else {
          setFormattedPatients('');
        }
      }
      
      setFormData(dataToSet);

      // 폼 초기화 시 에러와 터치 상태 초기화
      setErrors({});
      setTouched({});
    }
  }, [initialData, isImported, isNew]);

  if (!isOpen || !formData) return null;

  // 모드에 따라 UI 다르게 표시
  const isCreateMode = isImported || isNew;

  // 필드 변경 핸들러
  const handleChange = (field: string, value: any) => {
    setFormData(prev => prev ? { ...prev, [field]: value } : null);
  };

  // 환자 수 필드 변경 핸들러 (천단위 콤마 처리, 최대값 및 자연수 제한)
  const handlePatientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '') {
      handleChange('patientsPerYear', 0);
      setFormattedPatients('');
    } else {
      const numericValue = parseInt(value.replace(/,/g, ''), 10);
      if (!isNaN(numericValue) && numericValue >= 0 && numericValue <= 100000 && Number.isInteger(numericValue)) {
        handleChange('patientsPerYear', numericValue);
        setFormattedPatients(numericValue.toLocaleString());
      }
    }
  };

  // Period 필드 변경 핸들러 (최대값 및 자연수 제한)
  const handlePeriodChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 1 && value <= 100000 && Number.isInteger(value)) {
      handleChange('period', value);
    } else if (e.target.value === '') {
      handleChange('period', '');
    }
  };

  // 필드 유효성 검증
  const validateField = (field: string, value: any): string => {
    switch (field) {
      case 'name':
        return value?.trim() ? '' : 'Name is required';
      case 'patientsPerYear':
        if (!value || value <= 0) return 'Patients per year must be at least 1';
        if (value > 100000) return 'Patients per year cannot exceed 100,000';
        if (!Number.isInteger(value)) return 'Patients per year must be a whole number';
        return '';
      case 'period':
        if (!value || value <= 0) return 'Period must be at least 1 year';
        if (value > 100000) return 'Period cannot exceed 100,000 years';
        if (!Number.isInteger(value)) return 'Period must be a whole number';
        return '';
      case 'finalGoal':
        return value?.trim() ? '' : 'Final Goal is required';
      default:
        return '';
    }
  };

  // 필드 포커스 아웃 핸들러 (유효성 검증)
  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    
    const value = formData?.[field as keyof FormData];
    const error = validateField(field, value);
    
    setErrors(prev => ({
      ...prev,
      [field]: error
    }));
  };

  // 폼 제출 핸들러
  const handleSubmit = () => {
    // 모든 필수 필드 검증
    const requiredFields = ['name', 'patientsPerYear', 'period', 'finalGoal'];
    const newTouched: Record<string, boolean> = {};
    const newErrors: Record<string, string> = {};
    let isValid = true;

    requiredFields.forEach(field => {
      newTouched[field] = true;
      const value = formData?.[field as keyof FormData];
      const error = validateField(field, value);
      
      if (error) {
        isValid = false;
        newErrors[field] = error;
      }
    });

    setTouched(prev => ({ ...prev, ...newTouched }));
    setErrors(prev => ({ ...prev, ...newErrors }));

    if (isValid && formData) {
      onSave(formData);
    }
  };

  const title = isImported 
    ? "Import Risk Group - Property Settings" 
    : isNew 
      ? "New Risk Group - Property Settings" 
      : "Risk Analysis Property Setting";

  const getIcon = () => {
    if (isCreateMode) {
      // Add Risk 또는 Import Risk 모드일 때 Plus 아이콘
      return (
        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
        </svg>
      );
    }
    
    // Setting 모드일 때 톱니바퀴 아이콘
    return (
      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
      </svg>
    );
  };

  const renderFooter = () => (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={handleSubmit}
      >
        Save
      </Button>
      {!isCreateMode && formData?.updated && (
        <span className="text-xs text-gray-500">
          Last updated: {formData.updated}
        </span>
      )}
    </>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        footerContent={renderFooter()}
      >
        <div className="space-y-4">
          {/* Import 모드일 때 안내 메시지 */}
          {isImported && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
              <div className="flex items-center">
                <svg className="w-4 h-4 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <p className="text-sm text-blue-700">
                  파일을 Import하기 전에 Risk Group의 속성을 설정해주세요. 설정한 이름이 Risk Group의 제목으로 사용됩니다.
                </p>
              </div>
            </div>
          )}
          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Risk analysis name *
            </label>
            <input
              className={`border rounded px-2 py-1 text-sm ${
                touched.name && errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
              value={formData.name || ''}
              onChange={e => handleChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              required
            />
            <ErrorMessage field="name" errors={errors} touched={touched} />
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Description
            </label>
            <textarea
              className={`border rounded px-2 py-1 text-sm ${
                touched.description && errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              value={formData.description || ''}
              onChange={e => handleChange('description', e.target.value)}
              onBlur={() => handleBlur('description')}
              placeholder="Risk Group에 대한 설명을 입력하세요"
              rows={3}
            />
            <ErrorMessage field="description" errors={errors} touched={touched} />
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Final Goal *
            </label>
            <input
              className={`border rounded px-2 py-1 text-sm ${
                touched.finalGoal && errors.finalGoal ? 'border-red-500' : 'border-gray-300'
              }`}
              value={formData.finalGoal || ''}
              onChange={e => handleChange('finalGoal', e.target.value)}
              onBlur={() => handleBlur('finalGoal')}
              placeholder="e.g., Successful Treatment, Patient Safety"
              required
            />
            <ErrorMessage field="finalGoal" errors={errors} touched={touched} />
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Patients per year *
            </label>
            <div className="relative">
              <input
                type="number"
                className={`border rounded px-2 py-1 text-sm w-32 ${
                  touched.patientsPerYear && errors.patientsPerYear ? 'border-red-500' : 'border-gray-300'
                }`}
                value={formData?.patientsPerYear || ''}
                onChange={handlePatientChange}
                onBlur={() => handleBlur('patientsPerYear')}
                required
                min={1}
                max={100000}
                step={1}
                placeholder="1 - 99,999"
              />
            </div>
            <ErrorMessage field="patientsPerYear" errors={errors} touched={touched} />
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Period for cost calculation (years) *
            </label>
            <div className="relative">
              <input
                type="number"
                className={`border rounded px-2 py-1 text-sm w-32 ${
                  touched.period && errors.period ? 'border-red-500' : 'border-gray-300'
                }`}
                value={formData?.period || ''}
                onChange={handlePeriodChange}
                onBlur={() => handleBlur('period')}
                required
                min={1}
                max={100000}
                step={1}
                placeholder="1 - 99,999"
              />
            </div>
            <ErrorMessage field="period" errors={errors} touched={touched} />
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Currency
            </label>
            <select
              className="border border-gray-300 rounded px-2 py-1 text-sm w-32"
              value={formData?.currency || '$'}
              onChange={e => handleChange('currency', e.target.value)}
            >
              {CURRENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Next due date
            </label>
            <div className="relative w-40">
              <input
                type="date"
                className="border border-gray-300 rounded px-2 py-1 text-sm w-full"
                value={formData?.nextDueDate ? formData.nextDueDate.substring(0, 10) : ''}
                onChange={e => handleChange('nextDueDate', e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col">
            <label className="text-gray-600 text-sm mb-1">
              Version note
            </label>
            <textarea
              className="border border-gray-300 rounded px-2 py-1 text-sm"
              value={formData?.note || ''}
              onChange={e => handleChange('note', e.target.value)}
              rows={2}
            />
          </div>

          <div className="text-gray-500 text-xs mt-2">
            * Required
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PropertySettingModal; 