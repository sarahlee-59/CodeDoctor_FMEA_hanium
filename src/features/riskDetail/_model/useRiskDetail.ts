import { useState, useEffect } from 'react';
import type { RiskGroup } from '../../../entities/riskGroup';
import type { FlatItem } from '../../../entities/flatItem';
import { riskGroupAPI } from '../../../entities/riskGroup';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';

interface UseRiskDetailReturn {
  riskGroup: RiskGroup | null;
  flatItems: FlatItem[];
  isLoading: boolean;
  error: Error | null;
  updateRiskGroupInfo: (updatedData: Partial<RiskGroup>) => void;
  updateFlatItems: (updatedItems: FlatItem[]) => void;
}

// 🎯 FlatItem을 직접 사용하므로 변환 함수 불필요


export function useRiskDetail(riskId: number | null): UseRiskDetailReturn {
  const [riskGroup, setRiskGroup] = useState<RiskGroup | null>(null);
  const [flatItems, setFlatItems] = useState<FlatItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    console.log('🔍 useRiskDetail useEffect triggered with riskId:', riskId);
    
    if (!riskId) {
      console.log('❌ No risk ID provided');
      setIsLoading(false);
      setError(new Error('No risk ID provided'));
      return;
    }

    try {
      console.log('🔍 Calling riskGroupAPI.getRiskGroupById with:', riskId);
      const foundRiskGroup = riskGroupAPI.getRiskGroupById(riskId);
      console.log('🔍 Found risk group:', foundRiskGroup);
      
      if (foundRiskGroup) {
        // RiskGroup 직접 설정
        setRiskGroup(foundRiskGroup);
        
        // 🎯 FlatItem 직접 사용
        const items = getFlatItemsForRiskGroup(foundRiskGroup.id);
        console.log('🔍 FlatItems from getFlatItemsForRiskGroup:', items);
        setFlatItems(items);
        
        console.log('🎯 useRiskDetail 데이터 로드 완료:');
        console.log('- RiskGroup:', foundRiskGroup.name);
        console.log('- FlatItems 개수:', items.length);
      } else {
        console.log('❌ Risk Group not found with ID:', riskId);
        setError(new Error(`Risk Group with ID "${riskId}" not found`));
      }
    } catch (err) {
      console.error('❌ Error in useRiskDetail:', err);
      setError(err instanceof Error ? err : new Error('An error occurred while fetching risk details'));
    } finally {
      setIsLoading(false);
    }
  }, [riskId]);

  const updateRiskGroupInfo = (updatedData: Partial<RiskGroup>) => {
    if (!riskGroup || !riskGroup.id) return;
    
    try {
      // RiskGroup 업데이트
      const updatedRiskGroup = riskGroupAPI.updateRiskGroup(riskGroup.id, updatedData);
      
      if (updatedRiskGroup) {
        // 로컬 상태 업데이트
        setRiskGroup(updatedRiskGroup);
        
        // 🎯 FlatItem 새로고침
        const items = getFlatItemsForRiskGroup(updatedRiskGroup.id);
        setFlatItems(items);
        
        console.log('✅ RiskGroup 정보 업데이트 완료:', updatedData);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update risk group information'));
    }
  };

  const updateFlatItems = (updatedItems: FlatItem[]) => {
    if (!riskGroup || !riskGroup.id) return;
    
    try {
      // FlatItem 상태 업데이트
      setFlatItems(updatedItems);
      
      console.log('✅ FlatItems 업데이트 완료:', updatedItems.length, '개');
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update flat items'));
    }
  };

  return { riskGroup, flatItems, isLoading, error, updateRiskGroupInfo, updateFlatItems };
} 