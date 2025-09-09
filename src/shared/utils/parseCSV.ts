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
const mapRawDataToFMEAItems = (rawData: CSVRawData[], riskGroupId?: number): any[] => {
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

  // 🎯 Order 파싱 및 자동 번호 부여
  const itemsWithOrder: Array<{ item: CSVRawData; order: number; originalIndex: number; level: number }> = [];
  const itemsWithoutOrder: Array<{ item: CSVRawData; originalIndex: number; autoOrder?: number; level: number }> = [];
  
  validData.forEach((item, index) => {
    // 🎯 컬럼명으로 level 구분
    let level = 0;
    let order = 0;
    let name = '';
    let shouldAddToOrdered = false;
    
    // Level 0: Major Process
    if (item['Major Processes']) {
      level = 0;
      const majorProcess = String(item['Major Processes']).replace(/[\r\n\t]+/g, ' ').trim();
      // "숫자 - " 패턴 확인
      const orderMatch = majorProcess.match(/^(\d+)\s*-\s*/);
      if (orderMatch) {
        order = parseInt(orderMatch[1]) - 1; // 시스템은 0부터 시작하므로 -1
        name = majorProcess.replace(/^(\d+)\s*-\s*/, '').trim(); // 숫자 제거
        shouldAddToOrdered = true;
      } else {
        // Order가 없는 경우: 나중에 자동 번호 부여
        itemsWithoutOrder.push({ item, originalIndex: index, level: 0 });
      }
    }
    // Level 1: Step
    else if (item['Step']) {
      level = 1;
      const step = String(item['Step']).replace(/[\r\n\t]+/g, ' ').trim();
      // "숫자.숫자 - " 패턴 확인
      const orderMatch = step.match(/^(\d+)\.(\d+)\s*-\s*/);
      if (orderMatch) {
        const majorOrder = parseInt(orderMatch[1]) - 1; // Major Process order
        const stepOrder = parseInt(orderMatch[2]) - 1; // Step order
        order = stepOrder; // Step의 order는 해당 Major Process 내에서의 순서
        name = step.replace(/^(\d+\.\d+)\s*-\s*/, '').trim(); // 숫자 제거
        // Major Process order도 저장 (나중에 parentId 연결용)
        item.majorProcessOrder = majorOrder;
        shouldAddToOrdered = true;
      } else {
        // Order가 없는 경우: 나중에 자동 번호 부여
        itemsWithoutOrder.push({ item, originalIndex: index, level: 1 });
      }
    }
    // Level 2: Failure Mode
    else if (item['Potential Failure Modes']) {
      level = 2;
      const failureMode = String(item['Potential Failure Modes']).replace(/[\r\n\t]+/g, ' ').trim();
      // "숫자.숫자.숫자 - " 패턴 확인
      const orderMatch = failureMode.match(/^(\d+)\.(\d+)\.(\d+)\s*-\s*/);
      if (orderMatch) {
        const majorOrder = parseInt(orderMatch[1]) - 1; // Major Process order
        const stepOrder = parseInt(orderMatch[2]) - 1; // Step order
        const failureOrder = parseInt(orderMatch[3]) - 1; // Failure Mode order
        order = failureOrder; // Failure Mode의 order는 해당 Step 내에서의 순서
        name = failureMode.replace(/^(\d+\.\d+\.\d+)\s*-\s*/, '').trim(); // 숫자 제거
        // Major Process와 Step order도 저장 (나중에 parentId 연결용)
        item.majorProcessOrder = majorOrder;
        item.stepOrder = stepOrder;
        shouldAddToOrdered = true;
      } else {
        // Order가 없는 경우: 나중에 자동 번호 부여
        itemsWithoutOrder.push({ item, originalIndex: index, level: 2 });
      }
    }
    // 기타 컬럼이 있는 경우
    else {
      // Order가 없는 경우: 나중에 자동 번호 부여
      itemsWithoutOrder.push({ item, originalIndex: index, level: 0 });
    }
    
    // 🎯 Order가 있는 항목들 저장
    if (shouldAddToOrdered) {
      itemsWithOrder.push({ 
        item: { ...item, level, name }, 
        order, 
        originalIndex: index,
        level 
      });
    }
  });
  
  // 🎯 최대 Order 계산
  const maxOrder = itemsWithOrder.length > 0 
    ? Math.max(...itemsWithOrder.map(item => item.order))
    : 0;
  
  // 🎯 Order가 없는 항목들에 순차적 번호 부여
  let nextOrder = maxOrder + 1;
  itemsWithoutOrder.forEach(item => {
    item.autoOrder = nextOrder++;
  });
  
  // 🎯 모든 항목을 Order 순서대로 정렬
  const allItems = [
    ...itemsWithOrder,
    ...itemsWithoutOrder.map(item => ({ 
      item: item.item, 
      order: item.autoOrder!, // 🎯 autoOrder는 항상 존재함
      originalIndex: item.originalIndex 
    }))
  ].sort((a, b) => a.order - b.order);
  
  console.log('🔢 Order 파싱 결과:', {
    itemsWithOrder: itemsWithOrder.length,
    itemsWithoutOrder: itemsWithoutOrder.length,
    maxOrder,
    nextOrder: nextOrder - 1
  });
  
  const mappedItems = allItems.map(({ item, order }) => {
    // Major Process 추출 (첫 번째 컬럼에서)
    const majorProcessKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('major') || 
      key.toLowerCase().includes('process') ||
      key === 'Major Processes'
    );
    const majorProcess = majorProcessKey ? 
      String(item[majorProcessKey]).replace(/[\r\n\t]+/g, ' ').trim() : 
      'Unnamed Major Process';
    
    // 🎯 핵심 로그: Major Process 이름에서 인덱스 파싱 결과
    console.log(`🎯 [Major Process 파싱] "${majorProcess}" → Order: ${order}`);
    
    // Step 추출
    const step = item['Step'] ? 
      String(item['Step']).replace(/[\r\n\t]+/g, ' ').trim() : 
      'Unnamed Step';
    
    // SubStep 추출
    const subStepKey = Object.keys(item).find(key => 
      key.toLowerCase().includes('sub') && key.toLowerCase().includes('step')
    );
    const subStep = subStepKey ? 
      String(item[subStepKey]).replace(/[\r\n\t]+/g, ' ').trim() : '';
    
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
  
  // Major Process별로 정렬
  const sortedMajorProcesses = Array.from(majorProcessGroups.keys()).sort();
  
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
  console.log('🔄 [CONVERT] FMEAItem → FlatItem 변환 시작');
  console.log('📊 입력 FMEAItem 개수:', items.length);
  console.log('🆔 Risk Group ID:', riskGroupId);
  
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
    
    // 🎯 name에서 숫자 제거 (하이픈 이전 부분 제거)
    const cleanName = cleanMajorProcessName.replace(/^(\d+)\s*-\s*/, '').trim();
    
    // 🎯 파싱된 order를 그대로 사용 (시스템은 0부터 시작하므로 -1)
    const parsedOrder = parseInt(items[0].stepNumber) - 1; // "9 - Plan Approval" → 9-1 = 8
    
    // 🎯 핵심 로그: Major Process FlatItem 생성
    console.log(`🎯 [FlatItem 생성] "${cleanMajorProcessName}" → 순수 이름: "${cleanName}" → 파싱된 Order: ${items[0].stepNumber} → 시스템 Order: ${parsedOrder}`);
    
    const majorProcessItem: FlatItem = {
      id: generateFolderId(),
      riskGroupId,
      name: cleanName, // 🎯 순수한 이름만 저장 (숫자 제거)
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
      
      // 🎯 name에서 숫자 제거 (하이픈 이전 부분 제거)
      const cleanStepNameWithoutNumber = cleanStepName.replace(/^(\d+\.\d+)\s*-\s*/, '').trim();
      
      // 🎯 Step의 order는 해당 Major Process 내에서의 순서
      const stepOrderInProcess = stepOrder;
      
      const stepItem: FlatItem = {
        id: generateFolderId(),
        riskGroupId,
        name: cleanStepNameWithoutNumber, // 🎯 순수한 이름만 저장 (숫자 제거)
        level: 1,
        parentId: majorProcessItem.id,
        isFolder: true,
        order: stepOrderInProcess, // 🎯 Major Process 내에서의 순서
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
  
  console.log('✅ [CONVERT] FMEAItem → FlatItem 변환 완료');
  console.log('�� 생성된 FlatItem 개수:', flatItems.length);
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