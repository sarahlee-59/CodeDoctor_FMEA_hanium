import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { FlatItem } from '../../entities/flatItem';
import type { FMEAItem } from '../../entities/fmeaData';
import type { TreeNodeData } from '../types/tree';
import { 
  generateFolderId,
  generateFailureModeId,
  generateUCID,
  setMaxIndexNo
} from './flatItemIdGenerator';
import { 
  getFMEAItemsFromStorage, 
  saveFMEAItemsToStorage 
} from '../../entities/fmeaData';

// CSV 파일 파싱 함수
const parseCSV = (file: File, riskGroupId?: number): Promise<FMEAItem[]> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      complete: (results) => {
        try {
          const data = mapRawDataToFMEAItems(results.data as CSVRawData[], riskGroupId);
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
const parseExcel = async (file: File, riskGroupId?: number): Promise<FMEAItem[]> => {
  console.log('🔍 [PARSE EXCEL] Excel 파일 파싱 시작');
  console.log('📁 파일 정보:', { name: file.name, size: file.size, type: file.type });
  console.log('🆔 Risk Group ID:', riskGroupId);
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        console.log('📖 [PARSE EXCEL] FileReader 로드 완료');
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        
        console.log('✅ [PARSE EXCEL] Excel 파일 파싱 완료');
        console.log('📊 시트 정보:', { 
          sheetName, 
          totalSheets: workbook.SheetNames.length,
          rawDataLength: rawData.length 
        });
        
        if (rawData.length > 0) {
          console.log('📋 첫 번째 행 데이터 샘플:', rawData[0]);
        }
        
        console.log('🔄 [PARSE EXCEL] FMEAItem 변환 시작');
        const fmeaData = mapRawDataToFMEAItems(rawData as CSVRawData[], riskGroupId);
        console.log('✅ [PARSE EXCEL] FMEAItem 변환 완료, 개수:', fmeaData.length);
        
        resolve(fmeaData);
      } catch (error) {
        console.error('❌ [PARSE EXCEL] Excel 파일 파싱 오류:', error);
        reject(error);
      }
    };
    reader.onerror = (error) => {
      console.error('❌ [PARSE EXCEL] FileReader 오류:', error);
      reject(error);
    };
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
const mapRawDataToFMEAItems = (rawData: CSVRawData[], riskGroupId?: number): FMEAItem[] => {
  console.log('🔄 [MAP DATA] FMEAItem 매핑 시작');
  console.log('📊 원시 데이터 개수:', rawData.length);
  
  // 유효한 데이터만 필터링 (step이 있는 항목만)
  const validData = rawData.filter((item: CSVRawData) => 
    item['Step'] && typeof item['Step'] === 'string' && item['Step'].trim()
  );
  
  console.log('✅ 유효한 데이터 필터링 완료:', validData.length);
  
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
      
      if (typeof stepNumberValue === 'number' && !isNaN(stepNumberValue) && stepNumberValue > 0) {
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
    
    // Major Process 추출 (첫 번째 컬럼에서)
    const majorProcessKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('major') || 
      key.toLowerCase().includes('process') ||
      key === 'Major Processes'
    );
    const majorProcess = majorProcessKey ? item[majorProcessKey] : 'Unnamed Major Process';
    
    // Step 추출
    const step = item['Step'] || 'Unnamed Step';
    
    // SubStep 추출
    const subStepKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('sub') && key.toLowerCase().includes('step')
    );
    const subStep = subStepKey ? item[subStepKey] : '';
    
    // Potential Failure Modes 추출
    const failureModesKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('failure') && key.toLowerCase().includes('mode')
    );
    const potentialFailureModes = failureModesKey ? item[failureModesKey] : 'Unnamed Failure Mode';
    
    // Potential Causes of Failure 추출
    const causesKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('cause') && key.toLowerCase().includes('failure')
    );
    const potentialCausesOfFailure = causesKey ? item[causesKey] : '';
    
    // Potential Effects of Failure 추출
    const effectsKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('effect') && key.toLowerCase().includes('failure')
    );
    const potentialEffectsOfFailure = effectsKey ? item[effectsKey] : '';
    
    // AVG O, S, D, RPN 추출
    const avgO = item['AVG O'] || 0;
    const avgS = item['AVG S'] || 0;
    const avgD = item['AVG D'] || 0;
    const avgRPN = item['AVG RPN'] || 0;
    
    // Rank Number 추출
    const rankNumber = item['Rank Number'] || 0;
    
    // Notes 추출
    const notesKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('note') || key.toLowerCase().includes('example')
    );
    const notes = notesKey ? item[notesKey] : '';
    
    // 고유 ID 생성 - generateUCID() 대신 generateFailureModeId 사용
    // itemId는 여기서 생성하지 않고 convertFMEAItemsToFlatItems에서 생성
    const itemId = ''; // ID는 나중에 생성
    generatedIds.push(itemId);
    
    return {
      itemId,
      majorProcesses: typeof majorProcess === 'string' ? majorProcess : String(majorProcess),
      step: typeof step === 'string' ? step : String(step),
      substep: typeof subStep === 'string' ? subStep : String(subStep),
      stepNumber: String(finalStepNumber),
      stepOrder: finalStepNumber, // 🎯 stepOrder 필드에 Excel의 'Step #' 값 설정
      potentialFailureModes: typeof potentialFailureModes === 'string' ? potentialFailureModes : String(potentialFailureModes),
      potentialCausesOfFailure: typeof potentialCausesOfFailure === 'string' ? potentialCausesOfFailure : String(potentialCausesOfFailure),
      potentialEffectsOfFailure: typeof potentialEffectsOfFailure === 'string' ? potentialEffectsOfFailure : String(potentialEffectsOfFailure),
      avgO: typeof avgO === 'number' ? avgO : Number(avgO) || 0,
      avgS: typeof avgS === 'number' ? avgS : Number(avgS) || 0,
      avgD: typeof avgD === 'number' ? avgD : Number(avgD) || 0,
      avgRPN: typeof avgRPN === 'number' ? avgRPN : Number(avgRPN) || 0,
      rankNumber: typeof rankNumber === 'number' ? rankNumber : Number(rankNumber) || 0,
      notes: typeof notes === 'string' ? notes : String(notes)
    };
  });
  
  // Major Process별로 그룹화
  const majorProcessGroups = new Map<string, FMEAItem[]>();
  mappedItems.forEach(item => {
    const majorProcessKey = item.majorProcesses;
    if (!majorProcessGroups.has(majorProcessKey)) {
      majorProcessGroups.set(majorProcessKey, []);
    }
    majorProcessGroups.get(majorProcessKey)!.push(item);
  });
  
  // Major Process별로 정렬
  const sortedMajorProcesses = Array.from(majorProcessGroups.keys()).sort();
  
  // 정렬된 순서로 FMEA 항목 재구성
  const sortedItems: FMEAItem[] = [];
  sortedMajorProcesses.forEach(majorProcess => {
    const items = majorProcessGroups.get(majorProcess)!;
    // Step Number로 정렬 (문자열을 숫자로 변환)
    items.sort((a, b) => parseInt(a.stepNumber) - parseInt(b.stepNumber));
    sortedItems.push(...items);
  });
  
  return sortedItems;
};

