import { useState, useEffect } from 'react';
import type { RiskData } from '../../../entities/risk/model';
import { riskAPI, getCurrentTimestamp, getRisksFromStorage } from '../../../entities/risk/api';

interface UseRiskGroupResult {
  risks: RiskData[];
  isLoading: boolean;
  error: Error | null;
  addRisk: (data: Partial<RiskData>) => RiskData;
  updateRisk: (id: number, data: Partial<RiskData>) => RiskData | null;
  deleteRisk: (id: number) => boolean;
  saveRiskByName: (name: string, data: Partial<RiskData>) => RiskData | null;
}

export const useRiskGroup = (): UseRiskGroupResult => {
  const [risks, setRisks] = useState<RiskData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  // 초기 데이터 로드
  useEffect(() => {
    try {
      const data = getRisksFromStorage();
      setRisks(data);
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('리스크 데이터 로드 중 오류가 발생했습니다'));
      setIsLoading(false);
    }
  }, []);

  // 리스크 추가
  const addRisk = (data: Partial<RiskData>): RiskData => {
    try {
      const newRisk = riskAPI.addRisk(data);
      setRisks(prev => [...prev, newRisk]);
      return newRisk;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('리스크 추가 중 오류가 발생했습니다'));
      throw err;
    }
  };

  // 리스크 업데이트
  const updateRisk = (id: number, data: Partial<RiskData>): RiskData | null => {
    try {
      const updatedRisk = riskAPI.updateRisk(id, data);
      if (updatedRisk) {
        setRisks(prev => prev.map(risk => risk.id === id ? updatedRisk : risk));
      }
      return updatedRisk;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('리스크 업데이트 중 오류가 발생했습니다'));
      return null;
    }
  };

  // 리스크 삭제
  const deleteRisk = (id: number): boolean => {
    try {
      const success = riskAPI.deleteRisk(id);
      if (success) {
        setRisks(prev => prev.filter(risk => risk.id !== id));
      }
      return success;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('리스크 삭제 중 오류가 발생했습니다'));
      return false;
    }
  };

  // 이름으로 리스크 찾아서 업데이트
  const saveRiskByName = (name: string, data: Partial<RiskData>): RiskData | null => {
    const risk = risks.find(r => r.name === name);
    if (!risk) return null;
    
    return updateRisk(risk.id, data);
  };

  return {
    risks,
    isLoading,
    error,
    addRisk,
    updateRisk,
    deleteRisk,
    saveRiskByName
  };
};

export default useRiskGroup; 