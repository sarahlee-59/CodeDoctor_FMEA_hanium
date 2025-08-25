import React from 'react';
import { FiDownload, FiPrinter, FiShare2 } from 'react-icons/fi';

interface ReportHeaderProps {
  riskGroupName: string;
  isGeneratingPDF: boolean;
  onGeneratePDF: () => void;
  onPrint: () => void;
}

export default function ReportHeader({
  riskGroupName,
  isGeneratingPDF,
  onGeneratePDF,
  onPrint
}: ReportHeaderProps) {
  return (
    <div className="px-6 pt-4 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">FMEA Analysis Report</h1>
          <p className="text-slate-300">Comprehensive analysis report for {riskGroupName}</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={onGeneratePDF}
            disabled={isGeneratingPDF}
            className={`flex items-center px-4 py-2 rounded-md transition-colors ${
              isGeneratingPDF 
                ? 'bg-gray-500 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700'
            } text-white`}
          >
            {isGeneratingPDF ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Generating...
              </>
            ) : (
              <>
                <FiDownload className="mr-2" />
                Export PDF
              </>
            )}
          </button>
          <button 
            onClick={onPrint}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <FiPrinter className="mr-2" />
            Print
          </button>
          <button className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors">
            <FiShare2 className="mr-2" />
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
