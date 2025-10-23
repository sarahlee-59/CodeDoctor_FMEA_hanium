import { useState, useEffect } from 'react';
import type { RiskGroup } from '../../../entities/riskGroup';
import type { FlatItem } from '../../../entities/flatItem';
import { riskGroupAPI, debugRiskGroupsStorage, debugRiskGroupById } from '../../../entities/riskGroup';
import { getFlatItemsForRiskGroup, debugFlatItemsStorage, debugFlatItemsForRiskGroup } from '../../../entities/flatItem';

interface UseRiskDetailReturn {
  riskGroup: RiskGroup | null;
  flatItems: FlatItem[];
  isLoading: boolean;
  error: Error | null;
  isDataLoaded: boolean;
  updateRiskGroupInfo: (updatedData: Partial<RiskGroup>) => void;
  updateFlatItems: (updatedItems: FlatItem[]) => void;
}

// 🎯 FlatItem을 직접 사용하므로 변환 함수 불필요


export function useRiskDetail(riskGroupId: number | null): UseRiskDetailReturn {
  const [riskGroup, setRiskGroup] = useState<RiskGroup | null>(null);
  const [flatItems, setFlatItems] = useState<FlatItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [isDataLoaded, setIsDataLoaded] = useState<boolean>(false);

  // ? 전역 디버깅 함수 (브라우저 콘솔에서 직접 호출 가능)
  useEffect(() => {
    // @ts-ignore
    window.debugRiskDetailData = () => {
      console.log('🔍 === RiskDetail 전역 디버깅 함수 ===');
      console.log('Current riskGroupId:', riskGroupId);
      console.log('Current riskGroup state:', riskGroup);
      console.log('Current flatItems state:', flatItems);
      console.log('Current loading state:', isLoading);
      console.log('Current error state:', error);
      
      if (riskGroupId) {
        debugRiskGroupById(riskGroupId);
        debugFlatItemsForRiskGroup(riskGroupId);
      }
      
      debugRiskGroupsStorage();
      debugFlatItemsStorage();
    };
    
    // @ts-ignore
    window.debugLocalStorage = () => {
      console.log('🔍 === localStorage 전체 상태 ===');
      console.log('localStorage keys:', Object.keys(localStorage));
      
      // 주요 키들의 값 확인
      const keys = ['risk_groups', 'flat_items', 'level_tags'];
      keys.forEach(key => {
        const value = localStorage.getItem(key);
        if (value) {
          try {
            const parsed = JSON.parse(value);
            console.log(`${key}:`, parsed);
          } catch (e) {
            console.log(`${key}: (parse error)`, value);
          }
        } else {
          console.log(`${key}: null/undefined`);
        }
      });
    };
  }, [riskGroupId, riskGroup, flatItems, isLoading, error]);

  useEffect(() => {
    if (!riskGroupId) {
      console.log('❌ No risk group ID provided');
      setIsLoading(false);
      setError(new Error('No risk group ID provided'));
      return;
    }

    try {
      const foundRiskGroup = riskGroupAPI.getRiskGroupById(riskGroupId);
      
      if (foundRiskGroup) {
        // RiskGroup 직접 설정
        setRiskGroup(foundRiskGroup);
        
        // 🎯 FlatItem 직접 사용
        const items = getFlatItemsForRiskGroup(foundRiskGroup.id);
        console.log('🔍 === useRiskDetail 데이터 로딩 ===');
        console.log('Risk Group ID:', foundRiskGroup.id);
        console.log('Loaded FlatItems:', items);
        console.log('FlatItems Length:', items.length);
        
        // 레벨별 분석
        const level0 = items.filter(item => item.level === 0);
        const level1 = items.filter(item => item.level === 1);
        const level2 = items.filter(item => item.level === 2);
        console.log('Level 0 (Major Process):', level0.length);
        console.log('Level 1 (Step):', level1.length);
        console.log('Level 2 (Failure Mode):', level2.length);
        
        setFlatItems(items);
        
        // 🎯 데이터 로딩 완료 플래그 설정
        setIsDataLoaded(true);
        
      } else {
        console.log('❌ Risk Group not found with ID:', riskGroupId);
        setError(new Error(`Risk Group with ID "${riskGroupId}" not found`));
      }
    } catch (err) {
      console.error('❌ Error in useRiskDetail:', err);
      setError(err instanceof Error ? err : new Error('An error occurred while fetching risk details'));
    } finally {
      setIsLoading(false);
    }
  }, [riskGroupId]);

  // 🎯 FlatItem 변경 이벤트 리스너 추가
  useEffect(() => {
    if (!riskGroupId) return;

    const handleFlatItemUpdated = () => {
      console.log('🔄 FlatItem 업데이트 이벤트 수신 - 데이터 새로고침');
      const items = getFlatItemsForRiskGroup(riskGroupId);
      setFlatItems(items);
    };

    const handleFlatItemAdded = () => {
      console.log('🔄 FlatItem 추가 이벤트 수신 - 데이터 새로고침');
      const items = getFlatItemsForRiskGroup(riskGroupId);
      setFlatItems(items);
    };

    // 삭제 이벤트 핸들러
    const handleFlatItemDeleted = () => {
      if (!riskGroupId) return;
      const items = getFlatItemsForRiskGroup(riskGroupId);
      setFlatItems(items);
    };

    // 이벤트 리스너 등록
    window.addEventListener('flatItemUpdated', handleFlatItemUpdated);
    window.addEventListener('flatItemAdded', handleFlatItemAdded);
    window.addEventListener('flatItemDeleted', handleFlatItemDeleted);

    // 정리 함수
    return () => {
      window.removeEventListener('flatItemUpdated', handleFlatItemUpdated);
      window.removeEventListener('flatItemAdded', handleFlatItemAdded);
      window.removeEventListener('flatItemDeleted', handleFlatItemDeleted);
    };
  }, [riskGroupId]);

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

  return { riskGroup, flatItems, isLoading, error, isDataLoaded, updateRiskGroupInfo, updateFlatItems };
} 