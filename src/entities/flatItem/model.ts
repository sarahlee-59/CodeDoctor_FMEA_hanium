// ? FlatItem 관련 인터페이스 및 타입 정의

export interface FlatItem {
  id: string;
  riskGroupId: number;
  name: string;
  level: number;
  parentId: string | null;
  isFolder: boolean;
  order: number;
  stepOrder?: number;
  createdAt: string;
  updatedAt: string;
}
