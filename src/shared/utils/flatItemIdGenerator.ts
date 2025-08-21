/**
 * 🎯 FlatItem ID 생성기
 * FlatItem의 Failure Mode ID (1_Ax7B, 2_Bn8C...)를 생성합니다.
 */

// Risk별 maxIndexNo를 localStorage에서 관리
const STORAGE_KEY_PREFIX = 'fmea_maxIndexNo_risk_';

const getCurrentMaxIndexNoFromStorage = (riskId?: number): number => {
  try {
    // riskId가 없으면 전역 키 사용 (하위 호환성)
    const key = riskId ? `${STORAGE_KEY_PREFIX}${riskId}` : 'fmea_currentMaxIndexNo';
    const stored = localStorage.getItem(key);
    return stored ? parseInt(stored, 10) : 0;
  } catch (error) {
    console.warn('localStorage read error, using default value:', error);
    return 0;
  }
};

const setCurrentMaxIndexNoToStorage = (value: number, riskId?: number): void => {
  try {
    // riskId가 없으면 전역 키 사용 (하위 호환성)
    const key = riskId ? `${STORAGE_KEY_PREFIX}${riskId}` : 'fmea_currentMaxIndexNo';
    localStorage.setItem(key, value.toString());
  } catch (error) {
    console.warn('localStorage write error:', error);
  }
};

// 생성된 폴더 ID 저장소 (중복 방지)
const generatedFolderIds = new Set<string>();

/**
 * 통합 4자리 ID 생성 (0-9, A-Z, a-z 조합)
 * 총 62^4 = 14,776,336개 조합 가능
 * 모든 ID 생성에 이 함수 하나만 사용
 */
export function generateUCID(): string {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars[Math.floor(Math.random() * 62)];
  }
  
  console.log('🔤 [ID GENERATOR] UCID 생성:', result);
  
  return result;
}

/**
 * 통합 Failure Mode ID 생성 (localStorage 기반)
 * parseCSV, FailureModesView, RiskStepsView 모두 이 함수 사용
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 * @returns {string} ${indexNo}_${UCID} 형식의 Failure Mode ID
 */
export function generateFailureModeId(riskId?: number): string {
  const currentMaxIndexNo = getCurrentMaxIndexNoFromStorage(riskId);
  const newIndexNo = currentMaxIndexNo + 1;
  setCurrentMaxIndexNoToStorage(newIndexNo, riskId);
  
  const ucid = generateUCID();
  const result = `${newIndexNo}_${ucid}`;
  
  console.log('🆔 [ID GENERATOR] Failure Mode ID 생성:', {
    riskId,
    currentMaxIndexNo,
    newIndexNo,
    ucid,
    result
  });
  
  return result;
}

/**
 * 배치로 여러 Failure Mode ID 생성 (연속된 indexNo 사용)
 * parseCSV에서 대량 데이터 처리 시 효율적
 * @param count 생성할 ID 개수
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 * @returns {string[]} 생성된 Failure Mode ID 배열
 */
export function generateFailureModeIdBatch(count: number, riskId?: number): string[] {
  const ids: string[] = [];
  let currentMaxIndexNo = getCurrentMaxIndexNoFromStorage(riskId);
  
  for (let i = 0; i < count; i++) {
    currentMaxIndexNo += 1;
    const ucid = generateUCID();
    ids.push(`${currentMaxIndexNo}_${ucid}`);
  }
  setCurrentMaxIndexNoToStorage(currentMaxIndexNo, riskId);
  return ids;
}

