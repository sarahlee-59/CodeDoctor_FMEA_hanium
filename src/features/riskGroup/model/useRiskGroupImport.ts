import { useState } from 'react';
import { useToast } from '../../../shared/contexts/ToastContext';
import { parseFile } from '../../../shared/utils/parseCSV';
import { 
  saveRiskGroupsToStorage,
  getRiskGroupsFromStorage,
  type RiskGroup
} from '../../../entities/riskGroup';
import { generateRiskGroupId } from '../../../shared/utils/riskGroupIdManager';

import { 
  saveFlatItemsToStorage,
  getFlatItemsFromStorage 
} from '../../../entities/flatItem';
import { 
  getLevelTagsFromStorage,
  saveLevelTagsToStorage,
  defaultLevelTags 
} from '../../../entities/levelTag';
import { getCurrentTimestamp } from '../../../shared/utils/formatDate';

interface ImportResult {
  success: boolean;
  importedCount: number;
  errors: string[];
}

interface UseRiskGroupImportResult {
  isImporting: boolean;
  importFile: (file: File, settings?: any) => Promise<ImportResult>;
  clearImportState: () => void;
}

export const useRiskGroupImport = (): UseRiskGroupImportResult => {
  const [isImporting, setIsImporting] = useState(false);
  const { showToast } = useToast();

  const importFile = async (file: File, settings?: any): Promise<ImportResult> => {
    setIsImporting(true);
    const errors: string[] = [];
    let importedCount = 0;

    try {
      // 1. 파일명에서 Risk Group 이름 추출 (설정에서 이름이 있으면 사용)
      const fileName = settings?.name || file.name.split('.').slice(0, -1).join('.');
      
      // 2. Risk Group 생성
      const riskGroupId = generateRiskGroupId();
      const riskGroup: RiskGroup = {
        id: riskGroupId,
        name: fileName,
        description: settings?.description || `Imported from ${file.name}`, // ✅ 사용자 입력값 사용
        riskCount: 1, // 기본적으로 1개의 Risk 생성
        status: settings?.status || 'active', // ✅ 사용자 입력값 사용
        createdAt: getCurrentTimestamp(),
        updatedAt: getCurrentTimestamp(),
        createdBy: 'import',
        lastModifiedBy: 'import',
        // ✅ Import 시에도 비즈니스 필드들 추가
        patientsPerYear: settings?.patientsPerYear || 1000,
        period: settings?.period || 12,
        currency: settings?.currency || 'USD',
        nextDueDate: settings?.nextDueDate || new Date().toISOString().split('T')[0],
        finalGoal: settings?.finalGoal || 'Successful Treatment',
        note: settings?.note || `Imported from ${file.name}`,
        version: settings?.version || 1
      };
      

      // 🎯 2-1. Risk Group에 기본 LevelTag 자동 할당 (1회만)
      try {
        const existingLevelTags = getLevelTagsFromStorage();
        
        // 해당 Risk Group에 대한 LevelTag가 이미 있는지 확인
        const hasExistingTags = existingLevelTags.some(tag => 
          tag.riskGroupId === riskGroupId
        );
        
        // 없으면 기본 LevelTag 할당
        if (!hasExistingTags) {
          const newLevelTags = defaultLevelTags.map(tag => ({
            ...tag,
            id: Date.now() + Math.random(), // 고유 ID 생성
            riskGroupId: riskGroupId, // 🎯 Risk Group과 연결
            createdAt: getCurrentTimestamp(),
            updatedAt: getCurrentTimestamp()
          }));
          
          // 기존 LevelTag에 새로 생성된 것들 추가
          const updatedLevelTags = [...existingLevelTags, ...newLevelTags];
          saveLevelTagsToStorage(updatedLevelTags);
          
        }
      } catch (levelTagError) {
        console.warn('LevelTag 자동 할당 실패:', levelTagError);
        // LevelTag 할당 실패해도 Risk Group 생성은 계속 진행
      }

  

      // 4. CSV/Excel → FMEAItem → FlatItem 변환 (riskGroupId 사용)
      const flatItems = await parseFile(file, riskGroupId);
      
      // 5. Risk Group의 riskCount 업데이트 (FlatItem에서 계산)
      const failureModeCount = flatItems.filter(item => !item.isFolder && item.level === 2).length;
      riskGroup.riskCount = failureModeCount;

      // 6. localStorage에 저장
      try {
        // 기존 데이터 로드
        const existingGroups = getRiskGroupsFromStorage();
        const existingFlatItems = getFlatItemsFromStorage();

        // 🚨 중복 저장 방지: 같은 riskGroupId의 기존 FlatItem 제거
        const otherRiskItems = existingFlatItems.filter(item => item.riskGroupId !== riskGroupId);
        
        // 새 데이터 추가
        const updatedGroups = [...existingGroups, riskGroup];
        const updatedFlatItems = [...otherRiskItems, ...flatItems];

        // localStorage에 저장
        saveRiskGroupsToStorage(updatedGroups);
        saveFlatItemsToStorage(updatedFlatItems);

        importedCount = 1; // Risk Group 1개 성공적으로 import
        showToast(`"${fileName}" Risk Group이 성공적으로 가져왔습니다. (${failureModeCount}개의 Failure Mode 포함)`, 'success');

      } catch (storageError) {
        errors.push(`저장 실패: ${storageError instanceof Error ? storageError.message : '알 수 없는 오류'}`);
        showToast('데이터 저장에 실패했습니다.', 'error');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '파일 처리 중 오류가 발생했습니다.';
      errors.push(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setIsImporting(false);
    }

    return {
      success: importedCount > 0,
      importedCount,
      errors
    };
  };

  const clearImportState = () => {
    setIsImporting(false);
  };

  return {
    isImporting,
    importFile,
    clearImportState
  };
};

export default useRiskGroupImport; 