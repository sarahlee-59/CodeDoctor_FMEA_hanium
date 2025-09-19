// RiskGroup 타입 정의
export interface RiskGroup {
  id: number;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  riskCount: number; // 해당 그룹에 속한 리스크 개수
  status: 'active' | 'inactive' | 'archived';
  createdBy: string;
  lastModifiedBy?: string;
  
  // 비즈니스 필드들
  patientsPerYear?: number;
  period?: number;
  currency?: string;
  nextDueDate?: string;
  finalGoal?: string;
  note?: string;
  version?: number;
}

// RiskGroup 목록 조회 응답 타입
export interface RiskGroupListResponse {
  success: boolean;
  data: RiskGroup[];
  message?: string;
  totalCount: number;
  page: number;
  pageSize: number;
}

// RiskGroup 생성 요청 타입
export interface CreateRiskGroupRequest {
  name: string;
  description?: string;
  patientsPerYear?: number;
  period?: number;
  currency?: string;
  nextDueDate?: string;
  finalGoal?: string;
  note?: string;
  version?: number;
}

// RiskGroup 생성 응답 타입
export interface CreateRiskGroupResponse {
  success: boolean;
  data: RiskGroup;
  message?: string;
}

// RiskGroup 수정 요청 타입
export interface UpdateRiskGroupRequest {
  id: number;
  name?: string;
  description?: string;
  status?: 'active' | 'inactive' | 'archived';
  patientsPerYear?: number;
  period?: number;
  currency?: string;
  nextDueDate?: string;
  finalGoal?: string;
  note?: string;
  version?: number;
}

// RiskGroup 수정 응답 타입
export interface UpdateRiskGroupResponse {
  success: boolean;
  data: RiskGroup;
  message?: string;
}

// RiskGroup 삭제 응답 타입
export interface DeleteRiskGroupResponse {
  success: boolean;
  message?: string;
}

// API 함수들
export const getRiskGroups = async (page: number = 1, pageSize: number = 10): Promise<RiskGroupListResponse> => {
  const response = await fetch(`/api/risk-groups?page=${page}&pageSize=${pageSize}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to fetch risk groups');
  }

  return response.json();
};

export const createRiskGroup = async (data: CreateRiskGroupRequest): Promise<CreateRiskGroupResponse> => {
  const response = await fetch('/api/risk-groups', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error('Failed to create risk group');
  }

  return response.json();
};

export const updateRiskGroup = async (data: UpdateRiskGroupRequest): Promise<UpdateRiskGroupResponse> => {
  const response = await fetch(`/api/risk-groups/${data.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error('Failed to update risk group');
  }

  return response.json();
};

export const deleteRiskGroup = async (id: number): Promise<DeleteRiskGroupResponse> => {
  const response = await fetch(`/api/risk-groups/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken')}`
    }
  });

  if (!response.ok) {
    throw new Error('Failed to delete risk group');
  }

  return response.json();
}; 