/**
 * 기존 게시글 ID들로부터 최대 indexNo 초기화
 * @param existingPostIds 기존 게시글 ID 배열
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 */
export function initializeMaxIndexNo(existingPostIds: string[], riskId?: number): void {
  const indexNumbers = existingPostIds
    .map(id => {
      const match = id.match(/^(\d+)_/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(num => num > 0);

  const maxIndexNo = indexNumbers.length > 0 ? Math.max(...indexNumbers) : 0;
  setCurrentMaxIndexNoToStorage(maxIndexNo, riskId);
}

/**
 * 현재 최대 indexNo 조회
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 * @returns {number} 현재 최대 indexNo 값
 */
export function getCurrentMaxIndexNo(riskId?: number): number {
  return getCurrentMaxIndexNoFromStorage(riskId);
}

/**
 * 다음에 생성될 indexNo 미리 조회 (실제 생성하지 않음)
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 * @returns {number} 다음 indexNo 값
 */
export function getNextIndexNo(riskId?: number): number {
  return getCurrentMaxIndexNoFromStorage(riskId) + 1;
}

/**
 * 최대 indexNo 수동 설정 (테스트나 특별한 경우에만 사용)
 * @param newMaxIndexNo 새로운 최대 indexNo 값
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 */
export function setMaxIndexNo(newMaxIndexNo: number, riskId?: number): void {
  if (newMaxIndexNo >= 0) {
    setCurrentMaxIndexNoToStorage(newMaxIndexNo, riskId);
  }
}

/**
 * 새 파일 임포트 시 indexNo 초기화
 * 새로운 CSV/Excel 파일을 처리할 때 호출
 * @param riskId Risk ID (선택사항, 없으면 전역 관리)
 */
export function resetMaxIndexNo(riskId?: number): void {
  setCurrentMaxIndexNoToStorage(0, riskId);
  if (!riskId) {
  generatedFolderIds.clear(); // 폴더 ID 저장소도 초기화
  }
}

/**
 * ID에서 indexNo 추출 (parseCSV, FailureModesView에서 사용)
 * @param id 게시글 ID
 * @returns {number | null} indexNo 또는 null
 */
export function extractIndexNo(id: string): number | null {
  const match = id.match(/^(\d+)_/);
  return match ? parseInt(match[1], 10) : null;
}



/**
 * 폴더용 ID 생성 (중복 방지 포함)
 * Major Process, Step 등 폴더 구조에 사용
 * @param maxRetries 최대 재시도 횟수 (기본값: 10)
 * @returns {string} 중복되지 않는 폴더 ID
 */
export function generateFolderId(maxRetries: number = 10): string {
  for (let i = 0; i < maxRetries; i++) {
    const folderId = `folder_${generateUCID()}`;
    
    if (!generatedFolderIds.has(folderId)) {
      generatedFolderIds.add(folderId);
      return folderId;
    }
  }
  
  // 만약 10번 시도해도 중복이면 timestamp 추가
  const timestamp = Date.now().toString(36).slice(-4);
  const fallbackId = `folder_${timestamp}`;
  generatedFolderIds.add(fallbackId);
  return fallbackId;
}

/**
 * 기존 폴더 ID들을 저장소에 등록 (중복 방지용)
 * @param existingFolderIds 기존 폴더 ID 배열
 */
export function registerExistingFolderIds(existingFolderIds: string[]): void {
  existingFolderIds
    .filter(id => id.startsWith('folder_'))
    .forEach(id => generatedFolderIds.add(id));
}

/**
 * Step Group ID 생성 (폴더용)
 * @returns {string} 생성된 Step Group ID
 */
export function generateStepGroupId(): string {
  return generateFolderId();
}

/**
 * Step ID 생성 (Failure Mode용)
 * @param riskId Risk ID (선택사항)
 * @returns {string} 생성된 Step ID
 */
export function generateStepId(riskId?: number): string {
  return generateFailureModeId(riskId);
}

/**
 * ID가 폴더인지 확인
 */
export function isFolderId(id: string): boolean {
  return id.startsWith('folder_');
}

/**
 * ID가 Failure Mode인지 확인 (숫자로 시작)
 */
export function isFailureModeId(id: string): boolean {
  return /^\d+_/.test(id);
}

/**
 * Risk별 maxIndexNo 상태 조회 (디버깅용)
 * @param riskId Risk ID
 * @returns Risk별 maxIndexNo 정보
 */
export function getRiskIndexNoStatus(riskId: number): {
  riskId: number;
  currentMaxIndexNo: number;
  nextIndexNo: number;
  storageKey: string;
} {
  const currentMaxIndexNo = getCurrentMaxIndexNoFromStorage(riskId);
  return {
    riskId,
    currentMaxIndexNo,
    nextIndexNo: currentMaxIndexNo + 1,
    storageKey: `${STORAGE_KEY_PREFIX}${riskId}`
  };
}

/**
 * 모든 Risk의 maxIndexNo 상태 조회 (디버깅용)
 * @returns 모든 Risk의 maxIndexNo 상태 배열
 */
export function getAllRiskIndexNoStatus(): Array<{
  riskId: number;
  currentMaxIndexNo: number;
  nextIndexNo: number;
  storageKey: string;
}> {
  const statuses: Array<any> = [];
  
  // localStorage에서 Risk별 키 찾기
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
      const riskId = parseInt(key.replace(STORAGE_KEY_PREFIX, ''), 10);
      if (!isNaN(riskId)) {
        statuses.push(getRiskIndexNoStatus(riskId));
      }
    }
  }
  
  return statuses.sort((a, b) => a.riskId - b.riskId);
}

/**
 * Risk의 실제 Failure Mode 개수와 maxIndexNo 동기화
 * @param riskId Risk ID
 * @param failureModeIds 해당 Risk의 모든 Failure Mode ID 배열
 * @returns 동기화 결과
 */
export function syncRiskIndexNo(riskId: number, failureModeIds: string[]): {
  riskId: number;
  beforeMaxIndexNo: number;
  afterMaxIndexNo: number;
  actualFailureModeCount: number;
  wasSynced: boolean;
} {
  const beforeMaxIndexNo = getCurrentMaxIndexNoFromStorage(riskId);
  
  // 실제 Failure Mode ID들에서 최대 indexNo 계산
  const indexNumbers = failureModeIds
    .map(id => extractIndexNo(id))
    .filter((num): num is number => num !== null && num > 0);
  
  const actualMaxIndexNo = indexNumbers.length > 0 ? Math.max(...indexNumbers) : 0;
  
  // maxIndexNo 동기화
  setCurrentMaxIndexNoToStorage(actualMaxIndexNo, riskId);
  
  return {
    riskId,
    beforeMaxIndexNo,
    afterMaxIndexNo: actualMaxIndexNo,
    actualFailureModeCount: indexNumbers.length,
    wasSynced: beforeMaxIndexNo !== actualMaxIndexNo
  };
}

/**
 * Risk의 localStorage 키 삭제
 * @param riskId Risk ID
 */
export function deleteRiskIndexNoStorage(riskId: number): boolean {
  try {
    const key = `${STORAGE_KEY_PREFIX}${riskId}`;
    localStorage.removeItem(key);

    return true;
  } catch (error) {
    console.warn('Risk localStorage 삭제 오류:', error);
    return false;
  }
}