import React from 'react';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';

interface ReportSectionProps {
  title: string;
  icon: React.ReactNode;
  iconColor: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  dataSection?: string;
}

export default function ReportSection({
  title,
  icon,
  iconColor,
  isExpanded,
  onToggle,
  children,
  dataSection
}: ReportSectionProps) {
  return (
    <div className="bg-slate-800 rounded-lg p-6 mb-6 border border-slate-700" data-section={dataSection}>
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={onToggle}
      >
        <h2 className="text-xl font-semibold text-white flex items-center">
          <span className={`mr-2 ${iconColor}`}>
            {icon}
          </span>
          {title}
        </h2>
        {isExpanded ? <FiChevronUp className="text-slate-400" /> : <FiChevronDown className="text-slate-400" />}
      </div>
      
      {isExpanded && (
        <div className="mt-4">
          {children}
        </div>
      )}
    </div>
  );
}
