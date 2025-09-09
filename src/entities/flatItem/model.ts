// ? FlatItem 관련 인터페이스 및 타입 정의
import type { FMEAItem } from '../fmeaData';

export interface FlatItem {
  id: string;
  riskGroupId: number;
  name: string;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  order: number;
  stepOrder?: number;
  fmeaData?: FMEAItem; // FMEA 데이터 (선택적)
  createdAt: string;
  updatedAt: string;
}
