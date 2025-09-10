
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import LoginPage from '../pages/auth/LoginPage';
import RiskGroupListPage from '../pages/riskGroup/RiskGroupListPage';

import ProcessMapPage from '../pages/riskDetail/processMap/ProcessMapPage';
import FMEATablePage from '../pages/riskDetail/fmeaTable/FMEATablePage';
import FaultTreeAnalysisPage from '../pages/riskDetail/faultTreeAnalysis/FaultTreeAnalysisPage';
import ReportPage from '../pages/riskDetail/report/ReportPage';
import ProcessTreeAnalysisPage from '../pages/riskDetail/processTreeAnalysis/ProcessTreeAnalysisPage';
import ProcessTreeAnalysisSelectedPage from '../pages/riskDetail/processTreeAnalysis/ProcessTreeAnalysisSelectedPage';

// 기존 steps 경로를 process_map으로 리다이렉트
function StepsRedirect() {
  const { riskGroupId } = useParams();
  return <Navigate to={`/riskGroup/${riskGroupId}/process_map`} replace />;
}

// 기존 failure_modes 경로를 fmea_table로 리다이렉트
function FailureModesRedirect() {
  const { riskGroupId } = useParams();
  return <Navigate to={`/riskGroup/${riskGroupId}/fmea_table`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/riskGroup" element={<RiskGroupListPage />} />

        <Route path="/riskGroup/:riskGroupId/process_map" element={<ProcessMapPage />} />
        <Route path="/riskGroup/:riskGroupId/fmea_table" element={<FMEATablePage />} />
        <Route path="/riskGroup/:riskGroupId/fault_tree" element={<FaultTreeAnalysisPage />} />
        <Route path="/riskGroup/:riskGroupId/report" element={<ReportPage />} />
        <Route path="/riskGroup/:riskGroupId/process_tree" element={<ProcessTreeAnalysisPage />} />
        <Route path="/riskGroup/:riskGroupId/process_tree/analysis" element={<ProcessTreeAnalysisSelectedPage />} />

        {/* 기존 steps 경로는 process_map으로 리다이렉트 */}
        <Route path="/riskGroup/:riskGroupId/steps" element={<StepsRedirect />} />
        {/* 기존 failure_modes 경로는 fmea_table로 리다이렉트 */}
        <Route path="/riskGroup/:riskGroupId/failure_modes" element={<FailureModesRedirect />} />
        {/* 기존 riskList 경로는 riskGroup으로 리다이렉트 */}
        <Route path="/riskList" element={<Navigate to="/riskGroup" replace />} />
        <Route path="*" element={<Navigate to="/riskGroup" replace />} />
      </Routes>
    </BrowserRouter>
  );
} 