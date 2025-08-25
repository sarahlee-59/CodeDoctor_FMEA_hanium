import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData';
import type { RiskMatrixData, ResidualRiskSummary } from '../types';

// 값을 특정 범위로 매핑하는 헬퍼 함수
export const mapValueToRange = (value: number, min: number, max: number, targetMin: number, targetMax: number): number => {
  if (min === max) return targetMin; // 모든 값이 동일한 경우
  
  const normalized = (value - min) / (max - min);
  const mapped = normalized * (targetMax - targetMin) + targetMin;
  
  // 1-5 범위로 제한하고 반올림
  return Math.max(1, Math.min(5, Math.round(mapped)));
};

// Residual Risk Matrix 데이터 생성 (위험 통제 조치 적용 후)
export const generateResidualRiskMatrix = (riskGroupId: number): RiskMatrixData[] => {
  if (!riskGroupId) return [];
  
  const matrixData: RiskMatrixData[] = [];
  
  // 실제 DB에서 FMEA 아이템들을 가져오기
  const flatItems = getFlatItemsForRiskGroup(riskGroupId);
  console.log('? ReportPage - FlatItems for riskGroupId:', riskGroupId, flatItems);
  
  // FMEA 데이터가 있는 Failure Mode 아이템들만 필터링
  const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
  const failureModeItems = flatItems.filter(item => 
    item.level === 2 && 
    !item.isFolder && 
    fmeaItems.some(fmea => fmea.flatItemId === item.id)
  );
  console.log('? ReportPage - Failure mode items with FMEA data:', failureModeItems);
  
  if (failureModeItems.length === 0) {
    console.log('?? ReportPage - No failure mode items found');
    return [];
  }
  
  // 모든 FMEA 데이터의 실제 범위 계산
  const allOValues = fmeaItems.map(fmea => Number(fmea.avgO)).filter(val => !isNaN(val) && val > 0);
  const allSValues = fmeaItems.map(fmea => Number(fmea.avgS)).filter(val => !isNaN(val) && val > 0);
  
  const minO = Math.min(...allOValues);
  const maxO = Math.max(...allOValues);
  const minS = Math.min(...allSValues);
  const maxS = Math.max(...allSValues);
  
  console.log('? Data ranges - O:', { min: minO, max: maxO }, 'S:', { min: minS, max: maxS });
  
  // 각 Failure Mode의 FMEA 데이터를 사용하여 매트릭스 생성
  let processedCount = 0;
  let skippedCount = 0;
  
  failureModeItems.forEach((item) => {
    // FMEA 데이터 가져오기
    const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
    
    if (fmeaItem) {
      const avgO = Number(fmeaItem.avgO) || 1;
      const avgS = Number(fmeaItem.avgS) || 1;
      const avgD = Number(fmeaItem.avgD) || 1;
      processedCount++;
    
      // 동적으로 1-5 범위로 매핑 (실제 데이터 범위 사용)
      const residualProbability = mapValueToRange(avgO, minO, maxO, 1, 5);
      const residualSeverity = mapValueToRange(avgS, minS, maxS, 1, 5);
      const residualRPN = residualProbability * residualSeverity * avgD;
      
      // 동적으로 Acceptable 영역 계산 (RPN 기반)
      const isAcceptable = residualRPN <= 50; // RPN 50 이하를 Acceptable로 정의
      
      const existingIndex = matrixData.findIndex(
        matrixItem => matrixItem.probability === residualProbability && matrixItem.severity === residualSeverity
      );
      
      if (existingIndex >= 0) {
        matrixData[existingIndex].count++;
      } else {
        matrixData.push({
          probability: residualProbability,
          severity: residualSeverity,
          count: 1,
          isAcceptable
        });
      }
    } else {
      // FMEA 데이터가 없는 경우 건너뛰기
      console.log('?? Item without FMEA data, skipping:', item);
      skippedCount++;
    }
  });
  
  console.log(`? Matrix generation summary:`);
  console.log(`- Total failure mode items: ${failureModeItems.length}`);
  console.log(`- Processed items: ${processedCount}`);
  console.log(`- Skipped items: ${skippedCount}`);
  console.log(`- Matrix data:`, matrixData);
  
  // 데이터가 없는 경우에만 기본 매트릭스 구조 생성
  if (matrixData.length === 0) {
    console.log('?? ReportPage - No FMEA data found, creating empty matrix');
    // 5x5 매트릭스의 모든 셀을 0으로 초기화
    for (let prob = 1; prob <= 5; prob++) {
      for (let sev = 1; sev <= 5; sev++) {
        const isAcceptable = (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
        matrixData.push({
          probability: prob,
          severity: sev,
          count: 0,
          isAcceptable
        });
      }
    }
  } else {
    // 데이터가 있는 경우, 누락된 셀들만 0으로 채움
    console.log('? ReportPage - Matrix data generated, filling missing cells');
    const existingCells = new Set(matrixData.map(item => `${item.probability}-${item.severity}`));
    
    for (let prob = 1; prob <= 5; prob++) {
      for (let sev = 1; sev <= 5; sev++) {
        const cellKey = `${prob}-${sev}`;
        if (!existingCells.has(cellKey)) {
          const isAcceptable = (prob === 1 && sev <= 4) || (prob === 2 && sev <= 3) || (prob === 3 && sev <= 2) || (prob === 4 && sev === 1);
          matrixData.push({
            probability: prob,
            severity: sev,
            count: 0,
            isAcceptable
          });
        }
      }
    }
    
    // probability와 severity 순으로 정렬
    matrixData.sort((a, b) => {
      if (a.probability !== b.probability) {
        return a.probability - b.probability;
      }
      return a.severity - b.severity;
    });
    
    console.log('? ReportPage - Final matrix data:', matrixData);
  }
  
  return matrixData;
};

// 잔여 위험 요약 통계 계산
export const calculateResidualRiskSummary = (riskGroupId: number): ResidualRiskSummary => {
  const matrix = generateResidualRiskMatrix(riskGroupId);
  const acceptable = matrix.filter(item => item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
  const unacceptable = matrix.filter(item => !item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
  return { acceptable, unacceptable };
};
