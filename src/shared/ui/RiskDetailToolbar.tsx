import React from 'react';

interface RiskDetailToolbarProps {
  riskName: string;
  patientsPerYear?: number;
  period?: number;
  currency?: string;
  nextDueDate?: string;
  note?: string;
  updated?: string;
  finalGoal?: string;
  onBackToList: () => void;
  onEditSettings: () => void;
}

const RiskDetailToolbar: React.FC<RiskDetailToolbarProps> = ({
  riskName,
  patientsPerYear,
  period,
  currency,
  nextDueDate,
  note,
  updated,
  finalGoal: _finalGoal,
  onBackToList,
  onEditSettings
}) => {
  // 천 단위 구분자로 숫자 포맷팅
  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div
      className="fixed left-0 right-0 top-[42px] z-40 border-b border-gray-200 shadow-sm h-16 flex items-center px-4 justify-between"
      style={{ background: '#edf6ff' }}
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-4">
          <span className="text-lg font-semibold text-gray-800">{riskName}</span>
          <span className="text-gray-400 text-xl select-none">|</span>
          <button
            className="text-gray-500 hover:text-gray-800 text-base font-normal bg-transparent border-none p-0 m-0 shadow-none outline-none"
            style={{ background: 'none', border: 'none', boxShadow: 'none', borderRadius: 0 }}
            onClick={onBackToList}
          >
            Switch
          </button>
        </div>
        <div className="flex gap-4 text-xs text-gray-600 mt-1">
          {patientsPerYear !== undefined && <span>Patients/year: <b>{formatNumber(patientsPerYear)} people annually</b></span>}
          {period !== undefined && <span>Period: <b>{period} yr</b></span>}
          {currency && <span>Currency: <b>{currency}</b></span>}
          {nextDueDate && <span>Next due: <b>{nextDueDate}</b></span>}
          {note && <span>Note: <b>{note}</b></span>}
          {updated && <span>Last updated: <b>{updated}</b></span>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="p-2 text-gray-600 hover:text-gray-800 rounded-full hover:bg-gray-100 transition-colors"
          onClick={onEditSettings}
          title="Step Configuration"
        >
          <span className="text-sm">Step Configuration</span>
        </button>
      </div>
    </div>
  );
};

export default RiskDetailToolbar; 