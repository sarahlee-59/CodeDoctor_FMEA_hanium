import { useCallback } from 'react';
import { generateRiskGroupId } from '../utils/riskGroupIdManager';

interface UseIdManagerResult {
  generateRiskGroupId: () => number;
}

export const useIdManager = (): UseIdManagerResult => {
  const generateRiskGroupIdCallback = useCallback((): number => {
    return generateRiskGroupId();
  }, []);

  return {
    generateRiskGroupId: generateRiskGroupIdCallback
  };
};

// 특정 타입별 편의 훅들
export const useRiskGroupIdManager = () => {
  const idManager = useIdManager();
  return {
    ...idManager,
    generateRiskGroupId: idManager.generateRiskGroupId
  };
};