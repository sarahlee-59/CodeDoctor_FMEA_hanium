import { useState, useEffect } from 'react';
import type { RiskGroup } from '../../../entities/riskGroup';
import { riskGroupAPI } from '../../../entities/riskGroup';

interface UseRiskGroupResult {
  riskGroups: RiskGroup[];
  isLoading: boolean;
  error: Error | null;
  addRiskGroup: (data: Partial<RiskGroup>) => RiskGroup;
  updateRiskGroup: (id: number, data: Partial<RiskGroup>) => RiskGroup | null;
  deleteRiskGroup: (id: number) => boolean;
  saveRiskGroupByName: (name: string, data: Partial<RiskGroup>) => RiskGroup | null;
}

export const useRiskGroup = (): UseRiskGroupResult => {
  const [riskGroups, setRiskGroups] = useState<RiskGroup[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // 초기 데이터 로드
  useEffect(() => {
    try {
      const data = riskGroupAPI.getAllRiskGroups();
      setRiskGroups(data);
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Risk Group 데이터 로드 중 오류가 발생했습니다'));
      setIsLoading(false);
    }
  }, []);

  // Risk Group 추가
  const addRiskGroup = (data: Partial<RiskGroup>): RiskGroup => {
    try {
      const newRiskGroup = riskGroupAPI.addRiskGroup(data);
      setRiskGroups(prev => [...prev, newRiskGroup]);
      return newRiskGroup;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Risk Group 추가 중 오류가 발생했습니다'));
      throw err;
    }
  };

  // Risk Group 업데이트
  const updateRiskGroup = (id: number, data: Partial<RiskGroup>): RiskGroup | null => {
    try {
      const updatedRiskGroup = riskGroupAPI.updateRiskGroup(id, data);
      if (updatedRiskGroup) {
        setRiskGroups(prev => prev.map(group => group.id === id ? updatedRiskGroup : group));
      }
      return updatedRiskGroup;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Risk Group 업데이트 중 오류가 발생했습니다'));
      return null;
    }
  };

  // Risk Group 삭제
  const deleteRiskGroup = (id: number): boolean => {
    try {
      const success = riskGroupAPI.deleteRiskGroup(id);
      if (success) {
        setRiskGroups(prev => prev.filter(group => group.id !== id));
      }
      return success;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Risk Group 삭제 중 오류가 발생했습니다'));
      return false;
    }
  };

  // 이름으로 Risk Group 찾아서 업데이트
  const saveRiskGroupByName = (name: string, data: Partial<RiskGroup>): RiskGroup | null => {
    const riskGroup = riskGroups.find(r => r.name === name);
    if (!riskGroup) return null;
    
    return updateRiskGroup(riskGroup.id, data);
  };

  return {
    riskGroups,
    isLoading,
    error,
    addRiskGroup,
    updateRiskGroup,
    deleteRiskGroup,
    saveRiskGroupByName
  };
};

export default useRiskGroup; 