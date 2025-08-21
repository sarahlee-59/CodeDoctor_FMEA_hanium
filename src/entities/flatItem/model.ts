// ? FlatItem 관련 인터페이스 및 타입 정의

export interface FMEAData {
  potentialFailureModes: string;
  potentialCausesOfFailure: string;
  potentialEffectsOfFailure: string;
  avgO: number;
  avgS: number;
  avgD: number;
  avgRPN: number;
  rankNumber: number;
  notes: string;
}

export interface FlatItem {
  id: string;
  riskGroupId: number;
  name: string;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  order: number;
  stepOrder?: number;
  fmeaData?: FMEAData;
  createdAt: string;
  updatedAt: string;
}
