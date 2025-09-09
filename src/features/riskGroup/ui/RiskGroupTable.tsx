import React from 'react';
import type { RiskGroup } from '../../../entities/riskGroup';
import Button from '../../../shared/ui/Button';

interface RiskGroupTableProps {
  risks: RiskGroup[];
  onRiskSelect: (riskGroupId: number) => void;
  onRiskEdit: (risk: RiskGroup) => void;
  onRiskDelete: (riskGroupId: number) => void;
}

const RiskGroupTable: React.FC<RiskGroupTableProps> = ({
  risks,
  onRiskSelect,
  onRiskEdit,
  onRiskDelete
}) => {
  return (
    <div className="overflow-x-auto bg-white rounded shadow">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-gray-100 text-gray-700">
            <th className="px-4 py-2 text-left">Name</th>
            <th className="px-2 py-2 text-center">Total</th>
            <th className="px-2 py-2 text-center">🟢</th>
            <th className="px-2 py-2 text-center">🟡</th>
            <th className="px-2 py-2 text-center">🔴</th>
            <th className="px-2 py-2 text-center">Neff</th>
            <th className="px-2 py-2 text-center">Version</th>
            <th className="px-4 py-2 text-center">Last updated</th>
            <th className="px-2 py-2 text-center">Status</th>
            <th className="px-2 py-2 text-center">Note</th>
            <th className="px-2 py-2 text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {risks.map((risk) => (
            <tr key={risk.id} className="border-b hover:bg-gray-50">
              <td
                className="px-4 py-2 text-blue-700 hover:underline cursor-pointer"
                onClick={() => onRiskSelect(risk.id)}
              >
                {risk.name}
              </td>
              <td className="px-2 py-2 text-center">{risk.total}</td>
              <td className="px-2 py-2 text-center">{risk.green}</td>
              <td className="px-2 py-2 text-center">{risk.yellow}</td>
              <td className="px-2 py-2 text-center">{risk.red}</td>
              <td className="px-2 py-2 text-center">{risk.neff}</td>
              <td className="px-2 py-2 text-center">{risk.version}</td>
              <td className="px-4 py-2 text-center">{risk.updated}</td>
              <td className="px-2 py-2 text-center">{risk.status}</td>
              <td className="px-2 py-2 text-center">{risk.note || '-'}</td>
              <td className="px-2 py-2 text-center flex gap-2 justify-center">
                <button 
                  title="View" 
                  className="text-blue-600 hover:text-blue-800"
                  onClick={() => onRiskSelect(risk.id)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </button>
                <button
                  title="Edit"
                  className="text-gray-600 hover:text-gray-900"
                  onClick={() => onRiskEdit(risk)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button 
                  title="Delete" 
                  className="text-red-500 hover:text-red-700"
                  onClick={() => onRiskDelete(risk.id)}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RiskGroupTable; 