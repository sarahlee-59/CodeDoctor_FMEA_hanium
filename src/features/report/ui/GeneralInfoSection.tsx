import React from 'react';
import { FiUser, FiCalendar } from 'react-icons/fi';
import type { RiskGroup } from '../../../entities/riskGroup';

interface GeneralInfoSectionProps {
  riskGroup: RiskGroup;
}

export default function GeneralInfoSection({ riskGroup }: GeneralInfoSectionProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div className="flex items-center">
          <FiUser className="w-5 h-5 text-blue-400 mr-3" />
          <div>
            <p className="text-sm text-slate-400">Risk Name</p>
            <p className="text-white font-medium">{riskGroup.name}</p>
          </div>
        </div>
        <div className="flex items-center">
          <FiCalendar className="w-5 h-5 text-green-400 mr-3" />
          <div>
            <p className="text-sm text-slate-400">Created Date</p>
            <p className="text-white font-medium">N/A</p>
          </div>
        </div>
        <div className="flex items-center">
          <FiCalendar className="w-5 h-5 text-yellow-400 mr-3" />
          <div>
            <p className="text-sm text-slate-400">Last Updated</p>
            <p className="text-white font-medium">{riskGroup.updatedAt || 'N/A'}</p>
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <p className="text-sm text-slate-400">Patients Per Year</p>
          <p className="text-white font-medium">1000 patients</p>
        </div>
        <div>
          <p className="text-sm text-slate-400">Analysis Period</p>
          <p className="text-white font-medium">1 years</p>
        </div>
        <div>
          <p className="text-sm text-slate-400">Currency</p>
          <p className="text-white font-medium">$</p>
        </div>
        {riskGroup.description && (
          <div>
            <p className="text-sm text-slate-400">Note</p>
            <p className="text-white font-medium">{riskGroup.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
