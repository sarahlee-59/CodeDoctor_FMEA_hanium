export interface RiskMatrixData {
  probability: number;
  severity: number;
  count: number;
  isAcceptable: boolean;
}

export interface ResidualRiskSummary {
  acceptable: number;
  unacceptable: number;
}

export interface UpdateLog {
  id: string;
  date: string;
  user: string;
  action: string;
  description: string;
}
