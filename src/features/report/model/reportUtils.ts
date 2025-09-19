import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import { getFMEAItemsForRiskGroup } from '../../../entities/fmeaData';
import type { RiskMatrixData, ResidualRiskSummary } from '../types';

// ���� Ư�� ������ �����ϴ� ���� �Լ�
export const mapValueToRange = (value: number, min: number, max: number, targetMin: number, targetMax: number): number => {
  if (min === max) return targetMin; // ��� ���� ������ ���
  
  const normalized = (value - min) / (max - min);
  const mapped = normalized * (targetMax - targetMin) + targetMin;
  
  // 1-5 ������ �����ϰ� �ݿø�
  return Math.max(1, Math.min(5, Math.round(mapped)));
};

// Residual Risk Matrix ������ ���� (���� ���� ��ġ ���� ��)
export const generateResidualRiskMatrix = (riskGroupId: number): RiskMatrixData[] => {
  if (!riskGroupId) return [];
  
  const matrixData: RiskMatrixData[] = [];
  
  // ���� DB���� FMEA �����۵��� ��������
  const flatItems = getFlatItemsForRiskGroup(riskGroupId);
  
  // FMEA �����Ͱ� �ִ� Failure Mode �����۵鸸 ���͸�
  const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
  const failureModeItems = flatItems.filter(item => 
    item.level === 2 && 
    !item.isFolder && 
    fmeaItems.some(fmea => fmea.flatItemId === item.id)
  );
  
  if (failureModeItems.length === 0) {
    return [];
  }
  
  // ��� FMEA �������� ���� ���� ���
  const allOValues = fmeaItems.map(fmea => Number(fmea.avgO)).filter(val => !isNaN(val) && val > 0);
  const allSValues = fmeaItems.map(fmea => Number(fmea.avgS)).filter(val => !isNaN(val) && val > 0);
  
  const minO = Math.min(...allOValues);
  const maxO = Math.max(...allOValues);
  const minS = Math.min(...allSValues);
  const maxS = Math.max(...allSValues);
  
  
  // �� Failure Mode�� FMEA �����͸� ����Ͽ� ��Ʈ���� ����
  let processedCount = 0;
  let skippedCount = 0;
  
  failureModeItems.forEach((item) => {
    // FMEA ������ ��������
    const fmeaItem = fmeaItems.find(fmea => fmea.flatItemId === item.id);
    
    if (fmeaItem) {
      const avgO = Number(fmeaItem.avgO) || 1;
      const avgS = Number(fmeaItem.avgS) || 1;
      const avgD = Number(fmeaItem.avgD) || 1;
      processedCount++;
    
      // �������� 1-5 ������ ���� (���� ������ ���� ���)
      const residualProbability = mapValueToRange(avgO, minO, maxO, 1, 5);
      const residualSeverity = mapValueToRange(avgS, minS, maxS, 1, 5);
      const residualRPN = residualProbability * residualSeverity * avgD;
      
      // �������� Acceptable ���� ��� (RPN ���)
      const isAcceptable = residualRPN <= 50; // RPN 50 ���ϸ� Acceptable�� ����
      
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
      // FMEA �����Ͱ� ���� ��� �ǳʶٱ�
      skippedCount++;
    }
  });
  
  
  // �����Ͱ� ���� ��쿡�� �⺻ ��Ʈ���� ���� ����
  if (matrixData.length === 0) {
    // 5x5 ��Ʈ������ ��� ���� 0���� �ʱ�ȭ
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
    // �����Ͱ� �ִ� ���, ������ ���鸸 0���� ä��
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
    
    // probability�� severity ������ ����
    matrixData.sort((a, b) => {
      if (a.probability !== b.probability) {
        return a.probability - b.probability;
      }
      return a.severity - b.severity;
    });
    
  }
  
  return matrixData;
};

// �ܿ� ���� ��� ��� ���
export const calculateResidualRiskSummary = (riskGroupId: number): ResidualRiskSummary => {
  const matrix = generateResidualRiskMatrix(riskGroupId);
  const acceptable = matrix.filter(item => item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
  const unacceptable = matrix.filter(item => !item.isAcceptable).reduce((sum, item) => sum + item.count, 0);
  return { acceptable, unacceptable };
};
