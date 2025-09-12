import React, { useState, useEffect } from 'react';
import type { TreeNodeData, NodeFile } from '../../entities/risk/model';
import { uploadNodeFile, getNodeFiles } from '../../entities/risk/api';

interface MultiNodeSelectorProps {
  nodes: TreeNodeData[];
  selectedNodeIds: string[];
  onSelectionChange: (nodeIds: string[]) => void;
  onFilesChange: (files: NodeFile[]) => void;
}

const MultiNodeSelector: React.FC<MultiNodeSelectorProps> = ({
  nodes,
  selectedNodeIds,
  onSelectionChange,
  onFilesChange,
}) => {
  const [nodeFiles, setNodeFiles] = useState<Record<string, NodeFile[]>>({});
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, boolean>>({});

  // 노드별 파일 목록 조회
  useEffect(() => {
    const fetchNodeFiles = async () => {
      const filesMap: Record<string, NodeFile[]> = {};
      
      for (const nodeId of selectedNodeIds) {
        try {
          const files = await getNodeFiles(nodeId);
          filesMap[nodeId] = files;
        } catch (error) {
          console.error(`노드 ${nodeId} 파일 조회 실패:`, error);
          filesMap[nodeId] = [];
        }
      }
      
      setNodeFiles(filesMap);
      
      // 모든 파일을 하나의 배열로 합쳐서 상위로 전달
      const allFiles = Object.values(filesMap).flat();
      onFilesChange(allFiles);
    };

    if (selectedNodeIds.length > 0) {
      fetchNodeFiles();
    }
  }, [selectedNodeIds, onFilesChange]);

  // 파일 업로드 처리
  const handleFileUpload = async (nodeId: string, file: File) => {
    try {
      setUploadingFiles(prev => ({ ...prev, [nodeId]: true }));
      
      const uploadedFile = await uploadNodeFile(nodeId, file);
      
      setNodeFiles(prev => ({
        ...prev,
        [nodeId]: [...(prev[nodeId] || []), uploadedFile]
      }));
      
      // 상위로 파일 변경 알림
      const allFiles = Object.values({
        ...nodeFiles,
        [nodeId]: [...(nodeFiles[nodeId] || []), uploadedFile]
      }).flat();
      onFilesChange(allFiles);
      
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      alert('파일 업로드에 실패했습니다.');
    } finally {
      setUploadingFiles(prev => ({ ...prev, [nodeId]: false }));
    }
  };

  // 노드 선택/해제
  const toggleNodeSelection = (nodeId: string) => {
    const newSelection = selectedNodeIds.includes(nodeId)
      ? selectedNodeIds.filter(id => id !== nodeId)
      : [...selectedNodeIds, nodeId];
    
    onSelectionChange(newSelection);
  };

  // 파일 삭제
  const removeFile = (nodeId: string, fileId: string) => {
    setNodeFiles(prev => ({
      ...prev,
      [nodeId]: prev[nodeId]?.filter(f => f.id !== fileId) || []
    }));
    
    // 상위로 파일 변경 알림
    const allFiles = Object.values({
      ...nodeFiles,
      [nodeId]: nodeFiles[nodeId]?.filter(f => f.id !== fileId) || []
    }).flat();
    onFilesChange(allFiles);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">
        Multi-Node Selection & File Management
      </h3>
      
      {/* 노드 선택 영역 */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Node Selection</h4>
        <div className="grid grid-cols-2 gap-3">
          {nodes.map(node => (
            <label
              key={node.id}
              className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-2 rounded-md"
            >
              <input
                type="checkbox"
                checked={selectedNodeIds.includes(node.id)}
                onChange={() => toggleNodeSelection(node.id)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">
                {node.name}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* 선택된 노드별 파일 관리 */}
      {selectedNodeIds.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-gray-700">File Management</h4>
          
          {selectedNodeIds.map(nodeId => {
            const node = nodes.find(n => n.id === nodeId);
            const files = nodeFiles[nodeId] || [];
            const isUploading = uploadingFiles[nodeId];
            
            return (
              <div key={nodeId} className="border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-medium text-gray-800">
                    {node?.name}
                  </h5>
                  <span className="text-xs text-gray-500">
                    {files.length} files
                  </span>
                </div>
                
                {/* 파일 업로드 */}
                <div className="mb-3">
                  <input
                    type="file"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleFileUpload(nodeId, file);
                      }
                    }}
                    disabled={isUploading}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  {isUploading && (
                    <p className="text-xs text-blue-600 mt-1">Uploading...</p>
                  )}
                </div>
                
                {/* 파일 목록 */}
                {files.length > 0 && (
                  <div className="space-y-2">
                    {files.map(file => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between bg-gray-50 p-2 rounded-md"
                      >
                        <div className="flex items-center space-x-2">
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {file.type.toUpperCase()}
                          </span>
                          <span className="text-sm text-gray-700">{file.name}</span>
                        </div>
                                                 <button
                           onClick={() => removeFile(nodeId, file.id)}
                           className="text-red-500 hover:text-red-700 text-sm"
                         >
                           Delete
                         </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      
      {selectedNodeIds.length === 0 && (
        <div className="text-center text-gray-500 py-8">
          Please select nodes to analyze
        </div>
      )}
    </div>
  );
};

export default MultiNodeSelector;
