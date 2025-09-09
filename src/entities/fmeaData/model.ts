// ? FMEA 관련 인터페이스 및 타입 정의

export interface FMEAItem {
  id: string;
  riskGroupId: number;
  flatItemId: string; // FlatItem과 연결되는 ID (위치 정보)
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  avgRPN: number; // 자동 계산됨
  rankNumber: number; // 순위 번호
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// FMEA 테이블 표시용 데이터 (동적으로 생성)
export interface FMEATableItem extends FMEAItem {
  // 표시용 이름은 API에서 동적으로 생성
}