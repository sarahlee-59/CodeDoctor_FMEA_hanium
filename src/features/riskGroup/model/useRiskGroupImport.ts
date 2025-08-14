import { useState } from 'react';
import { useToast } from '../../../shared/contexts/ToastContext';
import { parseFile } from '../../../shared/utils/parseCSV';
import { 
  generateRiskGroupId, 
  generateRiskId,
  saveRiskGroupsToStorage,
  saveRisksToStorage,
  saveFlatItemsToStorage,
  getRiskGroupsFromStorage,
  getRisksFromStorage,
  getFlatItemsFromStorage,
  // 🎯 LevelTag 관련 함수들 추가
  getLevelTagsFromStorage,
  saveLevelTagsToStorage,
  defaultLevelTags,
  type RiskGroup,
  type Risk
} from '../../../entities/risk/api';
import { getCurrentTimestamp } from '../../../entities/risk/api';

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
        description: `Imported from ${file.name}`,
        riskCount: 1, // 기본적으로 1개의 Risk 생성
        status: 'active',
        createdAt: getCurrentTimestamp(),
        updatedAt: getCurrentTimestamp(),
        createdBy: 'import',
        lastModifiedBy: 'import'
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
          
          console.log(`✅ Risk Group ${riskGroupId}에 기본 LevelTag 자동 할당 완료`);
        }
      } catch (levelTagError) {
        console.warn('LevelTag 자동 할당 실패:', levelTagError);
        // LevelTag 할당 실패해도 Risk Group 생성은 계속 진행
      }

      // 3. Risk 생성 (Risk Group에 연결)
      const riskId = generateRiskId();
      const risk: Risk = {
        id: riskId,
        riskGroupId: riskGroupId, // 🎯 연결 포인트
        name: fileName,
        total: 0,
        green: 0,
        yellow: 0,
        red: 0,
        neff: 0,
        version: 1,
        updated: getCurrentTimestamp(),
        status: settings?.status || 'Draft',
        note: settings?.note || `Imported from ${file.name}`,
        patientsPerYear: settings?.patientsPerYear || 1000,
        period: settings?.period || 1,
        currency: settings?.currency || '$',
        nextDueDate: settings?.nextDueDate || '',
        finalGoal: settings?.finalGoal || 'Successful Treatment',
        steps: [] // 하위 호환성을 위해 빈 배열
      };

      // 4. CSV/Excel → FMEAItem → FlatItem 변환 (riskGroupId 사용)
      const flatItems = await parseFile(file, riskGroupId);
      
      // 5. Risk Group의 riskCount 업데이트 (FlatItem에서 계산)
      const failureModeCount = flatItems.filter(item => !item.isFolder && item.level === 2).length;
      riskGroup.riskCount = failureModeCount;

      // 6. localStorage에 저장
      try {
        // 기존 데이터 로드
        const existingGroups = getRiskGroupsFromStorage();
        const existingRisks = getRisksFromStorage();
        const existingFlatItems = getFlatItemsFromStorage();

        // 새 데이터 추가
        const updatedGroups = [...existingGroups, riskGroup];
        const updatedRisks = [...existingRisks, risk];
        const updatedFlatItems = [...existingFlatItems, ...flatItems];

        // localStorage에 저장
        saveRiskGroupsToStorage(updatedGroups);
        saveRisksToStorage(updatedRisks);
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