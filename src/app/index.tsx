
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import LoginPage from '../pages/auth/LoginPage';
import RiskGroupListPage from '../pages/riskGroup/RiskGroupListPage';
import RiskGroupDetailPage from '../pages/riskGroup/RiskGroupDetailPage';
import ProcessMapPage from '../pages/riskDetail/processMap/ProcessMapPage';
import FMEATablePage from '../pages/riskDetail/fmeaTable/FMEATablePage';
import FaultTreeAnalysisPage from '../pages/riskDetail/faultTreeAnalysis/FaultTreeAnalysisPage';
import ReportPage from '../pages/riskDetail/report/ReportPage';

// 기존 steps 경로를 process_map으로 리다이렉트
function StepsRedirect() {
  const { riskId } = useParams();
  return <Navigate to={`/riskGroup/${riskId}/process_map`} replace />;
}

// 기존 failure_modes 경로를 fmea_table로 리다이렉트
function FailureModesRedirect() {
  const { riskId } = useParams();
  return <Navigate to={`/riskGroup/${riskId}/fmea_table`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/riskGroup" element={<RiskGroupListPage />} />
        <Route path="/riskGroup/:groupId" element={<RiskGroupDetailPage />} />
        <Route path="/riskGroup/:riskId/process_map" element={<ProcessMapPage />} />
        <Route path="/riskGroup/:riskId/fmea_table" element={<FMEATablePage />} />
        <Route path="/riskGroup/:riskId/fault_tree" element={<FaultTreeAnalysisPage />} />
        <Route path="/riskGroup/:riskId/report" element={<ReportPage />} />
        {/* 기존 steps 경로는 process_map으로 리다이렉트 */}
        <Route path="/riskGroup/:riskId/steps" element={<StepsRedirect />} />
        {/* 기존 failure_modes 경로는 fmea_table로 리다이렉트 */}
        <Route path="/riskGroup/:riskId/failure_modes" element={<FailureModesRedirect />} />
        {/* 기존 riskList 경로는 riskGroup으로 리다이렉트 */}
        <Route path="/riskList" element={<Navigate to="/riskGroup" replace />} />
        <Route path="*" element={<Navigate to="/riskGroup" replace />} />
      </Routes>
    </BrowserRouter>
  );
} 