import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { FMEAItem, FlatItem, TreeNodeData } from '../../entities/risk/model';
import { 
  generateFolderId,
  generateFailureModeId,
  generateUCID,
  setMaxIndexNo
} from './idGenerator';

// CSV 파일 파싱 함수
const parseCSV = (file: File, riskId?: number): Promise<FMEAItem[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      complete: (results) => {
        try {
          const data = mapRawDataToFMEAItems(results.data as CSVRawData[], riskId);
          resolve(data);
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

// Excel 파일 파싱 함수
const parseExcel = async (file: File, riskId?: number): Promise<FMEAItem[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        const fmeaData = mapRawDataToFMEAItems(rawData as CSVRawData[], riskId);
        resolve(fmeaData);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

// CSV 원본 데이터 타입 정의
interface CSVRawData {
  [key: string]: string | number | undefined;
  'Major Processes'?: string;
  'Step'?: string;
  'SubStep'?: string;
  'Sub Step'?: string;
  'Step #'?: string | number;
  'Step#'?: string | number;
  'Step Number'?: string | number;
  'Potential Failure Modes'?: string;
  'Potential Causes of Failure'?: string;
  'Potential Effects of Failure'?: string;
  'AVG O'?: string | number;
  'AVG S'?: string | number;
  'AVG D'?: string | number;
  'AVG RPN'?: string | number;
  'Rank Number'?: string | number;
  'Notes and Examples of Causes and Failures Compiled during the analysis'?: string;
}

// 🎯 1단계: 원시 데이터를 FMEA 항목으로 매핑
const mapRawDataToFMEAItems = (rawData: CSVRawData[], riskId?: number): FMEAItem[] => {
  // 유효한 데이터만 필터링 (step이 있는 항목만)
  const validData = rawData.filter((item: CSVRawData) => 
    item['Step'] && typeof item['Step'] === 'string' && item['Step'].trim()
  );
  
  // Step # 컬럼 자동 감지
  let stepNumberColumn: string | null = null;
  if (validData.length > 0) {
    const firstItem = validData[0];
    const possibleKeys = Object.keys(firstItem).filter(key => 
      key.toLowerCase().includes('step') && 
      (key.includes('#') || key.toLowerCase().includes('number'))
    );
    stepNumberColumn = possibleKeys.find(key => key.trim() === 'Step #') ||
                     possibleKeys.find(key => key.trim() === 'Step#') ||
                     possibleKeys.find(key => key.toLowerCase().includes('step') && key.toLowerCase().includes('number')) ||
                     possibleKeys[0] || null;
  }

  // Step # 값들 수집 및 자동 번호 생성
  const explicitStepNumbers = new Set<number>();
  const itemsWithStepNumbers: Array<{ item: CSVRawData; stepNumber: number | null; originalIndex: number }> = [];
  
  validData.forEach((item, index) => {
    let stepNumber: number | null = null;
    
    if (stepNumberColumn && item[stepNumberColumn]) {
      const rawValue = item[stepNumberColumn];
      const stepNumberValue = typeof rawValue === 'string' ? parseInt(rawValue, 10) : rawValue;
      
      if (!isNaN(stepNumberValue) && stepNumberValue > 0) {
        stepNumber = stepNumberValue;
        explicitStepNumbers.add(stepNumber);
      }
    }
    
    itemsWithStepNumbers.push({ item, stepNumber, originalIndex: index });
  });
  
  // 자동 번호 생성 (중복 방지)
  const itemsWithoutStepNumber = itemsWithStepNumbers.filter(item => item.stepNumber === null);
  const allUsedNumbers = new Set(explicitStepNumbers);
  const autoAssignedNumbers: number[] = [];
  
  let candidate = 1;
  for (let i = 0; i < itemsWithoutStepNumber.length; i++) {
    while (allUsedNumbers.has(candidate)) {
      candidate++;
    }
    autoAssignedNumbers.push(candidate);
    allUsedNumbers.add(candidate);
    candidate++;
  }
  
  let autoAssignIndex = 0;
  const generatedIds: string[] = [];
  
  const mappedItems = itemsWithStepNumbers.map(({ item, stepNumber }) => {
    const finalStepNumber = stepNumber !== null ? stepNumber : autoAssignedNumbers[autoAssignIndex++];
    const ucid = generateUCID();
    const failureModeId = `${finalStepNumber}_${ucid}`;
    generatedIds.push(failureModeId);
    
    return {
      itemId: failureModeId,
      stepNumber: finalStepNumber.toString(),
      majorProcesses: item['Major Processes'] || '',
      step: item['Step'] || '',
      substep: item['SubStep'] || item['Sub Step'] || undefined,
      potentialFailureModes: item['Potential Failure Modes'] || '',
      potentialCausesOfFailure: item['Potential Causes of Failure'] || '',
      potentialEffectsOfFailure: item['Potential Effects of Failure'] || '',
      avgO: parseFloat(item['AVG O'] as string) || 0,
      avgS: parseFloat(item['AVG S'] as string) || 0,
      avgD: parseFloat(item['AVG D'] as string) || 0,
      avgRPN: parseFloat(item['AVG RPN'] as string) || 0,
      rankNumber: parseInt(item['Rank Number'] as string, 10) || 0,
      notes: item['Notes and Examples of Causes and Failures Compiled during the analysis'] || ''
    };
  });
  
  // maxIndexNo 설정
  if (riskId && generatedIds.length > 0) {
    const indexNumbers = generatedIds.map(id => {
      const match = id.match(/^(\d+)_/);
      return match ? parseInt(match[1], 10) : 0;
    });
    const maxIndexFromGenerated = Math.max(...indexNumbers);
    setMaxIndexNo(maxIndexFromGenerated, riskId);
  }
  
  return mappedItems;
};

// 🎯 2단계: FMEAItem을 계층적 FlatItem으로 변환
export const convertFMEAItemsToFlatItems = (fmeaItems: FMEAItem[], riskId: number): FlatItem[] => {
  const flatItems: FlatItem[] = [];
  
  // Major Process별로 그룹화하고 정렬
  const majorProcessGroups = new Map<string, FMEAItem[]>();
  
  fmeaItems.forEach(item => {
    const majorProcess = item.majorProcesses;
    if (!majorProcessGroups.has(majorProcess)) {
      majorProcessGroups.set(majorProcess, []);
    }
    majorProcessGroups.get(majorProcess)!.push(item);
  });
  
  // Major Process 정렬 (숫자 있는 것 우선, 알파벳 순)
  const sortedMajorProcesses = Array.from(majorProcessGroups.entries()).sort(([a], [b]) => {
    const extractNumber = (name: string) => {
      const match = name.match(/^(\d+)\s*-?\s*/);
      return match ? { hasNumber: true, number: parseInt(match[1]), cleanName: name.replace(/^(\d+)\s*-?\s*/, '').trim() } :
                    { hasNumber: false, number: 0, cleanName: name };
    };
    
    const aInfo = extractNumber(a);
    const bInfo = extractNumber(b);
    
    if (aInfo.hasNumber && bInfo.hasNumber) return aInfo.number - bInfo.number;
    if (aInfo.hasNumber && !bInfo.hasNumber) return -1;
    if (!aInfo.hasNumber && bInfo.hasNumber) return 1;
    return aInfo.cleanName.localeCompare(bInfo.cleanName);
  });
  
  // 숫자 있는 것과 없는 것 구분하여 order 부여
  const numberedProcesses = sortedMajorProcesses.filter(([name]) => /^(\d+)\s*-?\s*/.test(name));
  const unnumberedProcesses = sortedMajorProcesses.filter(([name]) => !/^(\d+)\s*-?\s*/.test(name));
  
  // FlatItem 생성
  [...numberedProcesses, ...unnumberedProcesses].forEach(([majorProcessName, items], groupIndex) => {
    // Major Process 이름에서 번호 제거
    const cleanMajorProcessName = majorProcessName.replace(/^(\d+)\s*-?\s*/, '').trim();
    
    // Major Process order 계산
    let majorProcessOrder: number;
    if (groupIndex < numberedProcesses.length) {
      // 숫자 있는 항목들은 정렬된 순서대로 0, 1, 2...
      majorProcessOrder = groupIndex;
    } else {
      // 숫자 없는 항목들은 숫자 있는 항목들 다음부터
      majorProcessOrder = numberedProcesses.length + (groupIndex - numberedProcesses.length);
    }
    
    // Major Process FlatItem 생성
    const majorProcessItem: FlatItem = {
      id: generateFolderId(),
      riskId,
      name: cleanMajorProcessName,
      level: 0,
      parentId: null,
      isFolder: true,
      order: majorProcessOrder,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    flatItems.push(majorProcessItem);
    
    // Step별로 그룹화
    const stepGroups = new Map<string, FMEAItem[]>();
    items.forEach(item => {
      const stepKey = item.step || 'Unnamed Step';
      if (!stepGroups.has(stepKey)) {
        stepGroups.set(stepKey, []);
      }
      stepGroups.get(stepKey)!.push(item);
    });
    
    // Step FlatItem들 생성
    let stepOrder = 0;
    stepGroups.forEach((stepItems, stepName) => {
      const stepItem: FlatItem = {
        id: generateFolderId(),
        riskId,
        name: stepName,
        level: 1,
        parentId: majorProcessItem.id,
        isFolder: true,
        order: stepOrder++,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      flatItems.push(stepItem);
      
      // Failure Mode FlatItem들 생성
      stepItems.forEach((item, failureModeIndex) => {
        const failureItem: FlatItem = {
          id: item.itemId || generateFailureModeId(riskId),
          riskId,
          name: item.potentialFailureModes || `Failure Mode ${failureModeIndex + 1}`,
          level: 2,
          parentId: stepItem.id,
          isFolder: false,
          order: failureModeIndex,
          fmeaData: {
            potentialFailureModes: item.potentialFailureModes || '',
            potentialCausesOfFailure: item.potentialCausesOfFailure || '',
            potentialEffectsOfFailure: item.potentialEffectsOfFailure || '',
            avgO: item.avgO || 0,
            avgS: item.avgS || 0,
            avgD: item.avgD || 0,
            avgRPN: item.avgRPN || 0,
            rankNumber: item.rankNumber || 0,
            notes: item.notes || ''
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        flatItems.push(failureItem);
      });
    });
  });
  
  return flatItems;
};

// 🎯 간소화된 파일 파싱 함수
export const parseFile = async (file: File, riskId?: number): Promise<FlatItem[]> => {
  try {
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    let fmeaItems: FMEAItem[] = [];
    
    if (fileExtension === 'csv') {
      fmeaItems = await parseCSV(file, riskId);
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      fmeaItems = await parseExcel(file, riskId);
    } else {
      throw new Error('지원되지 않는 파일 형식입니다. .csv 또는 .xlsx 파일만 업로드해주세요.');
    }
    
    if (!riskId) {
      throw new Error('Risk ID가 필요합니다.');
    }
    
    return convertFMEAItemsToFlatItems(fmeaItems, riskId);
  } catch (error) {
    console.error('파일 파싱 오류:', error);
    throw error;
  }
};

export const parseCSVFile = (file: File, riskId?: number): Promise<FlatItem[]> => {
  return parseFile(file, riskId);
};

export const parseExcelFile = (file: File, riskId?: number): Promise<FlatItem[]> => {
  return parseFile(file, riskId);
}; 