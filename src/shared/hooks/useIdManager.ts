import { useCallback } from 'react';
import { 
  generateId, 
  reserveId, 
  releaseId, 
  findNextAvailableId, 
  ID_TYPES, 
  type IdType 
} from '../utils/riskGroupIdManager';

interface UseIdManagerResult {
  generateNewId: (type: IdType) => number;
  reserveId: (type: IdType, id: number) => boolean;
  releaseId: (type: IdType, id: number) => void;
  findNextAvailableId: (type: IdType) => number;
}

export const useIdManager = (): UseIdManagerResult => {
  const generateNewId = useCallback((type: IdType): number => {
    return generateId(type);
  }, []);

  const reserveIdForType = useCallback((type: IdType, id: number): boolean => {
    return reserveId(type, id);
  }, []);

  const releaseIdForType = useCallback((type: IdType, id: number): void => {
    releaseId(type, id);
  }, []);

  const findNextAvailableIdForType = useCallback((type: IdType): number => {
    return findNextAvailableId(type);
  }, []);

  return {
    generateNewId,
    reserveId: reserveIdForType,
    releaseId: releaseIdForType,
    findNextAvailableId: findNextAvailableIdForType
  };
};

// 특정 타입별 편의 훅들
export const useRiskGroupIdManager = () => {
  const idManager = useIdManager();
  return {
    ...idManager,
    generateRiskGroupId: () => idManager.generateNewId(ID_TYPES.RISK_GROUP),
    reserveRiskGroupId: (id: number) => idManager.reserveId(ID_TYPES.RISK_GROUP, id),
    releaseRiskGroupId: (id: number) => idManager.releaseId(ID_TYPES.RISK_GROUP, id)
  };
};

export const useFailureModeIdManager = () => {
  const idManager = useIdManager();
  return {
    ...idManager,
    generateFailureModeId: () => idManager.generateNewId(ID_TYPES.FAILURE_MODE),
    reserveFailureModeId: (id: number) => idManager.reserveId(ID_TYPES.FAILURE_MODE, id),
    releaseFailureModeId: (id: number) => idManager.releaseId(ID_TYPES.FAILURE_MODE, id)
  };
};

export const useStepIdManager = () => {
  const idManager = useIdManager();
  return {
    ...idManager,
    generateStepId: () => idManager.generateNewId(ID_TYPES.STEP),
    reserveStepId: (id: number) => idManager.reserveId(ID_TYPES.STEP, id),
    releaseStepId: (id: number) => idManager.releaseId(ID_TYPES.STEP, id)
  };
}; 