// 🎯 2단계: FMEA 항목을 FlatItem으로 변환 (FMEAItem은 별도 저장)
const convertFMEAItemsToFlatItems = (items: FMEAItem[], riskGroupId: number): FlatItem[] => {
  console.log('🔄 [CONVERT] FMEAItem → FlatItem 변환 시작');
  console.log('📊 입력 FMEAItem 개수:', items.length);
  console.log('🆔 Risk Group ID:', riskGroupId);
  
  const flatItems: FlatItem[] = [];
  
  // Major Process별로 그룹화
  const majorProcessGroups = new Map<string, FMEAItem[]>();
  items.forEach(item => {
    const majorProcessKey = item.majorProcesses;
    if (!majorProcessGroups.has(majorProcessKey)) {
      majorProcessGroups.set(majorProcessKey, []);
    }
    majorProcessGroups.get(majorProcessKey)!.push(item);
  });
  
  // Major Process FlatItem들 생성
  let majorProcessOrder = 0;
  majorProcessGroups.forEach((items, majorProcessName) => {
    const cleanMajorProcessName = majorProcessName.trim();
    const majorProcessItem: FlatItem = {
      id: generateFolderId(),
      riskGroupId,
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
        riskGroupId,
        name: stepName,
        level: 1,
        parentId: majorProcessItem.id,
        isFolder: true,
        order: stepOrder++,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      flatItems.push(stepItem);
      
      // Failure Mode FlatItem들 생성 (fmeaData 제거)
      stepItems.forEach((item, failureModeIndex) => {
        const failureItem: FlatItem = {
          id: generateFailureModeId(riskGroupId), // 🎯 항상 generateFailureModeId 사용
          riskGroupId,
          name: item.potentialFailureModes || `Failure Mode ${failureModeIndex + 1}`,
          level: 2,
          parentId: stepItem.id,
          isFolder: false,
          order: failureModeIndex,
          stepOrder: parseInt(item.stepNumber) || 0, // 🎯 문자열을 숫자로 변환
          // fmeaData 제거 - FMEAItem으로 분리
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        flatItems.push(failureItem);
        
        // FMEAItem 별도 생성 및 저장
        const fmeaItem: FMEAItem = {
          id: failureItem.id, // FlatItem과 같은 ID 사용
          riskGroupId,
          flatItemId: failureItem.id, // 자기 자신을 참조
          potentialFailureModes: item.potentialFailureModes || '',
          potentialCausesOfFailure: item.potentialCausesOfFailure || '',
          potentialEffectsOfFailure: item.potentialEffectsOfFailure || '',
          avgO: item.avgO || 1,
          avgS: item.avgS || 1,
          avgD: item.avgD || 1,
          avgRPN: item.avgRPN || 1,
          rankNumber: item.rankNumber || 0,
          notes: item.notes || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        // FMEAItem을 저장소에 저장
        const existingFMEAs = getFMEAItemsFromStorage();
        const updatedFMEAs = [...existingFMEAs, fmeaItem];
        saveFMEAItemsToStorage(updatedFMEAs);
      });
    });
  });
  
  console.log('✅ [CONVERT] FMEAItem → FlatItem 변환 완료');
  console.log('📊 생성된 FlatItem 개수:', flatItems.length);
  console.log('📊 FlatItem 구조:');
  console.log('  - Major Process (level 0):', flatItems.filter(item => item.level === 0).length);
  console.log('  - Step (level 1):', flatItems.filter(item => item.level === 1).length);
  console.log('  - Failure Mode (level 2):', flatItems.filter(item => item.level === 2).length);
  console.log('📊 FMEAItem도 별도로 저장 완료');
  
  return flatItems;
};

// 🎯 간소화된 파일 파싱 함수
export const parseFile = async (file: File, riskGroupId?: number): Promise<FlatItem[]> => {
  console.log('🚀 [PARSE FILE] 파일 파싱 시작');
  console.log('📁 파일 정보:', { name: file.name, size: file.size, type: file.type });
  console.log('🆔 Risk Group ID:', riskGroupId);
  
  try {
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    console.log('📋 파일 확장자:', fileExtension);
    
    let fmeaItems: FMEAItem[] = [];
    
    if (fileExtension === 'csv') {
      console.log('📄 CSV 파일 파싱 시작');
      fmeaItems = await parseCSV(file, riskGroupId);
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      console.log('📊 Excel 파일 파싱 시작');
      fmeaItems = await parseExcel(file, riskGroupId);
    } else {
      throw new Error('지원되지 않는 파일 형식입니다. .csv 또는 .xlsx 파일만 업로드해주세요.');
    }
    
    console.log('✅ 파일 파싱 완료, FMEAItem 개수:', fmeaItems.length);
    
    if (!riskGroupId) {
      throw new Error('Risk Group ID가 필요합니다.');
    }
    
    console.log('🔄 FlatItem 변환 시작');
    const result = convertFMEAItemsToFlatItems(fmeaItems, riskGroupId);
    console.log('✅ [PARSE FILE] 전체 파싱 완료, FlatItem 개수:', result.length);
    
    return result;
  } catch (error) {
    console.error('❌ [PARSE FILE] 파일 파싱 오류:', error);
    throw error;
  }
};

export const parseCSVFile = (file: File, riskGroupId?: number): Promise<FlatItem[]> => {
  return parseFile(file, riskGroupId);
};

export const parseExcelFile = (file: File, riskGroupId?: number): Promise<FlatItem[]> => {
  return parseFile(file, riskGroupId);
}; 