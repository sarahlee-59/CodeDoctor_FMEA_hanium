/**
 * ProcessTreeDiagram - 커스텀 Process Tree Analysis 다이어그램
 * 
 * 순수 React + SVG만으로 구현한 Process Tree 시각화 컴포넌트
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getFlatItemsForRiskGroup, type FlatItem } from '../../../entities/flatItem';
import { getFMEAItemsForRiskGroup, type FMEAItem } from '../../../entities/fmeaData';
import { useProcessTreeExport } from './hooks/useProcessTreeExport';
import { type ProcessTreeNode } from './managers/ProcessTreeManager';
import { useProcessTreeConfig } from './processTreeStorage';


// RPN 색상 분류 상수 (노드 색상 전용) - Report 기준에 맞춰 단순화 (<=50: Low, >50: High)
const RPN_RISK_THRESHOLDS = {
  LOW_MAX: 50
} as const;

type RiskCategory = 'Acceptable_Risk' | 'NonAcceptable_Risk';

const getRiskCategory = (node: ProcessTreeNode): RiskCategory | null => {
  if (node.type !== 'failure-mode') return null;
  const rpn = typeof node.rpn === 'number' ? node.rpn : null;
  if (rpn === null) return null;
  if (rpn <= RPN_RISK_THRESHOLDS.LOW_MAX) return 'Acceptable_Risk';
  return 'NonAcceptable_Risk';
};

const getNodeStrokeColor = (node: ProcessTreeNode): string => {
  const category = getRiskCategory(node);
  switch (category) {
    case 'Acceptable_Risk':
      return '#22c55e'; // green-500
    case 'NonAcceptable_Risk':
      return '#ef4444'; // red-500
    default:
      return '#333333';
  }
};


const areAllAcceptableFailureModes = (failureModes: FlatItemWithFMEA[]): boolean => {
  // 모든 실패 모드가 Acceptable_Risk (RPN ≤ 50) 인 경우만 AND 게이트
  return failureModes.length > 0 && failureModes.every(fm => (fm.fmeaData?.avgRPN || 0) <= RPN_RISK_THRESHOLDS.LOW_MAX);
};

const isAcceptableFailureMode = (fm: FlatItemWithFMEA): boolean => {
  const rpn = fm.fmeaData?.avgRPN || 0;
  return rpn <= RPN_RISK_THRESHOLDS.LOW_MAX;
};

// FlatItem을 확장하여 fmeaData 속성 추가
type FlatItemWithFMEA = FlatItem & { fmeaData?: FMEAItem };

interface ProcessTreeDiagramProps {
  riskGroupId: number;
  finalGoal?: string;
  selectedItemIds?: string[]; // 선택된 FailureMode만 표시
  hideProcessSelector?: boolean; // 프로세스 선택 UI 숨김
  disableWheelZoom?: boolean; // 휠 줌 비활성화
  maxHeightClass?: string; // 최상위 컨테이너 max-height 제어 클래스
  onRegisterExport?: (fn: () => Promise<void>) => void; // PNG Export 등록
}

const ProcessTreeDiagram: React.FC<ProcessTreeDiagramProps> = ({ riskGroupId, finalGoal, selectedItemIds, hideProcessSelector, disableWheelZoom, maxHeightClass, onRegisterExport }) => {
  // Export Hook 사용
  const { exportToPNG, getScaleLimits } = useProcessTreeExport();
  
  // 확대/축소 상태
  const [scale, setScale] = useState(1);
  const { min: MIN_SCALE, max: MAX_SCALE } = getScaleLimits();
  const ZOOM_STEP = 0.25;
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // exporting 상태는 현재 사용하지 않지만, 향후 export 모드 제어에 대비해 주석 처리
  // const [exporting, setExporting] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  
  // Major Process 선택 상태 (기본값을 첫 번째 프로세스로 설정)
  const [selectedMajorProcess, setSelectedMajorProcess] = useState<string | null>(null);



  // ProcessTree 전용 설정
    const { config } = useProcessTreeConfig(riskGroupId);

  // 노드 라벨 계산
  const getNodeLabel = (node: ProcessTreeNode) => {
    switch (node.type) {
      case 'top-event':
        return node.name;
      case 'or-gate':
        return node.name;
      case 'and-gate':
        return node.name;
      case 'failure-mode':
        return node.name;
      default:
        return node.name;
    }
  };

  // 라벨 줄바꿈 (SVG 전용 렌더링을 위한 간이 래핑) + 캐싱
  const labelWrapCacheRef = useRef<Map<string, string[]>>(new Map());
  const wrapLabelLines = (text: string, maxWidthPx: number, fontSize = 12): string[] => {
    const cacheKey = `${text}__${maxWidthPx}__${fontSize}`;
    const cached = labelWrapCacheRef.current.get(cacheKey);
    if (cached) return cached;
    if (!text || text.trim().length === 0) return [''];
    
    const charWidth = fontSize * 0.6;
    const maxChars = Math.max(1, Math.floor((maxWidthPx - 16) / charWidth)); // 여백 증가
    const words = text.trim().split(/\s+/);
    const lines: string[] = [];
    let current = '';
    
    for (const word of words) {
      const candidate = current ? current + ' ' + word : word;
      if (candidate.length <= maxChars) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (word.length <= maxChars) {
          current = word;
        } else {
          // 길이가 긴 단어는 강제 분할 (더 세밀하게)
          for (let i = 0; i < word.length; i += maxChars) {
            const chunk = word.slice(i, i + maxChars);
            if (chunk.trim()) lines.push(chunk);
          }
          current = '';
        }
      }
    }
    if (current) lines.push(current);
    
    // 최소 1줄 보장
    const result = lines.length > 0 ? lines : [text];
    labelWrapCacheRef.current.set(cacheKey, result);
    return result;
  };



  // Major Process 목록 가져오기
  const majorProcesses = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    return flatItems
      .filter(item => item.level === 0 && item.isFolder)
      .sort((a, b) => a.order - b.order);
  }, [riskGroupId]);

  // 첫 번째 프로세스를 기본 선택으로 설정 (선택모드가 아닐 때만)
  useEffect(() => {
    if (!selectedItemIds || selectedItemIds.length === 0) {
      if (majorProcesses.length > 0 && !selectedMajorProcess) {
        setSelectedMajorProcess(majorProcesses[0].id);
      }
    }
  }, [majorProcesses, selectedMajorProcess, selectedItemIds]);

  // Process 변경 시 확대/축소만 초기화 (팬은 별도 센터링 효과에서 처리)
  useEffect(() => {
    if ((!selectedItemIds || selectedItemIds.length === 0) && selectedMajorProcess) {
      setScale(1);
    }
  }, [selectedMajorProcess, selectedItemIds]);

  // 사용하지 않는 이전 유틸 제거됨 (단일/고위험 체크)

  // FlatItem을 Process Tree 구조로 변환
  const processTreeData = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    const fmeaItems = getFMEAItemsForRiskGroup(riskGroupId);
    
    // FlatItem과 FMEAItem을 연결하는 맵 생성
    const fmeaDataMap = new Map<string, FMEAItem>();
    fmeaItems.forEach(fmeaItem => {
      fmeaDataMap.set(fmeaItem.flatItemId, fmeaItem);
    });
    
    // FlatItem에 fmeaData 속성 추가
    const flatItemsWithFMEA: FlatItemWithFMEA[] = flatItems.map(flatItem => ({
      ...flatItem,
      fmeaData: fmeaDataMap.get(flatItem.id)
    }));
    
    // Top Event (최상위 이벤트)
    const topEvent: ProcessTreeNode = {
      id: 'top-event',
      name: finalGoal || 'Default Top Event',
      type: 'top-event',
      level: 0,
      children: []
    };

    // 표시할 Major Process 결정
    let processesToShow = [] as typeof majorProcesses;
    if (selectedItemIds && selectedItemIds.length > 0) {
      const selectedSet = new Set(selectedItemIds);
      const stepIdsWithSelection = new Set(
        flatItemsWithFMEA
          .filter(item => !item.isFolder && item.parentId && selectedSet.has(item.id))
          .map(item => item.parentId as string)
      );
      const majorIdsWithSelection = new Set(
        flatItemsWithFMEA
          .filter(item => item.level === 1 && item.isFolder && stepIdsWithSelection.has(item.id))
          .map(step => step.parentId as string)
      );
      processesToShow = majorProcesses.filter(p => majorIdsWithSelection.has(p.id));
    } else {
      processesToShow = selectedMajorProcess 
        ? majorProcesses.filter(p => p.id === selectedMajorProcess)
        : [];
    }

    processesToShow.forEach((majorProcess) => {
      const orGateNode: ProcessTreeNode = {
        id: `or-${majorProcess.id}`,
        name: majorProcess.name,
        type: 'or-gate',
        level: 1,
        children: [],
        parentId: topEvent.id
      };

      // 해당 Major Process의 Step들을 동적 게이트로 변환
      const steps = flatItemsWithFMEA
        .filter(item => item.level === 1 && item.isFolder && item.parentId === majorProcess.id)
        .sort((a, b) => a.order - b.order);

      steps.forEach((step) => {
        // 해당 Step의 Failure Mode들 수집
        const failureModes = flatItemsWithFMEA
          .filter(item => !item.isFolder && item.parentId === step.id && item.fmeaData)
          // 숨김 설정 적용
          .filter(item => !(config?.nodes?.[item.id]?.hidden))
          // 선택 필터 적용
          .filter(item => !selectedItemIds || selectedItemIds.length === 0 || selectedItemIds.includes(item.id))
          .sort((a, b) => a.order - b.order);

        if (failureModes.length === 0) return;

        // 1) 링크(엣지) 기반 구성 시도: and/or/end/join
        const linkCfg = config?.links || {};
        const inStepIds = new Set(failureModes.map(f => f.id));

        const resolveLink = (itemId: string, visited = new Set<string>()): { type: 'and' | 'or' | 'end'; targetId?: string } => {
          const cfg = linkCfg[itemId];
          if (!cfg || !cfg.type) return { type: 'end' };
          if (cfg.type === 'join') {
            const ref = cfg.refItemId;
            if (!ref || visited.has(ref)) return { type: 'end' };
            visited.add(ref);
            return resolveLink(ref, visited);
          }
          if ((cfg.type === 'and' || cfg.type === 'or') && cfg.refItemId && inStepIds.has(cfg.refItemId)) {
            return { type: cfg.type, targetId: cfg.refItemId };
          }
          if (cfg.type === 'end') return { type: 'end' };
          return { type: 'end' };
        };

        const orGroups: Record<string, string[]> = {};
        const andGroups: Record<string, string[]> = {};
        const usedAsSource = new Set<string>();

        failureModes.forEach((fm) => {
          const { type, targetId } = resolveLink(fm.id);
          if (type === 'or' && targetId) {
            orGroups[targetId] = orGroups[targetId] || [];
            orGroups[targetId].push(fm.id);
            usedAsSource.add(fm.id);
          } else if (type === 'and' && targetId) {
            andGroups[targetId] = andGroups[targetId] || [];
            andGroups[targetId].push(fm.id);
            usedAsSource.add(fm.id);
          }
        });

        const hasLinkGroups = Object.keys(orGroups).length > 0 || Object.keys(andGroups).length > 0;

        // Step 노드 생성 (링크 그룹이 있든 없든 동일하게 생성)
        let stepGateType: 'and-gate' | 'or-gate' = 'or-gate';
        const allLow = areAllAcceptableFailureModes(failureModes) && failureModes.length >= 2;
        stepGateType = allLow ? 'and-gate' : 'or-gate';
        const stepCfg = config?.steps?.[step.id];
        if (stepCfg?.gateTypeOverride) stepGateType = stepCfg.gateTypeOverride;

        const stepNode: ProcessTreeNode = {
          id: `${stepGateType}-${step.id}`,
          name: step.name,
          type: stepGateType,
          level: 2,
          children: [],
          parentId: orGateNode.id
        };

        if (hasLinkGroups) {
          // 2) 링크 그룹을 타겟별로 게이트 노드로 표현 (게이트 라벨에 타겟 이름 표시)
          const addSourceNodes = (parent: ProcessTreeNode, sourceIds: string[], level: number) => {
            sourceIds.forEach((sid) => {
              const source = failureModes.find(f => f.id === sid);
              if (!source) return;
              const customLabel = config?.nodes?.[source.id]?.customLabel;
              const node: ProcessTreeNode = {
                id: `failure-${source.id}`,
                name: customLabel || source.fmeaData?.potentialFailureModes || source.name,
                type: 'failure-mode',
                level,
                children: [],
                parentId: parent.id,
                rpn: source.fmeaData?.avgRPN,
                severity: source.fmeaData?.avgS,
                occurrence: source.fmeaData?.avgO,
                detection: source.fmeaData?.avgD,
                rankNumber: source.fmeaData?.rankNumber
              };
              parent.children.push(node);
            });
          };

          const addGroupGate = (gateType: 'and-gate' | 'or-gate', targetId: string, sources: string[]) => {
            const target = failureModes.find(f => f.id === targetId);
            const targetLabel = target ? (config?.nodes?.[target.id]?.customLabel || target.fmeaData?.potentialFailureModes || target.name) : targetId;
            const gateNode: ProcessTreeNode = {
              id: `${gateType}-link-${step.id}-${targetId}`,
              name: `${gateType === 'and-gate' ? 'AND' : 'OR'} → ${targetLabel}`,
              type: gateType,
              level: 3,
              children: [],
              parentId: stepNode.id
            };
            addSourceNodes(gateNode, sources, 4);
            stepNode.children.push(gateNode);
          };

          Object.entries(orGroups).forEach(([targetId, sources]) => {
            if (sources.length > 0) addGroupGate('or-gate', targetId, sources);
          });
          Object.entries(andGroups).forEach(([targetId, sources]) => {
            if (sources.length > 0) addGroupGate('and-gate', targetId, sources);
          });

          // 링크로 사용되지 않은 나머지 노드들은 일반 리프 노드로 추가
          failureModes
            .filter(f => !usedAsSource.has(f.id))
            .forEach((failureMode) => {
              const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
              const node: ProcessTreeNode = {
                id: `failure-${failureMode.id}`,
                name: customLabel || failureMode.fmeaData?.potentialFailureModes || failureMode.name,
                type: 'failure-mode',
                level: 3,
                children: [],
                parentId: stepNode.id,
                rpn: failureMode.fmeaData?.avgRPN,
                severity: failureMode.fmeaData?.avgS,
                occurrence: failureMode.fmeaData?.avgO,
                detection: failureMode.fmeaData?.avgD,
                rankNumber: failureMode.fmeaData?.rankNumber
              };
              stepNode.children.push(node);
            });
        } else {
          // 3) 링크 설정이 없으면 기존 로직 유지 (저위험 묶음 포함)
          const lowGroupBase = failureModes.filter(isAcceptableFailureMode);
          const manualClusterIds = (config?.steps?.[step.id]?.andClusterItemIds || []);
          const lowGroupIds = new Set<string>([...lowGroupBase.map(f => f.id), ...manualClusterIds]);
          const lowGroup = failureModes.filter(fm => lowGroupIds.has(fm.id));
          const others = failureModes.filter(fm => !lowGroupIds.has(fm.id));

          // 고/중위험 개별 추가
          others.forEach((failureMode) => {
            const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
            const failureNode: ProcessTreeNode = {
              id: `failure-${failureMode.id}`,
              name: customLabel || failureMode.fmeaData?.potentialFailureModes || failureMode.name,
              type: 'failure-mode',
              level: 3,
              children: [],
              parentId: stepNode.id,
              rpn: failureMode.fmeaData?.avgRPN,
              severity: failureMode.fmeaData?.avgS,
              occurrence: failureMode.fmeaData?.avgO,
              detection: failureMode.fmeaData?.avgD,
              rankNumber: failureMode.fmeaData?.rankNumber
            };
            stepNode.children.push(failureNode);
          });

          if (lowGroup.length >= 2) {
            // 저위험 묶음을 AND 서브게이트로 구성
            const andClusterNode: ProcessTreeNode = {
              id: `and-${step.id}-cluster`,
              name: `AND Cluster (${lowGroup.length})`,
              type: 'and-gate',
              level: 3,
              children: [],
              parentId: stepNode.id
            };

            lowGroup.forEach((failureMode) => {
              const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
              const failureNode: ProcessTreeNode = {
                id: `failure-${failureMode.id}`,
                name: customLabel || failureMode.fmeaData?.potentialFailureModes || failureMode.name,
                type: 'failure-mode',
                level: 4,
                children: [],
                parentId: andClusterNode.id,
                rpn: failureMode.fmeaData?.avgRPN,
                severity: failureMode.fmeaData?.avgS,
                occurrence: failureMode.fmeaData?.avgO,
                detection: failureMode.fmeaData?.avgD,
                rankNumber: failureMode.fmeaData?.rankNumber
              };
              andClusterNode.children.push(failureNode);
            });

            stepNode.children.push(andClusterNode);
          } else {
            // 저위험이 1개 이하면 개별 노드로 추가
            lowGroup.forEach((failureMode) => {
              const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
              const failureNode: ProcessTreeNode = {
                id: `failure-${failureMode.id}`,
                name: customLabel || failureMode.fmeaData?.potentialFailureModes || failureMode.name,
                type: 'failure-mode',
                level: 3,
                children: [],
                parentId: stepNode.id,
                rpn: failureMode.fmeaData?.avgRPN,
                severity: failureMode.fmeaData?.avgS,
                occurrence: failureMode.fmeaData?.avgO,
                detection: failureMode.fmeaData?.avgD,
                rankNumber: failureMode.fmeaData?.rankNumber
              };
              stepNode.children.push(failureNode);
            });
          }
        }

        if (stepNode.children.length > 0) {
          orGateNode.children.push(stepNode);
        }
      });

      if (orGateNode.children.length > 0) {
        topEvent.children.push(orGateNode);
      }
    });

    return topEvent;
  }, [riskGroupId, finalGoal, selectedMajorProcess, majorProcesses, selectedItemIds, config?.nodes, config?.steps, config?.links]);

  // 노드 위치 계산 (좌→우 방향, 게이트 타입별 간격 적용)
  const positionedTree = useMemo(() => {
    const nodeWidth = 200; // 고정 가로 크기
    const levelSpacing = 320; // 레벨 간 간격 (겹침 방지)

    // 게이트 타입별 기본 간격
    const getBaseSpacing = (node: ProcessTreeNode): number => {
      if (node.type === 'and-gate') return 120; // 간격 증가
      if (node.type === 'or-gate') return 100; // 간격 증가
      return 80; // failure-mode 또는 top-event (간격 증가)
    };
    
     // 먼저 모든 노드의 높이를 계산 (텍스트 길이에 따른 동적 높이) + 캐싱
     const heightCacheRef = new WeakMap<ProcessTreeNode, number>();
     const calculateNodeHeight = (node: ProcessTreeNode): number => {
       const cached = heightCacheRef.get(node);
       if (cached !== undefined) return cached;
       const lines = wrapLabelLines(node.name, nodeWidth - 16, 12);
       const baseHeight = Math.max(50, lines.length * 16 + 20); // 줄 수에 따른 높이
      
      if (node.children.length === 0) {
        heightCacheRef.set(node, baseHeight);
        return baseHeight;
      }
      
      // 자식 노드들의 총 높이 계산
      const childrenHeights = node.children.map(calculateNodeHeight);
      const totalChildrenHeight = childrenHeights.reduce((sum, height) => sum + height, 0);
      const baseSpacing = getBaseSpacing(node);
      const totalSpacing = (node.children.length - 1) * baseSpacing;
      
      const computed = Math.max(baseHeight, totalChildrenHeight + totalSpacing);
      heightCacheRef.set(node, computed);
      return computed;
    };
    
    const calculateNodePositions = (node: ProcessTreeNode, level: number, startY: number, availableHeight: number): ProcessTreeNode => {
      const x = level * levelSpacing + 50;
      const childrenCount = node.children.length;
      
             if (childrenCount === 0) {
         // 리프 노드
         node.x = x;
         node.y = startY + availableHeight / 2;
         node.width = nodeWidth;
         const lines = wrapLabelLines(node.name, nodeWidth - 16, 12);
         node.height = Math.max(50, lines.length * 16 + 20); // 줄 수에 따른 높이
         return node;
       }
      
      // 자식 노드들의 높이를 미리 계산
      const childHeights = node.children.map(calculateNodeHeight);
      const totalChildrenHeight = childHeights.reduce((sum, height) => sum + height, 0);
      const baseSpacing = getBaseSpacing(node);
      const totalSpacing = (childrenCount - 1) * baseSpacing;
      const requiredHeight = totalChildrenHeight + totalSpacing;

      // 필요한 높이가 사용 가능한 높이보다 크면 간격을 조정
      const actualSpacing = childrenCount > 1
        ? (requiredHeight > availableHeight
            ? Math.max(baseSpacing, (availableHeight - totalChildrenHeight) / (childrenCount - 1))
            : baseSpacing)
        : 0;
      
      const childNodes: ProcessTreeNode[] = [];
      let currentY = startY;
      
      node.children.forEach((child, index) => {
        const childHeight = childHeights[index];
        const childStartY = currentY + (availableHeight - requiredHeight) / 2;
        const positionedChild = calculateNodePositions(child, level + 1, childStartY, childHeight);
        childNodes.push(positionedChild);
        currentY += childHeight + actualSpacing;
      });
      
      // 현재 노드의 위치 계산 (자식들의 중앙)
      const minChildY = Math.min(...childNodes.map(child => child.y || 0));
      const maxChildY = Math.max(...childNodes.map(child => (child.y || 0) + (child.height || 60)));
      const centerY = (minChildY + maxChildY) / 2;
      
             node.x = x;
       node.y = centerY;
       node.width = nodeWidth;
       const lines = wrapLabelLines(node.name, nodeWidth - 16, 12);
       node.height = Math.max(50, lines.length * 16 + 20); // 줄 수에 따른 높이
      
      return node;
    };
    
    // 전체 트리의 높이를 계산하여 컨테이너 높이 결정
    const totalTreeHeight = calculateNodeHeight(processTreeData);
    const containerHeight = Math.max(800, totalTreeHeight + 300); // 여유 공간 증가
    
    return calculateNodePositions(processTreeData, 0, 50, containerHeight - 150);
  }, [processTreeData]);

  // 확대/축소 핸들러
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev + ZOOM_STEP, MAX_SCALE));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev - ZOOM_STEP, MIN_SCALE));
  };

  const handleResetZoom = () => {
    centerDiagram(1);
  };

  // 마우스 이벤트 핸들러
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) { // 좌클릭만
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  // requestAnimationFrame 기반 스로틀 적용
  const rafIdRef = useRef<number | null>(null);
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 문서 레벨 이벤트 리스너로 드래그 종료 안정화
  useEffect(() => {
    const handleDocumentMouseUp = () => {
      setIsDragging(false);
    };

    const handleDocumentMouseLeave = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mouseup', handleDocumentMouseUp);
      document.addEventListener('mouseleave', handleDocumentMouseLeave);
    }

    return () => {
      document.removeEventListener('mouseup', handleDocumentMouseUp);
      document.removeEventListener('mouseleave', handleDocumentMouseLeave);
    };
  }, [isDragging]);

  const handleWheel = (e: React.WheelEvent) => {
    if (disableWheelZoom) return;
    
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      setScale(prev => Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev * delta)));
    });
  };



  // 노드 스타일 계산 (색깔 제거, 기본 스타일만)
  // HTML 스타일 노드 렌더링은 제거 (SVG-only 렌더링으로 일원화)

  // 연결선 그리기 (각진 직선, 트리형식)
  const renderConnections = (node: ProcessTreeNode) => {
    if (!node.children || node.children.length === 0) return null;

    return node.children.map(child => {
      const startX = (node.x || 0) + (node.width || 200);
      const startY = (node.y || 0) + (node.height || 60) / 2;
      const endX = child.x || 0;
      const endY = (child.y || 0) + (child.height || 60) / 2;
      
      // 중간점 계산 (각진 직선을 위한)
      const midX = startX + (endX - startX) / 2;
      
      return (
        <g key={`${node.id}-${child.id}`}>
          {/* 수평선 (시작점에서 중간점까지) */}
          <line
            x1={startX}
            y1={startY}
            x2={midX}
            y2={startY}
            stroke="#333"
            strokeWidth="2"
          />
          {/* 수직선 (중간점에서 자식 노드까지) */}
          <line
            x1={midX}
            y1={startY}
            x2={midX}
            y2={endY}
            stroke="#333"
            strokeWidth="2"
          />
          {/* 수평선 (중간점에서 자식 노드까지) */}
          <line
            x1={midX}
            y1={endY}
            x2={endX}
            y2={endY}
            stroke="#333"
            strokeWidth="2"
            markerEnd="url(#arrowhead)"
          />
        </g>
      );
    });
  };

    // OR/AND 게이트용 간선 중앙 배치 심볼 렌더링
  const renderGateNodes = (node: ProcessTreeNode) => {
    // 게이트 심볼은 게이트 노드(and/or)에서만 렌더링
    if (node.type !== 'and-gate' && node.type !== 'or-gate') return null;
    if (!node.children || node.children.length === 0) return null;

    return node.children.map(child => {
      const startX = (node.x || 0) + (node.width || 200);
      const startY = (node.y || 0) + (node.height || 60) / 2;
      const endX = child.x || 0;
      
      // 중간점 계산 (간선 중앙)
      const midX = startX + (endX - startX) / 2;
      const gateX = midX;
      const gateY = startY;
      
      return (
        <g key={`gate-${node.id}-${child.id}`}>
          {/* 배경 원형 */}
          <circle
            cx={gateX}
            cy={gateY}
            r="14"
            fill="#ffffff"
            stroke="#333333"
            strokeWidth="2"
          />
          
          {/* 게이트 텍스트 */}
          <text
            x={gateX}
            y={gateY + 4}
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill="#333333"
          >
            {node.type === 'or-gate' ? 'OR' : 'AND'}
          </text>
        </g>
      );
    });
  };

  // 모든 노드와 연결선 수집 (메모이즈)
  const allNodes: ProcessTreeNode[] = useMemo(() => {
    const nodes: ProcessTreeNode[] = [];
    const collectNodes = (node: ProcessTreeNode) => {
      nodes.push(node);
      node.children.forEach(child => collectNodes(child));
    };
    collectNodes(positionedTree);
    return nodes;
  }, [positionedTree]);

  // SVG 크기 계산
  const svgWidth = Math.max(1400, ...allNodes.map(node => (node.x || 0) + (node.width || 200) + 100));
  const svgHeight = Math.max(800, ...allNodes.map(node => (node.y || 0) + (node.height || 60) + 100));

  // 컨텐츠 바운딩 박스 및 중앙 계산
  const contentBounds = useMemo(() => {
    const minX = Math.min(...allNodes.map(n => (n.x || 0)));
    const minY = Math.min(...allNodes.map(n => (n.y || 0)));
    const maxX = Math.max(...allNodes.map(n => (n.x || 0) + (n.width || 200)));
    const maxY = Math.max(...allNodes.map(n => (n.y || 0) + (n.height || 60)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    return { minX, minY, maxX, maxY, centerX, centerY };
  }, [allNodes]);

  const centerDiagram = React.useCallback((desiredScale?: number) => {
    const nextScale = desiredScale ?? 1;
    // SVG 좌표(viewBox) 기준으로 중앙 정렬: (pan + scale * center) = viewBoxCenter
    const nextPanX = svgWidth / 2 - nextScale * contentBounds.centerX;
    const nextPanY = svgHeight / 2 - nextScale * contentBounds.centerY;
    setScale(nextScale);
    setPan({ x: nextPanX, y: nextPanY });
  }, [contentBounds.centerX, contentBounds.centerY, svgWidth, svgHeight]);

  // 분석 페이지 진입/데이터 변경/뷰포트 변경 시 컨텐츠 중앙으로 정렬
  useEffect(() => {
    centerDiagram(1);
  }, [centerDiagram, selectedMajorProcess, selectedItemIds, svgWidth, svgHeight]);

  // PNG Export 함수 등록 (새로운 Export Hook 사용)
  useEffect(() => {
    if (!onRegisterExport) return;
    const exportFn = async () => {
      const node = svgRef.current;
      if (!node) return;
      
      try {
        await exportToPNG(node, `process_tree_${riskGroupId}`, svgWidth, svgHeight);
      } catch (error) {
        console.error('Export failed:', error);
        alert('이미지 내보내기에 실패했습니다. 다시 시도해 주세요.');
      }
    };
    onRegisterExport(exportFn);
  }, [onRegisterExport, riskGroupId, svgWidth, svgHeight, exportToPNG]);

  return (
    <div ref={rootRef} className={`w-full h-full bg-white relative ${maxHeightClass || ''}`}>
             {/* 확대/축소 컨트롤 */}
       <div className="absolute top-4 left-4 bg-white border border-gray-300 rounded-lg p-2 shadow-lg z-10" data-export-ignore>
         <div className="flex items-center gap-2">
           <button
             onClick={handleZoomIn}
             className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
             title="확대"
           >
             +
           </button>
           <button
             onClick={handleZoomOut}
             className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
             title="축소"
           >
             -
           </button>
           <span className="px-2 py-1 text-sm font-medium text-gray-700 min-w-[3rem] text-center border border-gray-300 rounded">
             {Math.round(scale * 100)}%
           </span>
           <button
             onClick={handleResetZoom}
             className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
             title="초기화"
           >
             Reset
           </button>
         </div>
       </div>

               {/* Major Process 선택 헤더 컨트롤 */}
        {(!hideProcessSelector && (!selectedItemIds || selectedItemIds.length === 0)) && (
          <div className="absolute top-4 right-4 bg-white border border-gray-300 rounded-lg p-2 shadow-lg z-10" data-export-ignore>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Process:</span>
              <select
                value={selectedMajorProcess || ''}
                onChange={(e) => setSelectedMajorProcess(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {majorProcesses.map((process) => (
                  <option key={process.id} value={process.id}>
                    {process.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

             {/* 다이어그램 영역 */}
      <div 
         className="w-full h-full overflow-hidden"
          ref={containerRef}
         onMouseDown={handleMouseDown}
         onMouseMove={handleMouseMove}
         onMouseUp={handleMouseUp}
         onWheel={disableWheelZoom ? undefined : handleWheel}
         style={{ 
           cursor: isDragging ? 'grabbing' : 'grab',
           userSelect: 'none',
           WebkitUserSelect: 'none',
           MozUserSelect: 'none',
           msUserSelect: 'none'
         }}
       >
        <svg 
          width="100%" 
          height="100%" 
          className="bg-white"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          ref={svgRef}
        >
                     {/* 화살표 마커 정의 */}
           <defs>
             <marker
               id="arrowhead"
               markerWidth="6"
               markerHeight="4"
               refX="5"
               refY="2"
               orient="auto"
             >
               <polygon
                 points="0 0, 6 2, 0 4"
                 fill="#333"
               />
             </marker>
             <filter id="nodeShadow" x="-20%" y="-20%" width="140%" height="140%">
               <feDropShadow dx="0" dy="2" stdDeviation="1.2" floodColor="#000000" floodOpacity="0.12"/>
             </filter>
           </defs>

          <g transform={`scale(${scale}) translate(${pan.x}, ${pan.y})`}>
            {/* 연결선 그리기 */}
            {allNodes.map(node => (
              <g key={`connections-${node.id}`}>
                {renderConnections(node)}
              </g>
            ))}
            
            {/* 게이트 노드 그리기 (연결선 위에) */}
            {allNodes.map(node => (
              <g key={`gates-${node.id}`}>
                {renderGateNodes(node)}
              </g>
            ))}

            {/* 노드 그리기 (SVG 전용) */}
            {allNodes.map(node => {
              const width = node.width || 200;
              const height = node.height || 60;
              const x = node.x || 0;
              const y = node.y || 0;
              const label = getNodeLabel(node);
              const lines = wrapLabelLines(label, width - 16, 12);
              const lineHeight = 16; // 줄 간격 증가
              const centerX = x + width / 2;
              
              // 텍스트 위아래 패딩을 균등하게 분배
              const totalTextHeight = lines.length * lineHeight;
              const topPadding = (height - totalTextHeight) / 2;
              const firstLineY = y + topPadding + lineHeight / 2; // 첫 번째 줄의 중앙점
              
              return (
                <g key={node.id} style={{ cursor: 'default' }}>
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    rx={8}
                    ry={8}
                    fill="#ffffff"
                    stroke={getNodeStrokeColor(node)}
                    strokeWidth={2}
                    filter="url(#nodeShadow)"
                  />
                  <text
                    x={centerX}
                    y={firstLineY}
                    fontSize={12}
                    fontWeight={500}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#000000"
                  >
                    {lines.map((ln, idx) => (
                      <tspan key={idx} x={centerX} y={firstLineY + idx * lineHeight}>{ln}</tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
     </div>
   );
 };

export default ProcessTreeDiagram;
