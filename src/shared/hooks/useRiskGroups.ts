import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRiskGroups, createRiskGroup, updateRiskGroup, deleteRiskGroup, type CreateRiskGroupRequest, type UpdateRiskGroupRequest } from '../api/riskGroup';

// RiskGroup 목록 조회 훅
export const useRiskGroups = (page: number = 1, pageSize: number = 10) => {
  return useQuery({
    queryKey: ['riskGroups', page, pageSize],
    queryFn: () => getRiskGroups(page, pageSize),
    enabled: true, // 🎯 항상 활성화
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
    refetchOnMount: true, // 🎯 컴포넌트 마운트 시 재요청
    refetchOnWindowFocus: false, // 윈도우 포커스 시 재요청 비활성화
  });
};

// RiskGroup 생성 훅
export const useCreateRiskGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRiskGroupRequest) => createRiskGroup(data),
    onSuccess: () => {
      // RiskGroup 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['riskGroups'] });
    },
  });
};

// RiskGroup 수정 훅
export const useUpdateRiskGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateRiskGroupRequest) => updateRiskGroup(data),
    onSuccess: () => {
      // RiskGroup 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['riskGroups'] });
    },
  });
};

// RiskGroup 삭제 훅
export const useDeleteRiskGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteRiskGroup(id),
    onSuccess: () => {
      // RiskGroup 목록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['riskGroups'] });
    },
  });
}; 