import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { FlatItem } from '../../entities/flatItem';
import type { FMEAItem } from '../../entities/fmeaData';
// import type { TreeNodeData } from '../types/tree';
import {
  getFMEAItemsFromStorage,
  saveFMEAItemsToStorage
} from '../../entities/fmeaData';
import {
  generateFailureModeId
  // generateUCID,
  // setMaxIndexNo
  ,
























  generateFolderId
} from './flatItemIdGenerator';

// CSV 파일 파싱 함수
const parseCSV = (file: File, riskGroupId?: number): Promise<any[]> => {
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
const parseExcel = async (file: File, riskGroupId?: number): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        
        const fmeaData = mapRawDataToFMEAItems(rawData as CSVRawData[], riskGroupId);
        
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
const mapRawDataToFMEAItems = (rawData: CSVRawData[], _riskGroupId?: number): any[] => {
  
  if (rawData.length === 0) return [];
  
  // 🎯 컬럼명 자동 감지
  const firstRow = rawData[0];
  const columnKeys = Object.keys(firstRow);
  
  // Major Process 컬럼 감지
  const majorProcessKey = columnKeys.find(key => 
    key.toLowerCase().includes('major') && key.toLowerCase().includes('process')
  ) || columnKeys.find(key => 
    key.toLowerCase() === 'process' || key.toLowerCase() === 'processes'
  ) || 'Major Processes';
  
  // Step 컬럼 감지
  const stepKey = columnKeys.find(key => 
    key.toLowerCase() === 'step' && !key.toLowerCase().includes('sub')
  ) || 'Step';
  
  // SubStep 컬럼 감지
  const subStepKey = columnKeys.find(key => 
    key.toLowerCase().includes('sub') && key.toLowerCase().includes('step')
  );
  
  // Failure Mode 컬럼 감지
  const failureModeKey = columnKeys.find(key => 
    key.toLowerCase().includes('failure') && key.toLowerCase().includes('mode')
  ) || 'Potential Failure Modes';
  
  // Cause 컬럼 감지
  const causeKey = columnKeys.find(key => 
    key.toLowerCase().includes('cause') && key.toLowerCase().includes('failure')
  ) || 'Potential Causes of Failure';
  
  // Effect 컬럼 감지
  const effectKey = columnKeys.find(key => 
    key.toLowerCase().includes('effect') && key.toLowerCase().includes('failure')
  ) || 'Potential Effects of Failure';
  
  // O, S, D 컬럼 감지
  const oKey = columnKeys.find(key => 
    key.toLowerCase().includes('avg') && key.toLowerCase().includes('o')
  ) || columnKeys.find(key => key.toLowerCase() === 'o') || 'AVG O';
  
  const sKey = columnKeys.find(key => 
    key.toLowerCase().includes('avg') && key.toLowerCase().includes('s')
  ) || columnKeys.find(key => key.toLowerCase() === 's') || 'AVG S';
  
  const dKey = columnKeys.find(key => 
    key.toLowerCase().includes('avg') && key.toLowerCase().includes('d')
  ) || columnKeys.find(key => key.toLowerCase() === 'd') || 'AVG D';
  
  // RPN 컬럼 감지
  const rpnKey = columnKeys.find(key => 
    key.toLowerCase().includes('rpn')
  ) || 'AVG RPN';
  
  // Rank 컬럼 감지
  const rankKey = columnKeys.find(key => 
    key.toLowerCase().includes('rank')
  ) || 'Rank Number';
  
  // Notes 컬럼 감지
  const notesKey = columnKeys.find(key => 
    key.toLowerCase().includes('note') || key.toLowerCase().includes('example')
  ) || 'Notes and Examples of Causes and Failures Compiled during the analysis';
  
  // 유효한 데이터만 필터링 (Failure Mode가 있는 항목만)
  const validData = rawData.filter((item: CSVRawData) => {
    const hasFailureMode = item[failureModeKey] && String(item[failureModeKey]).trim();
    return hasFailureMode;
  });
  
  // 🎯 각 행은 하나의 Failure Mode를 나타냄
  // Major Process와 Step 정보는 각 행에 포함되어 있음
  const allItems = validData.map((item, index) => ({
    item,
    order: index,
    originalIndex: index,
    // 감지된 컬럼 키들을 함께 전달
    columnKeys: {
      majorProcessKey,
      stepKey,
      subStepKey,
      failureModeKey,
      causeKey,
      effectKey,
      oKey,
      sKey,
      dKey,
      rpnKey,
      rankKey,
      notesKey
    }
  }));
  
  
  const mappedItems = allItems.map(({ item, order, columnKeys }) => {
    // 🎯 감지된 컬럼 키를 사용하여 데이터 추출
    const majorProcess = item[columnKeys.majorProcessKey] ? 
      String(item[columnKeys.majorProcessKey]).replace(/[\r\n\t]+/g, ' ').trim() : 
      'Unnamed Major Process';
    
    const step = item[columnKeys.stepKey] ? 
      String(item[columnKeys.stepKey]).replace(/[\r\n\t]+/g, ' ').trim() : 
      'Unnamed Step';
    
    const subStep = columnKeys.subStepKey && item[columnKeys.subStepKey] ? 
      String(item[columnKeys.subStepKey]).replace(/[\r\n\t]+/g, ' ').trim() : '';
    
    const potentialFailureModes = item[columnKeys.failureModeKey] ? 
      String(item[columnKeys.failureModeKey]).replace(/[\r\n\t]+/g, ' ').trim() : 
      'Unnamed Failure Mode';
    
    const potentialCausesOfFailure = item[columnKeys.causeKey] ? 
      String(item[columnKeys.causeKey]).replace(/[\r\n\t]+/g, ' ').trim() : '';
    
    const potentialEffectsOfFailure = item[columnKeys.effectKey] ? 
      String(item[columnKeys.effectKey]).replace(/[\r\n\t]+/g, ' ').trim() : '';
    
    // O, S, D, RPN 추출
    const avgO = item[columnKeys.oKey] || 0;
    const avgS = item[columnKeys.sKey] || 0;
    const avgD = item[columnKeys.dKey] || 0;
    const avgRPN = item[columnKeys.rpnKey] || 0;
    
    // Rank Number 추출
    const rankNumber = item[columnKeys.rankKey] || 0;
    
    // Notes 추출
    const notes = item[columnKeys.notesKey] ? 
      String(item[columnKeys.notesKey]).replace(/[\r\n\t]+/g, ' ').trim() : '';
    
    const result = {
      itemId: '', // ID는 나중에 생성
      majorProcesses: typeof majorProcess === 'string' ? majorProcess : String(majorProcess),
      step: typeof step === 'string' ? step : String(step),
      substep: typeof subStep === 'string' ? subStep : String(subStep),
      stepNumber: String(order), // 🎯 파싱된 Order 사용
      stepOrder: order, // 🎯 파싱된 Order 사용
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
    
    return result;
  });
  
  // Major Process별로 그룹화
  const majorProcessGroups = new Map<string, any[]>();
  mappedItems.forEach(item => {
    const majorProcessKey = item.majorProcesses.replace(/[\r\n\t]+/g, ' ').trim();
    if (!majorProcessGroups.has(majorProcessKey)) {
      majorProcessGroups.set(majorProcessKey, []);
    }
    majorProcessGroups.get(majorProcessKey)!.push(item);
  });
  
  // Major Process별로 정렬 (숫자 기준)
  const sortedMajorProcesses = Array.from(majorProcessGroups.keys()).sort((a, b) => {
    // "12 - Day N Treatment" 형식에서 숫자 추출
    const numA = parseInt(a.match(/^(\d+)/)?.[1] || '999');
    const numB = parseInt(b.match(/^(\d+)/)?.[1] || '999');
    return numA - numB;
  });
  
  // 정렬된 순서로 FMEA 항목 재구성
  const sortedItems: any[] = [];
  sortedMajorProcesses.forEach(majorProcess => {
    const items = majorProcessGroups.get(majorProcess)!;
    // Step Number로 정렬 (문자열을 숫자로 변환)
    items.sort((a, b) => parseInt(a.stepNumber) - parseInt(b.stepNumber));
    sortedItems.push(...items);
  });
  
  return sortedItems;
};

// 🎯 2단계: FMEA 항목을 FlatItem으로 변환 (FMEAItem은 별도 저장)
const convertFMEAItemsToFlatItems = (items: any[], riskGroupId: number): FlatItem[] => {
  
  const flatItems: FlatItem[] = [];
  
  // Major Process별로 그룹화
  const majorProcessGroups = new Map<string, any[]>();
  items.forEach(item => {
    const majorProcessKey = item.majorProcesses.replace(/[\r\n\t]+/g, ' ').trim();
    
    if (!majorProcessGroups.has(majorProcessKey)) {
      majorProcessGroups.set(majorProcessKey, []);
    }
    majorProcessGroups.get(majorProcessKey)!.push(item);
  });
  
  // Major Process FlatItem들 생성
  majorProcessGroups.forEach((items, majorProcessName) => {
    const cleanMajorProcessName = majorProcessName.replace(/[\r\n\t]+/g, ' ').trim();
    
    // 🎯 숫자 추출 및 order 계산
    const orderMatch = cleanMajorProcessName.match(/^(\d+)\s*-\s*/);
    let parsedOrder = 0;
    let cleanName = cleanMajorProcessName;
    
    if (orderMatch) {
      parsedOrder = parseInt(orderMatch[1]) - 1; // 시스템은 0부터 시작하므로 -1
      // 번호는 유지하고 정규화 (예: "12 - Day N Treatment")
      const number = parseInt(orderMatch[1]);
      const nameWithoutNumber = cleanMajorProcessName.replace(/^(\d+)\s*-\s*/, '').trim();
      cleanName = `${number} - ${nameWithoutNumber}`;
    } else {
      // Order가 없으면 stepNumber 사용
      parsedOrder = parseInt(items[0].stepNumber);
    }
    
    const majorProcessItem: FlatItem = {
      id: generateFolderId(),
      riskGroupId,
      name: cleanName, // 🎯 번호 포함한 이름 저장
      level: 0,
      parentId: null,
      isFolder: true,
      order: parsedOrder, // 🎯 파싱된 order 사용 (시스템은 0부터 시작)
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    flatItems.push(majorProcessItem);
    
    // Step별로 그룹화
    const stepGroups = new Map<string, any[]>();
    items.forEach(item => {
      const stepKey = item.step ? 
        item.step.replace(/[\r\n\t]+/g, ' ').trim() : 
        'Unnamed Step';
      if (!stepGroups.has(stepKey)) {
        stepGroups.set(stepKey, []);
      }
      stepGroups.get(stepKey)!.push(item);
    });
    
    // Step FlatItem들 생성
    let stepOrder = 0;
    stepGroups.forEach((stepItems, stepName) => {
      const cleanStepName = stepName.replace(/[\r\n\t]+/g, ' ').trim();
      
      // 🎯 Step 이름에서 번호 제거 (숫자.숫자 - 패턴 제거)
      const finalStepName = cleanStepName.replace(/^(\d+\.\d+)\s*-\s*/, '').trim();
      
      const stepItem: FlatItem = {
        id: generateFolderId(),
        riskGroupId,
        name: finalStepName, // 🎯 번호 없이 이름만 저장
        level: 1,
        parentId: majorProcessItem.id,
        isFolder: true,
        order: stepOrder, // 🎯 Major Process 내에서의 순서
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      flatItems.push(stepItem);
      
      stepOrder++; // 🎯 Step 순서 증가
      
      // Failure Mode FlatItem들 생성
      stepItems.forEach((item, failureModeIndex) => {
        const failureItem: FlatItem = {
          id: generateFailureModeId(riskGroupId),
          riskGroupId,
          name: item.potentialFailureModes || `Failure Mode ${failureModeIndex + 1}`,
          level: 2,
          parentId: stepItem.id,
          isFolder: false,
          order: failureModeIndex,
          stepOrder: parseInt(item.stepNumber) || 0,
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
  
  return flatItems;
};

// 🎯 간소화된 파일 파싱 함수
export const parseFile = async (file: File, riskGroupId?: number): Promise<FlatItem[]> => {
  try {
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    let fmeaItems: FMEAItem[] = [];
    
    if (fileExtension === 'csv') {
      fmeaItems = await parseCSV(file, riskGroupId);
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      fmeaItems = await parseExcel(file, riskGroupId);
    } else {
      throw new Error('지원되지 않는 파일 형식입니다. .csv 또는 .xlsx 파일만 업로드해주세요.');
    }
    
    
    if (!riskGroupId) {
      throw new Error('Risk Group ID가 필요합니다.');
    }
    
    const result = convertFMEAItemsToFlatItems(fmeaItems, riskGroupId);
    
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