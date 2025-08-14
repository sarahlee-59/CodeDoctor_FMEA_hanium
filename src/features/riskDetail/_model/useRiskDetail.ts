import { useState, useEffect } from 'react';
import type { RiskData, StepGroup, FMEAItem, FlatItem } from '../../../entities/risk/model';
import { riskAPI, getFlatItemsForRiskGroup } from '../../../entities/risk/api';

interface UseRiskDetailReturn {
  risk: RiskData | null;
  steps: StepGroup[];
  failureModes: FMEAItem[];
  isLoading: boolean;
  error: Error | null;
  updateRiskInfo: (updatedData: Partial<RiskData>) => void;
  updateFailureModes: (updatedModes: FMEAItem[]) => void;
}

// 🎯 FlatItem을 StepGroup으로 변환하는 함수
const convertFlatItemsToStepGroups = (flatItems: FlatItem[]): StepGroup[] => {
  const stepGroups: StepGroup[] = [];
  
  // Major Process들 찾기 (level 0) 및 order 순으로 정렬
  const majorProcesses = flatItems
    .filter(item => item.level === 0 && item.isFolder)
    .sort((a, b) => a.order - b.order);
  
  majorProcesses.forEach(majorProcess => {
    // 해당 Major Process의 Step들 찾기 (level 1)
    const steps = flatItems.filter(item => 
      item.level === 1 && item.isFolder && item.parentId === majorProcess.id
    );
    
    const allItems: FMEAItem[] = [];
    
    steps.forEach(step => {
      // 해당 Step의 Failure Mode들 찾기 (level 2)
      const failureModes = flatItems.filter(item => 
        item.level === 2 && !item.isFolder && item.parentId === step.id
      );
      
      failureModes.forEach((failureMode) => {
        if (failureMode.fmeaData) {
          const fmeaItem: FMEAItem = {
            stepNumber: `${majorProcess.order + 1}`, // Major Process order + 1
            majorProcesses: majorProcess.name,
            step: step.name,
            potentialFailureModes: failureMode.fmeaData.potentialFailureModes || failureMode.name,
            potentialCausesOfFailure: failureMode.fmeaData.potentialCausesOfFailure || '',
            potentialEffectsOfFailure: failureMode.fmeaData.potentialEffectsOfFailure || '',
            avgO: failureMode.fmeaData.avgO || 0,
            avgS: failureMode.fmeaData.avgS || 0,
            avgD: failureMode.fmeaData.avgD || 0,
            avgRPN: failureMode.fmeaData.avgRPN || 0,
            rankNumber: failureMode.fmeaData.rankNumber || 0,
            notes: failureMode.fmeaData.notes || '',
            itemId: failureMode.id
          };
          allItems.push(fmeaItem);
        }
      });
    });
    
    if (allItems.length > 0) {
      const stepGroup: StepGroup = {
        stepNumber: `${majorProcess.order + 1}`,
        majorProcesses: majorProcess.name,
        items: allItems
      };
      stepGroups.push(stepGroup);
    }
  });
  
  // stepGroups는 이미 order 순으로 정렬된 majorProcesses를 기반으로 생성되므로 추가 정렬 불필요
  return stepGroups;
};

export function useRiskDetail(riskId: number | null): UseRiskDetailReturn {
  const [risk, setRisk] = useState<RiskData | null>(null);
  const [steps, setSteps] = useState<StepGroup[]>([]);
  const [failureModes, setFailureModes] = useState<FMEAItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!riskId) {
      setIsLoading(false);
      setError(new Error('No risk ID provided'));
      return;
    }

    try {
      const foundRisk = riskAPI.getRiskById(riskId);
      
      if (foundRisk) {
        setRisk(foundRisk);
        
        // 🎯 간소화된 플로우: FlatItem에서 StepGroup 생성
        const flatItems = getFlatItemsForRiskGroup(foundRisk.id);
        const convertedSteps = convertFlatItemsToStepGroups(flatItems);
        setSteps(convertedSteps);
        
        // steps에서 모든 failure modes 추출
        const allFailureModes: FMEAItem[] = [];
        convertedSteps.forEach(stepGroup => {
          allFailureModes.push(...stepGroup.items);
        });
        setFailureModes(allFailureModes);
        
        console.log('🎯 useRiskDetail 데이터 로드 완료:');
        console.log('- FlatItems 개수:', flatItems.length);
        console.log('- 변환된 StepGroups 개수:', convertedSteps.length);
        console.log('- 총 FailureModes 개수:', allFailureModes.length);
      } else {
        setError(new Error(`Risk with ID "${riskId}" not found`));
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('An error occurred while fetching risk details'));
    } finally {
      setIsLoading(false);
    }
  }, [riskId]);

  const updateRiskInfo = (updatedData: Partial<RiskData>) => {
    if (!risk || !risk.id) return;
    
    try {
      const updatedRisk = riskAPI.updateRisk(risk.id, updatedData);
      if (updatedRisk) {
        setRisk(updatedRisk);
        
        // 🎯 FlatItem 기반으로 steps 재생성
        const flatItems = getFlatItemsForRiskGroup(updatedRisk.id);
        const convertedSteps = convertFlatItemsToStepGroups(flatItems);
        setSteps(convertedSteps);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update risk information'));
    }
  };

  const updateFailureModes = (updatedModes: FMEAItem[]) => {
    if (!risk || !risk.id) return;
    
    try {
      // 🎯 간소화된 플로우에서는 FlatItem이 진실의 원천이므로
      // 여기서는 단순히 상태만 업데이트
      setFailureModes(updatedModes);
      
      // FlatItem에서 StepGroup 재생성
      const flatItems = getFlatItemsForRiskGroup(risk.id);
      const convertedSteps = convertFlatItemsToStepGroups(flatItems);
      setSteps(convertedSteps);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to update failure modes'));
    }
  };

  return { risk, steps, failureModes, isLoading, error, updateRiskInfo, updateFailureModes };
} 