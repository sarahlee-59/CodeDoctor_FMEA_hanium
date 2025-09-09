// ? RiskGroup 관련 인터페이스 및 타입 정의

export interface RiskGroup {
  id: number;
  name: string;
  description: string;
  riskCount: number;
  status: 'active' | 'inactive' | 'archived';
  
  // ? 비즈니스 필드들 (RiskData에서 이전)
  patientsPerYear: number;
  period: number;
  currency: string;
  nextDueDate: string;
  finalGoal: string;
  note: string;
  version: number;
  
  // ? 메타데이터
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastModifiedBy: string;
}
