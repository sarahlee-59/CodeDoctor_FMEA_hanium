import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRiskGroups, useUpdateRiskGroup, useDeleteRiskGroup } from '../../shared/hooks/useRiskGroups';
import { useToast } from '../../shared/contexts/ToastContext';
import Layout from '../../app/layout';
import { FiEdit, FiTrash2, FiArrowLeft, FiPlus } from 'react-icons/fi';

export default function RiskGroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  
  // API 훅들
  const { data: riskGroupsData, isLoading, error } = useRiskGroups(1, 100); // 모든 그룹 가져오기
  const updateRiskGroupMutation = useUpdateRiskGroup();
  const deleteRiskGroupMutation = useDeleteRiskGroup();

  // 현재 RiskGroup 찾기
  const currentGroup = riskGroupsData?.data.find(group => group.id === parseInt(groupId || '0'));

  useEffect(() => {
    if (currentGroup) {
      setFormData({
        name: currentGroup.name,
        description: currentGroup.description || ''
      });
    }
  }, [currentGroup]);

  const handleUpdateRiskGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentGroup) return;
    
    try {
      await updateRiskGroupMutation.mutateAsync({
        id: currentGroup.id,
        name: formData.name,
        description: formData.description
      });
      showToast('리스크 그룹이 성공적으로 수정되었습니다.', 'success');
      setIsEditModalOpen(false);
    } catch (error) {
      showToast('리스크 그룹 수정에 실패했습니다.', 'error');
    }
  };

  const handleDeleteRiskGroup = async () => {
    if (!currentGroup) return;
    
    if (!confirm(`"${currentGroup.name}" 그룹을 삭제하시겠습니까?`)) return;
    
    try {
      await deleteRiskGroupMutation.mutateAsync(currentGroup.id);
      showToast('리스크 그룹이 성공적으로 삭제되었습니다.', 'success');
      navigate('/riskGroup');
    } catch (error) {
      showToast('리스크 그룹 삭제에 실패했습니다.', 'error');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR');
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-800', text: '활성' },
      inactive: { color: 'bg-gray-100 text-gray-800', text: '비활성' },
      archived: { color: 'bg-yellow-100 text-yellow-800', text: '보관' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${config.color}`}>
        {config.text}
      </span>
    );
  };

  if (error) {
    return (
      <Layout title="Risk Group Detail" activeTab="process-map">
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">Error: {error.message}</p>
        </div>
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout title="Risk Group Detail" activeTab="process-map">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  if (!currentGroup) {
    return (
      <Layout title="Risk Group Detail" activeTab="process-map">
        <div className="flex justify-center items-center h-64">
          <p className="text-red-500">Risk Group을 찾을 수 없습니다.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`${currentGroup.name} - Risk Group Detail`} activeTab="process-map">
      <div className="p-6">
        {/* 헤더 */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/riskGroup')}
              className="flex items-center text-gray-600 hover:text-gray-800"
            >
              <FiArrowLeft className="mr-2" />
              Risk Groups로 돌아가기
            </button>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <FiEdit className="mr-2" />
              수정
            </button>
            <button
              onClick={handleDeleteRiskGroup}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
              <FiTrash2 className="mr-2" />
              삭제
            </button>
          </div>
        </div>

        {/* RiskGroup 정보 카드 */}
        <div className="bg-white shadow-md rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{currentGroup.name}</h2>
              <p className="text-gray-600 mb-4">{currentGroup.description || '설명이 없습니다.'}</p>
              <div className="flex items-center space-x-4">
                {getStatusBadge(currentGroup.status)}
                <span className="text-sm text-gray-500">
                  리스크 수: {currentGroup.riskCount}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">생성일:</span>
                <span className="text-sm text-gray-900">{formatDate(currentGroup.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">수정일:</span>
                <span className="text-sm text-gray-900">{formatDate(currentGroup.updatedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">생성자:</span>
                <span className="text-sm text-gray-900">{currentGroup.createdBy}</span>
              </div>
              {currentGroup.lastModifiedBy && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">최종 수정자:</span>
                  <span className="text-sm text-gray-900">{currentGroup.lastModifiedBy}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Risk 관리 섹션 */}
        <div className="bg-white shadow-md rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Risk 관리</h3>
            <button
              onClick={() => navigate(`/riskGroup/${currentGroup.id}/risks`)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <FiPlus className="mr-2" />
              Risk 추가
            </button>
          </div>
          
          <div className="text-center py-8 text-gray-500">
            <p>이 Risk Group에 속한 Risk들을 관리하려면 "Risk 추가" 버튼을 클릭하세요.</p>
            <p className="text-sm mt-2">현재 {currentGroup.riskCount}개의 Risk가 있습니다.</p>
          </div>
        </div>

        {/* 수정 모달 */}
        {isEditModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-lg font-semibold mb-4">Risk Group 수정</h2>
              <form onSubmit={handleUpdateRiskGroup}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    그룹명 *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    설명
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={updateRiskGroupMutation.isPending}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {updateRiskGroupMutation.isPending ? '수정 중...' : '수정'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
} 