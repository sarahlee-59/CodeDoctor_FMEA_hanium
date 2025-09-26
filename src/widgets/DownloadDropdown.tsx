import React from 'react';
import { FiDownload, FiFile, FiCheckCircle, FiAlertCircle, FiClock } from 'react-icons/fi';

interface DownloadRecord {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'excel' | 'csv' | 'image';
  status: 'completed' | 'failed' | 'downloading';
  size: string;
  timestamp: string;
}

interface DownloadDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  isClosing?: boolean;
}

const DownloadDropdown: React.FC<DownloadDropdownProps> = ({ isOpen, onClose: _onClose, isClosing = false }) => {
  // 🎯 다운로드 기록 데이터 (실제로는 API에서 가져올 예정)
  const [downloadRecords] = React.useState<DownloadRecord[]>([
    {
      id: '1',
      fileName: 'FMEA_Analysis_Report.pdf',
      fileType: 'pdf',
      status: 'completed',
      size: '2.4 MB',
      timestamp: '2024-01-15T10:30:00Z'
    },
    {
      id: '2',
      fileName: 'Risk_Data_Export.xlsx',
      fileType: 'excel',
      status: 'completed',
      size: '1.8 MB',
      timestamp: '2024-01-15T09:15:00Z'
    },
    {
      id: '3',
      fileName: 'Process_Map_Data.csv',
      fileType: 'csv',
      status: 'downloading',
      size: '856 KB',
      timestamp: '2024-01-15T10:45:00Z'
    },
    {
      id: '4',
      fileName: 'System_Diagram.png',
      fileType: 'image',
      status: 'failed',
      size: '1.2 MB',
      timestamp: '2024-01-15T08:20:00Z'
    }
  ]);

  const getFileIcon = (fileType: DownloadRecord['fileType']) => {
    switch (fileType) {
      case 'pdf':
        return <FiFile className="w-4 h-4 text-red-500" />;
      case 'excel':
        return <FiFile className="w-4 h-4 text-green-500" />;
      case 'csv':
        return <FiFile className="w-4 h-4 text-blue-500" />;
      case 'image':
        return <FiFile className="w-4 h-4 text-purple-500" />;
      default:
        return <FiFile className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusIcon = (status: DownloadRecord['status']) => {
    switch (status) {
      case 'completed':
        return <FiCheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <FiAlertCircle className="w-4 h-4 text-red-500" />;
      case 'downloading':
        return <FiClock className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: DownloadRecord['status']) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'downloading':
        return 'Downloading...';
      default:
        return '';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return date.toLocaleDateString();
  };

  const handleDownloadAgain = (record: DownloadRecord) => {
    console.log('Download again:', record.fileName);
    // 실제 다운로드 로직 구현
  };

  const handleClearHistory = () => {
    console.log('Clear download history');
    // 실제 기록 삭제 로직 구현
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div 
      className={`absolute right-0 mt-3 w-80 bg-slate-800 rounded-lg shadow-xl z-50 border border-slate-600 transform origin-top-right ${
        isClosing ? 'animate-fadeOutScale' : ''
      }`}
      style={{
        animation: isClosing ? 'fadeOutScale 0.2s ease-out forwards' : 'fadeInScale 0.15s ease-out'
      }}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between p-4 border-b border-slate-600">
        <div className="flex items-center gap-2">
          <FiDownload className="w-5 h-5 text-blue-400" />
          <h3 className="text-lg font-semibold text-white">Download History</h3>
        </div>
        <button
          onClick={handleClearHistory}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          Clear History
        </button>
      </div>

      {/* 다운로드 목록 */}
      <div className="max-h-96 overflow-y-auto">
        {downloadRecords.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <FiDownload className="w-12 h-12 mx-auto mb-3 text-gray-500" />
            <p className="text-sm">No download history</p>
          </div>
        ) : (
          <div>
            {downloadRecords.map((record) => (
              <div
                key={record.id}
                className="p-4 border-b border-slate-600 hover:bg-slate-700 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getFileIcon(record.fileType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white truncate">
                        {record.fileName}
                      </p>
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(record.status)}
                        <span className={`text-xs ${
                          record.status === 'completed' ? 'text-green-400' :
                          record.status === 'failed' ? 'text-red-400' :
                          'text-blue-400'
                        }`}>
                          {getStatusText(record.status)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-xs text-gray-400">
                        {record.size} • {formatDate(record.timestamp)}
                      </p>
                      {record.status === 'failed' && (
                        <button
                          onClick={() => handleDownloadAgain(record)}
                          className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                        >
                          Download Again
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 푸터 */}
      {downloadRecords.length > 0 && (
        <div className="p-3 border-t border-gray-200">
          <button
            onClick={() => {
              console.log('View all download history');
            }}
            className="w-full text-xs text-blue-600 hover:text-blue-800 text-center"
          >
            View All Download History
          </button>
        </div>
      )}
    </div>
  );
};

export default DownloadDropdown; 