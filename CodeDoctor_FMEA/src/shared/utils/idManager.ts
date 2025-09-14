// 범용 고유번호 관리자 (localStorage 기반)
class IdManager {
  private counters: Map<string, number> = new Map();
  private reservedIds: Map<string, Set<number>> = new Map();
  private readonly STORAGE_KEY = 'id_manager_counters';
  private readonly RESERVED_STORAGE_KEY = 'id_manager_reserved';

  constructor() {
    this.loadFromStorage();
  }

  // localStorage에서 데이터 로드
  private loadFromStorage(): void {
    try {
      // 카운터 로드
      const storedCounters = localStorage.getItem(this.STORAGE_KEY);
      if (storedCounters) {
        const countersData = JSON.parse(storedCounters);
        this.counters = new Map(Object.entries(countersData));
      }

      // 예약된 ID 로드
      const storedReserved = localStorage.getItem(this.RESERVED_STORAGE_KEY);
      if (storedReserved) {
        const reservedData = JSON.parse(storedReserved);
        this.reservedIds = new Map();
        Object.entries(reservedData).forEach(([type, ids]) => {
          this.reservedIds.set(type, new Set(ids as number[]));
        });
      }
    } catch (error) {
      console.warn('Failed to load ID manager data from storage:', error);
    }
  }

  // localStorage에 데이터 저장
  private saveToStorage(): void {
    try {
      // 카운터 저장
      const countersData = Object.fromEntries(this.counters);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(countersData));

      // 예약된 ID 저장
      const reservedData: Record<string, number[]> = {};
      this.reservedIds.forEach((ids, type) => {
        reservedData[type] = Array.from(ids);
      });
      localStorage.setItem(this.RESERVED_STORAGE_KEY, JSON.stringify(reservedData));
    } catch (error) {
      console.warn('Failed to save ID manager data to storage:', error);
    }
  }

  // 특정 타입의 다음 ID 생성
  generateId(type: string): number {
    const currentId = this.counters.get(type) || 0;
    const nextId = currentId + 1;
    this.counters.set(type, nextId);
    this.saveToStorage(); // localStorage에 저장
    return nextId;
  }

  // 특정 타입의 현재 ID 설정 (Import 시 사용)
  setCurrentId(type: string, id: number): void {
    this.counters.set(type, id);
    this.saveToStorage(); // localStorage에 저장
  }

  // 특정 타입의 최대 ID 가져오기
  getCurrentId(type: string): number {
    return this.counters.get(type) || 0;
  }

  // ID 예약 (중복 방지)
  reserveId(type: string, id: number): boolean {
    if (!this.reservedIds.has(type)) {
      this.reservedIds.set(type, new Set());
    }
    
    const reservedSet = this.reservedIds.get(type)!;
    if (reservedSet.has(id)) {
      return false; // 이미 예약됨
    }
    
    reservedSet.add(id);
    this.saveToStorage(); // localStorage에 저장
    return true;
  }

  // ID 예약 해제
  releaseId(type: string, id: number): void {
    const reservedSet = this.reservedIds.get(type);
    if (reservedSet) {
      reservedSet.delete(id);
      this.saveToStorage(); // localStorage에 저장
    }
  }

  // 특정 타입의 모든 예약된 ID 가져오기
  getReservedIds(type: string): Set<number> {
    return this.reservedIds.get(type) || new Set();
  }

  // 특정 타입의 사용 가능한 다음 ID 찾기
  findNextAvailableId(type: string): number {
    const reservedSet = this.getReservedIds(type);
    let nextId = this.getCurrentId(type) + 1;
    
    while (reservedSet.has(nextId)) {
      nextId++;
    }
    
    return nextId;
  }

  // 모든 상태 초기화
  reset(): void {
    this.counters.clear();
    this.reservedIds.clear();
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.RESERVED_STORAGE_KEY);
  }

  // 특정 타입 초기화
  resetType(type: string): void {
    this.counters.delete(type);
    this.reservedIds.delete(type);
    this.saveToStorage(); // localStorage에 저장
  }

  // 저장된 데이터 동기화 (Import 완료 후 사용)
  syncWithExistingData(type: string, existingIds: number[]): void {
    if (existingIds.length > 0) {
      const maxId = Math.max(...existingIds);
      this.setCurrentId(type, maxId);
    }
  }
}

// 싱글톤 인스턴스
export const idManager = new IdManager();

// 편의 함수들
export const generateId = (type: string): number => idManager.generateId(type);
export const setCurrentId = (type: string, id: number): void => idManager.setCurrentId(type, id);
export const getCurrentId = (type: string): number => idManager.getCurrentId(type);
export const reserveId = (type: string, id: number): boolean => idManager.reserveId(type, id);
export const releaseId = (type: string, id: number): void => idManager.releaseId(type, id);
export const findNextAvailableId = (type: string): number => idManager.findNextAvailableId(type);
export const resetIdManager = (): void => idManager.reset();
export const resetType = (type: string): void => idManager.resetType(type);
export const syncWithExistingData = (type: string, existingIds: number[]): void => idManager.syncWithExistingData(type, existingIds);

// 타입 상수
export const ID_TYPES = {
  RISK_GROUP: 'riskGroup',
  RISK: 'risk',
  FAILURE_MODE: 'failureMode',
  STEP: 'step',
  STEP_GROUP: 'stepGroup'
} as const;

export type IdType = typeof ID_TYPES[keyof typeof ID_TYPES]; 