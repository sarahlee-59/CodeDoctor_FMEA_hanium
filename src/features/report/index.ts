// Public API for report feature
export { default as ReportSection } from './ui/ReportSection';
export { default as ReportHeader } from './ui/ReportHeader';
export { default as GeneralInfoSection } from './ui/GeneralInfoSection';
export { default as UpdateLogSection } from './ui/UpdateLogSection';
export { default as ResidualRiskSection } from './ui/ResidualRiskSection';
export { default as ProcessMapSection } from './ui/ProcessMapSection';
export { default as FMEATableSection } from './ui/FMEATableSection';
export { default as CommentsSection } from './ui/CommentsSection';

// Types
export type { RiskMatrixData, ResidualRiskSummary } from './types';

// Utils
export { generateResidualRiskMatrix, calculateResidualRiskSummary, mapValueToRange } from './model/reportUtils';
