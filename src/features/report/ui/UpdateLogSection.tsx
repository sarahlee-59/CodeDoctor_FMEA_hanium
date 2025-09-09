import React from 'react';
import type { UpdateLog } from '../types';

interface UpdateLogSectionProps {
  updateLogs: UpdateLog[];
}

export default function UpdateLogSection({ updateLogs }: UpdateLogSectionProps) {
  // updateLogs가 없거나 빈 배열인 경우 처리
  if (!updateLogs || updateLogs.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-slate-400">No update logs available.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-600">
            <th className="text-left p-3 text-slate-300">Date</th>
            <th className="text-left p-3 text-slate-300">User</th>
            <th className="text-left p-3 text-slate-300">Action</th>
            <th className="text-left p-3 text-slate-300">Description</th>
          </tr>
        </thead>
        <tbody>
          {updateLogs.map((log) => (
            <tr key={log.id} className="border-b border-slate-700">
              <td className="p-3 text-white">{log.date}</td>
              <td className="p-3 text-white">{log.user}</td>
              <td className="p-3 text-white">{log.action}</td>
              <td className="p-3 text-slate-300">{log.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
