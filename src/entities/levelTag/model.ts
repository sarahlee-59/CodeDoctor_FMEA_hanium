// ? LevelTag 관련 인터페이스 및 타입 정의

export interface LevelTag {
  id: number;
  level: number;
  name: string;
  description: string;
  color: string;
  icon: string;
  isActive: boolean;
  order: number;
  riskGroupId: number; // ? Risk Group과 연결
  createdAt: string;
  updatedAt: string;
}

// ? 기본 LevelTag 데이터 (초기값)
export const defaultLevelTags: Omit<LevelTag, 'riskGroupId'>[] = [
  {
    id: 1,
    level: 0,
    name: 'Major Process',
    description: '주요 프로세스 단계',
    color: '#3B82F6',
    icon: '?',
    isActive: true,
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    level: 1,
    name: 'Step',
    description: '세부 단계',
    color: '#10B981',
    icon: '??',
    isActive: true,
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 3,
    level: 2,
    name: 'Failure Mode',
    description: '실패 모드',
    color: '#EF4444',
    icon: '??',
    isActive: true,
    order: 3,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
