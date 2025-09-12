import React, { useEffect, useMemo, useState } from 'react';
import { listDistinctEffectsForRiskGroup } from '../../../entities/fmeaData/api';

interface EffectPickerModalProps {
  isOpen: boolean;
  riskGroupId: number;
  onClose: () => void;
  onAdd: (effect: string) => void;
}

const EffectPickerModal: React.FC<EffectPickerModalProps> = ({ isOpen, riskGroupId, onClose, onAdd }) => {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const list = listDistinctEffectsForRiskGroup(riskGroupId);
    setOptions(list);
    setSelected('');
    setQuery('');
  }, [isOpen, riskGroupId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(opt => opt.toLowerCase().includes(q));
  }, [options, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-xl bg-slate-800 border border-slate-700 rounded-lg shadow-xl">
        <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-slate-100 font-semibold">Select Effect (from FMEA)</h3>
          <button onClick={onClose} className="text-slate-300 hover:text-white">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search effects..."
            className="w-full px-3 py-2 rounded bg-slate-700 text-white border border-slate-600 outline-none focus:ring-2 ring-emerald-500"
          />
          <div className="max-h-64 overflow-auto border border-slate-700 rounded">
            {filtered.length === 0 ? (
              <div className="p-4 text-sm text-slate-400">No effects found.</div>
            ) : (
              <ul className="divide-y divide-slate-700">
                {filtered.map((eff) => (
                  <li key={eff} className={`px-3 py-2 cursor-pointer hover:bg-slate-700 ${selected === eff ? 'bg-slate-700' : ''}`} onClick={() => setSelected(eff)}>
                    <span className="text-slate-200 text-sm">{eff}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="px-4 py-3 border-t border-slate-700 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 text-slate-300 hover:text-white">Cancel</button>
          <button
            onClick={() => { if (selected) onAdd(selected); }}
            disabled={!selected}
            className={`px-4 py-1.5 rounded ${selected ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-600 text-slate-300 cursor-not-allowed'}`}
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
};

export default EffectPickerModal;


