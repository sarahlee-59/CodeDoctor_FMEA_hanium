
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import HomePage from './page';
import RiskGroupListPage from '../pages/risk/RiskGroupListPage';
import RiskGroupDetailPage from '../pages/risk/RiskGroupDetailPage';
import RiskProcessMapPage from '../pages/risk/RiskProcessMapPage';
import RiskFMEATablePage from '../pages/risk/RiskFMEATablePage';
import RiskFaultTreePage from '../pages/risk/RiskFaultTreePage';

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
        <Route path="/" element={<HomePage />} />
        <Route path="/riskGroup" element={<RiskGroupListPage />} />
        <Route path="/riskGroup/:groupId" element={<RiskGroupDetailPage />} />
        <Route path="/riskGroup/:riskId/process_map" element={<RiskProcessMapPage />} />
        <Route path="/riskGroup/:riskId/fmea_table" element={<RiskFMEATablePage />} />
        <Route path="/riskGroup/:riskId/fault_tree" element={<RiskFaultTreePage />} />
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