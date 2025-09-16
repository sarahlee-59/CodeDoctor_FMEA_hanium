import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRiskGroups, useCreateRiskGroup, useUpdateRiskGroup, useDeleteRiskGroup } from '../../shared/hooks/useRiskGroups';
import { useToast } from '../../shared/contexts/ToastContext';
import { useUserStore } from '../../shared/stores/userStore';
import Layout from '../../app/layout';
import PropertySettingModal from '../../features/riskGroup/ui/PropertySettingModal';
import useModal from '../../shared/hooks/useModal';
import { getCurrentTimestamp } from '../../shared/utils/formatDate';
import type { RiskGroup } from '../../entities/riskGroup';
import { FiEdit, FiTrash2, FiEye, FiPlus } from 'react-icons/fi';
import useRiskGroupImport from '../../features/riskGroup/model/useRiskGroupImport';
import RiskGroupInfoToast from '../../features/riskGroup/ui/RiskGroupInfoToast';

export default function RiskGroupListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useUserStore();
  
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [editingGroup, setEditingGroup] = useState<any>(null);
  
  // 모달 상태
  const propertyModal = useModal(false);
  const [editTarget, setEditTarget] = useState<Partial<RiskGroup> | null>(null);
  const [isImported, setIsImported] = useState(false);
  const [isNewRisk, setIsNewRisk] = useState(false);
  
  // Import 훅 사용
  const { isImporting, importFile } = useRiskGroupImport();
  
  // 숨겨진 파일 input ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Import할 파일을 임시 저장
  const [tempImportFile, setTempImportFile] = useState<File | null>(null);
  
  // 🎯 RiskGroup Info Toast 상태
  const [showInfoToast, setShowInfoToast] = useState(false);
  const [selectedRiskGroup, setSelectedRiskGroup] = useState<any>(null);
  
  // API 훅들
  const { data: riskGroupsData, isLoading, error, refetch } = useRiskGroups(page, pageSize);
  const createRiskGroupMutation = useCreateRiskGroup();
  const updateRiskGroupMutation = useUpdateRiskGroup();
  const deleteRiskGroupMutation = useDeleteRiskGroup();

  // 🎯 페이지 로드 시 환영 토스트 표시 및 데이터 강제 로드
  useEffect(() => {
    if (user) {
      const userName = user.name || user.username || 'User';
      showToast(`Welcome, ${userName}!`, 'success');
      
      // 🎯 로그인 후 데이터 강제 로드 (한 번만 실행)
      setTimeout(() => {
        refetch();
      }, 100);
    }
  }, [user, showToast]); // refetch 제거하여 무한 루프 방지

  const handleAddRisk = () => {
    const emptyRiskGroup: Partial<RiskGroup> = {
      name: '',
      description: '',
      riskCount: 0,
      status: 'active',
      patientsPerYear: 1000,
      period: 12,
      currency: 'USD',
      nextDueDate: new Date().toISOString().split('T')[0],
      finalGoal: 'Successful Treatment',
      note: '',
      version: 1,
      createdBy: user?.username || 'system',
      lastModifiedBy: user?.username || 'system'
    };
    setEditTarget(emptyRiskGroup);
    setIsImported(false);
    setIsNewRisk(true);
    propertyModal.open();
  };
  
  const handleImportRisk = () => {
    // 🎯 Import Risk Group 기능 - 숨겨진 파일 input 트리거
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // 🎯 RiskGroup Info Toast 핸들러
  const handleShowRiskGroupInfo = (riskGroup: any) => {
    setSelectedRiskGroup(riskGroup);
    setShowInfoToast(true);
  };

  const handleCloseRiskGroupInfo = () => {
    setShowInfoToast(false);
    setSelectedRiskGroup(null);
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // 파일명에서 Risk Group 이름 추출
      const fileName = file.name.split('.').slice(0, -1).join('.');
      
      // 임시 Risk Group 데이터 생성 (설정 모달용)
      const tempRiskData: Partial<RiskGroup> = {
        name: fileName,
        description: `Imported from ${file.name}`,
        riskCount: 0,
        status: 'active',
        patientsPerYear: 1000,
        period: 12,
        currency: 'USD',
        nextDueDate: new Date().toISOString().split('T')[0],
        finalGoal: 'Successful Treatment',
        note: `Imported from ${file.name}`,
        version: 1,
        createdBy: user?.username || 'system',
        lastModifiedBy: user?.username || 'system'
      };
      
      // 파일을 임시 저장
      setTempImportFile(file);
      
      // 설정 모달 표시
      setEditTarget(tempRiskData);
      setIsImported(true);
      setIsNewRisk(false);
      propertyModal.open();
    }
    // 파일 input 초기화
    if (event.target) {
      event.target.value = '';
    }
  };

  const handleSavePropertySettings = async (formData: Partial<RiskGroup>) => {
    try {
      if (isImported && tempImportFile) {
        // Import된 파일 처리
        const result = await importFile(tempImportFile, formData);
        if (result.success) {
          showToast('Risk Group imported successfully.', 'success');
          refetch(); // 데이터 새로고침
        }
        // 임시 파일 초기화
        setTempImportFile(null);
      } else if (isNewRisk) {
        // 새 RiskGroup 생성
        const createData = {
          name: formData.name || '',
          description: formData.description || '',
          status: formData.status || 'active',
          patientsPerYear: formData.patientsPerYear,
          period: formData.period,
          currency: formData.currency,
          nextDueDate: formData.nextDueDate,
          finalGoal: formData.finalGoal,
          note: formData.note,
          version: formData.version
        };
        await createRiskGroupMutation.mutateAsync(createData);
        showToast('New Risk Group created successfully.', 'success');
      } else if (editingGroup) {
        // 기존 RiskGroup 수정
        const updateData = {
          id: editingGroup.id,
          name: formData.name || '',
          description: formData.description || '',
          status: formData.status || 'active',
          patientsPerYear: formData.patientsPerYear,
          period: formData.period,
          currency: formData.currency,
          nextDueDate: formData.nextDueDate,
          finalGoal: formData.finalGoal,
          note: formData.note,
          version: formData.version
        };
        console.log('🔍 [DEBUG] RiskGroup 수정 데이터:', updateData);
        const result = await updateRiskGroupMutation.mutateAsync(updateData);
        console.log('🔍 [DEBUG] 수정된 RiskGroup 결과:', result);
        showToast('Risk Group updated successfully.', 'success');
      }
      propertyModal.close();
      setEditTarget(null);
      setEditingGroup(null);
      setIsImported(false);
      setIsNewRisk(false);
    } catch (error) {
      showToast('Failed to save Risk Group.', 'error');
    }
  };

  const handleDeleteRiskGroup = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete the group "${name}"?`)) return;
    
    try {
      await deleteRiskGroupMutation.mutateAsync(id);
      showToast('Risk Group deleted successfully.', 'success');
    } catch (error) {
      showToast('Failed to delete Risk Group.', 'error');
    }
  };

  const openEditModal = (group: any) => {
    setEditingGroup(group);
    setEditTarget({
      name: group.name,
      description: group.description || '',
      riskCount: group.riskCount || 0,
      status: group.status || 'active',
      patientsPerYear: group.patientsPerYear || 1000,
      period: group.period || 12,
      currency: group.currency || 'USD',
      nextDueDate: group.nextDueDate || new Date().toISOString().split('T')[0],
      finalGoal: group.finalGoal || 'Successful Treatment',
      note: group.note || '',
      version: group.version || 1,
      createdBy: group.createdBy || 'system',
      lastModifiedBy: group.lastModifiedBy || 'system'
    });
    setIsImported(false);
    setIsNewRisk(false);
    propertyModal.open();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR');
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'bg-green-600 text-white', text: 'Active' },
      inactive: { color: 'bg-red-600 text-white', text: 'Inactive' },
      archived: { color: 'bg-yellow-600 text-white', text: 'Archived' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${config.color}`}>
        {config.text}
      </span>
    );
  };

  if (error) {
    return (
      <Layout title="Risk Groups" activeTab="process-map">
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">Error: {error.message}</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout 
      title="Risk Groups" 
      activeTab="process-map"
      modals={
        <>
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileImport}
            accept=".csv,.xlsx,.xls"
            className="hidden"
          />
          <PropertySettingModal
            isOpen={propertyModal.isOpen}
            onClose={propertyModal.close}
            onSave={handleSavePropertySettings}
            initialData={editTarget || {}}
            isImported={isImported}
            isNew={isNewRisk}
            isLoading={createRiskGroupMutation.isPending || updateRiskGroupMutation.isPending || isImporting}
          />
        </>
      }
    >
      <div className="p-6 flex items-center justify-center pt-20 transform -translate-y-8">
        {/* 🎯 RiskGroup 컨텐츠 컨테이너 */}
        <div className="max-w-6xl mx-auto w-full">
          {/* 🎯 단정한 RiskGroup 헤더 */}
          <div className="mb-6">
            {/* 메인 헤더 */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Risk Groups</h1>
                <p className="text-sm text-gray-300 mt-1">Risk Group Management</p>
              </div>
              
              {/* 액션 버튼들 */}
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleImportRisk}
                  disabled={isLoading || isImporting}
                  className="px-4 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isImporting ? 'Importing...' : 'Import Risk Group'}
                </button>
                <button
                  onClick={handleAddRisk}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm text-white bg-slate-600 rounded-md hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Risk Group
                </button>
              </div>
            </div>
          </div>

          {/* 로딩 상태 */}
          {isLoading && (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-600"></div>
            </div>
          )}

          {/* Risk Groups 테이블 */}
          {riskGroupsData && (
            <div className="flex justify-center">
              <div className="bg-slate-600 border border-slate-600 overflow-hidden">
                <table className="min-w-full divide-y divide-slate-600">
                  <thead className="bg-slate-800">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Group ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Group Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Risk Count
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Created Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-200 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-slate-600 divide-y divide-slate-600">
                    {riskGroupsData.data.map((group) => (
                      <tr 
                        key={group.id} 
                        className="hover:bg-slate-500 cursor-pointer"
                        onClick={() => {
                          // 🎯 RiskGroup 클릭 시 process_map으로 이동
                          navigate(`/riskGroup/${group.id}/process_map`);
                        }}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono text-slate-400 bg-slate-700 px-2 py-1 rounded">
                            #{group.id}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-slate-100 max-w-48 truncate" title={group.name}>
                            {group.name}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-slate-300 max-w-xs truncate" title={group.description || '-'}>
                            {group.description || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-slate-100">{group.riskCount}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(group.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-slate-300">{formatDate(group.createdAt)}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleShowRiskGroupInfo(group)}
                              className="text-slate-300 hover:text-slate-100"
                              title="View Info"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openEditModal(group)}
                              className="text-slate-300 hover:text-slate-100"
                              title="Edit"
                            >
                              <FiEdit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteRiskGroup(group.id, group.name)}
                              className="text-slate-300 hover:text-slate-100"
                              title="Delete"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 페이지네이션 */}
          {riskGroupsData && riskGroupsData.totalCount > pageSize && (
            <div className="flex justify-center mt-6 mb-4">
              <nav className="flex space-x-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-3 py-2 text-sm font-medium text-slate-500 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-3 py-2 text-sm text-slate-700">
                  {page} / {Math.ceil(riskGroupsData.totalCount / pageSize)}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= Math.ceil(riskGroupsData.totalCount / pageSize)}
                  className="px-3 py-2 text-sm font-medium text-slate-500 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* 🎯 RiskGroup Info Toast */}
      <RiskGroupInfoToast
        isOpen={showInfoToast}
        riskGroup={selectedRiskGroup}
        onClose={handleCloseRiskGroupInfo}
      />
    </Layout>
  );
} 