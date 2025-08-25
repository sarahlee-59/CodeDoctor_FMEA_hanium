import React from 'react';

// This component is now a simple UI component that can be used by pages
// The main logic is handled in pages/report/ReportPage.tsx
export default function ReportPage() {
  return (
    <div className="p-6 text-center">
      <p className="text-slate-400">This component is now used by pages/report/ReportPage.tsx</p>
      <p className="text-slate-500 text-sm mt-2">Please use the main ReportPage component instead.</p>
    </div>
  );
}
