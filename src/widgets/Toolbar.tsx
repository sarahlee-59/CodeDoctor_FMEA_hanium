import React from 'react';

interface ToolbarProps {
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
  onLevelTagManagement?: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({
  riskName,
  patientsPerYear,
  period,
  currency,
  nextDueDate,
  note,
  updated,
  finalGoal: _finalGoal,
  onBackToList,
  onEditSettings,
  onLevelTagManagement
}) => {
  // 천 단위 구분자로 숫자 포맷팅
  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  return (
    <div
      className="fixed left-0 right-0 top-[64px] z-40 border-b border-slate-600 shadow-sm flex items-center px-4 justify-between bg-slate-600"
      style={{ height: '62px' }}
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-4">
          <span className="text-lg font-semibold text-slate-100">{riskName}</span>
          <span className="text-slate-400 text-xl select-none">|</span>
          <button
            className="text-slate-300 hover:text-slate-100 text-base font-normal bg-transparent border-none p-0 m-0 shadow-none outline-none transition-colors"
            style={{ background: 'none', border: 'none', boxShadow: 'none', borderRadius: 0 }}
            onClick={onBackToList}
          >
            Switch
          </button>
          <span className="text-slate-400 text-xl select-none">|</span>
          <button
            className="text-slate-300 hover:text-slate-100 text-base font-normal bg-transparent border-none p-0 m-0 shadow-none outline-none transition-colors"
            style={{ background: 'none', border: 'none', boxShadow: 'none', borderRadius: 0 }}
            onClick={onEditSettings}
          >
            Settings
          </button>
          <span className="text-slate-400 text-xl select-none">|</span>
          <button
            className="text-slate-300 hover:text-slate-100 text-base font-normal bg-transparent border-none p-0 m-0 shadow-none outline-none transition-colors"
            style={{ background: 'none', border: 'none', boxShadow: 'none', borderRadius: 0 }}
            onClick={onLevelTagManagement}
          >
            Level Tags
          </button>
        </div>
        <div className="flex gap-4 text-slate-300 mt-1" style={{ fontSize: '13px' }}>
          {patientsPerYear !== undefined && <span>Patients/year: <b className="text-slate-100">{formatNumber(patientsPerYear)} people annually</b></span>}
          {period !== undefined && <span>Period: <b className="text-slate-100">{period} yr</b></span>}
          {currency && <span>Currency: <b className="text-slate-100">{currency}</b></span>}
          {nextDueDate && <span>Next due: <b className="text-slate-100">{nextDueDate}</b></span>}
          {note && <span>Note: <b className="text-slate-100">{note}</b></span>}
          {updated && <span>Last updated: <b className="text-slate-100">{updated}</b></span>}
        </div>
      </div>

    </div>
  );
};

export default Toolbar; 