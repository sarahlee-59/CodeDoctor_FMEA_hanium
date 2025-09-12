/**
 * FaultTreeDiagram - 커스텀 Fault Tree Analysis 다이어그램
 * 
 * 순수 React + SVG만으로 구현한 Fault Tree 시각화 컴포넌트
 * FlatItem 데이터 구조를 활용하여 논리 게이트와 실패 모드를 표현
 * 좌→우 방향의 트리 구조로 표시
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getFlatItemsForRiskGroup, type FlatItem } from '../../../entities/flatItem';
// Toast/TreeToasts 관련 기능 제거
import { useFaultTreeConfig } from './faultTreeStorage';
import { FaultTreeManager, type FaultTreeNode } from './managers/FaultTreeManager';
import { FaultTreeUIManager } from './managers/FaultTreeUIManager';

// 게이트 타입 결정을 위한 상수 및 유틸 (모듈 스코프)
const GATE_THRESHOLDS = {
  HIGH_RPN: 150,
  LOW_RPN: 50,
  HIGH_SEVERITY: 8,
  MIN_FAILURE_MODES: 1
} as const;

const analyzeFailureModes = (failureModes: FlatItem[]) => {
  const totalRPN = failureModes.reduce((sum, fm) => sum + (fm.fmeaData?.avgRPN || 0), 0);
  const avgRPN = failureModes.length > 0 ? totalRPN / failureModes.length : 0;
  const highRPNCount = failureModes.filter(fm => (fm.fmeaData?.avgRPN || 0) > GATE_THRESHOLDS.HIGH_RPN).length;
  const highSeverityCount = failureModes.filter(fm => (fm.fmeaData?.avgS || 0) >= GATE_THRESHOLDS.HIGH_SEVERITY).length;
  return { avgRPN, highRPNCount, highSeverityCount };
};

const areAllLowRiskFailureModes = (failureModes: FlatItem[]): boolean => {
  const { avgRPN, highSeverityCount } = analyzeFailureModes(failureModes);
  return avgRPN < GATE_THRESHOLDS.LOW_RPN && highSeverityCount === 0;
};

const isLowRiskFailureMode = (fm: FlatItem): boolean => {
  const rpn = fm.fmeaData?.avgRPN || 0;
  const severity = fm.fmeaData?.avgS || 0;
  return rpn < GATE_THRESHOLDS.LOW_RPN && severity < GATE_THRESHOLDS.HIGH_SEVERITY;
};

interface FaultTreeDiagramProps {
  riskGroupId: number;
  finalGoal?: string;
  selectedItemIds?: string[]; // 선택된 FailureMode만 표시
}

const FaultTreeDiagram: React.FC<FaultTreeDiagramProps> = ({ riskGroupId, finalGoal, selectedItemIds }) => {
  const [, forceUpdate] = useState({});
  const triggerRerender = () => forceUpdate({});
  
  // 확대/축소 상태
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  // 상단 프로세스 드롭다운 제거: 선택 상태 불필요

  // Manager 초기화
  const managerRef = useRef<FaultTreeManager | null>(null);
  const uiManagerRef = useRef<FaultTreeUIManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new FaultTreeManager();
  }
  if (!uiManagerRef.current) {
    uiManagerRef.current = new FaultTreeUIManager();
  }
  
  const manager = managerRef.current;
  const uiManager = uiManagerRef.current;

  // FaultTree 전용 설정
  const { config } = useFaultTreeConfig(riskGroupId);

  // Manager 초기화 및 정리
  useEffect(() => {
    manager.initialize();
    uiManager.initialize();
    // toast 기능 제거
    manager.setOnStateChange(triggerRerender);
    uiManager.setOnStateChange(triggerRerender);
    // toast 기능 제거
    
    return () => {
      manager.cleanup();
      uiManager.cleanup();
      // toast 기능 제거
    };
  }, [manager, uiManager]);

  // Major Process 목록 가져오기
  const majorProcesses = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    return flatItems
      .filter(item => item.level === 0 && item.isFolder)
      .sort((a, b) => a.order - b.order);
  }, [riskGroupId]);

  // 프로세스 선택 관련 사이드이펙트 제거

  // 사용하지 않는 이전 유틸 제거됨 (단일/고위험 체크)

  // FlatItem을 Fault Tree 구조로 변환
  const faultTreeData = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    
    // Top Event (최상위 이벤트)
    const topEvent: FaultTreeNode = {
      id: 'top-event',
      name: finalGoal || 'System Failure',
      type: 'top-event',
      level: 0,
      children: []
    };

    // 표시할 Major Process 결정
    let processesToShow = [] as typeof majorProcesses;
    if (selectedItemIds && selectedItemIds.length > 0) {
      const selectedSet = new Set(selectedItemIds);
      const stepIdsWithSelection = new Set(
        flatItems
          .filter(item => !item.isFolder && item.parentId && selectedSet.has(item.id))
          .map(item => item.parentId as string)
      );
      const majorIdsWithSelection = new Set(
        flatItems
          .filter(item => item.level === 1 && item.isFolder && stepIdsWithSelection.has(item.id))
          .map(step => step.parentId as string)
      );
      processesToShow = majorProcesses.filter(p => majorIdsWithSelection.has(p.id));
    } else {
      // 선택 모드가 아니면 모든 프로세스를 표시
      processesToShow = majorProcesses;
    }

    processesToShow.forEach((majorProcess) => {
      const orGateNode: FaultTreeNode = {
        id: `or-${majorProcess.id}`,
        name: majorProcess.name,
        type: 'or-gate',
        level: 1,
        children: [],
        parentId: topEvent.id
      };

      // 해당 Major Process의 Step들을 동적 게이트로 변환
      const steps = flatItems
        .filter(item => item.level === 1 && item.isFolder && item.parentId === majorProcess.id)
        .sort((a, b) => a.order - b.order);

      steps.forEach((step) => {
        // 해당 Step의 Failure Mode들 수집
        const failureModes = flatItems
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
        const allLow = areAllLowRiskFailureModes(failureModes) && failureModes.length >= 2;
        stepGateType = allLow ? 'and-gate' : 'or-gate';
        const stepCfg = config?.steps?.[step.id];
        if (stepCfg?.gateTypeOverride) stepGateType = stepCfg.gateTypeOverride;

        const stepNode: FaultTreeNode = {
          id: `${stepGateType}-${step.id}`,
          name: step.name,
          type: stepGateType,
          level: 2,
          children: [],
          parentId: orGateNode.id
        };

        if (hasLinkGroups) {
          // 2) 링크 그룹을 타겟별로 게이트 노드로 표현 (게이트 라벨에 타겟 이름 표시)
          const addSourceNodes = (parent: FaultTreeNode, sourceIds: string[], level: number) => {
            sourceIds.forEach((sid) => {
              const source = failureModes.find(f => f.id === sid);
              if (!source) return;
              const customLabel = config?.nodes?.[source.id]?.customLabel;
              const node: FaultTreeNode = {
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
            const gateNode: FaultTreeNode = {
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
              const node: FaultTreeNode = {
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
          const lowGroupBase = failureModes.filter(isLowRiskFailureMode);
          const manualClusterIds = (config?.steps?.[step.id]?.andClusterItemIds || []);
          const lowGroupIds = new Set<string>([...lowGroupBase.map(f => f.id), ...manualClusterIds]);
          const lowGroup = failureModes.filter(fm => lowGroupIds.has(fm.id));
          const others = failureModes.filter(fm => !lowGroupIds.has(fm.id));

          // 고/중위험 개별 추가
          others.forEach((failureMode) => {
            const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
            const failureNode: FaultTreeNode = {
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
            const andClusterNode: FaultTreeNode = {
              id: `and-${step.id}-cluster`,
              name: `AND Cluster (${lowGroup.length})`,
              type: 'and-gate',
              level: 3,
              children: [],
              parentId: stepNode.id
            };

            lowGroup.forEach((failureMode) => {
              const customLabel = config?.nodes?.[failureMode.id]?.customLabel;
              const failureNode: FaultTreeNode = {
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
              const failureNode: FaultTreeNode = {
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
  }, [riskGroupId, finalGoal, selectedItemIds, majorProcesses, config?.nodes, config?.steps, config?.links]);

  // 노드 위치 계산 (좌→우 방향, 게이트 타입별 간격 적용)
  const positionedTree = useMemo(() => {
    const nodeWidth = 200; // 고정 가로 크기
    const levelSpacing = 300; // 레벨 간 간격

    // 게이트 타입별 기본 간격
    const getBaseSpacing = (node: FaultTreeNode): number => {
      if (node.type === 'and-gate') return 90;
      if (node.type === 'or-gate') return 60;
      return 40; // failure-mode 또는 top-event
    };
    
         // 먼저 모든 노드의 높이를 계산
     const calculateNodeHeight = (node: FaultTreeNode): number => {
       const baseHeight = Math.max(50, Math.ceil(node.name.length / 30) * 15 + 30);
      
      if (node.children.length === 0) {
        return baseHeight;
      }
      
      // 자식 노드들의 총 높이 계산
      const childrenHeights = node.children.map(calculateNodeHeight);
      const totalChildrenHeight = childrenHeights.reduce((sum, height) => sum + height, 0);
      const baseSpacing = getBaseSpacing(node);
      const totalSpacing = (node.children.length - 1) * baseSpacing;
      
      return Math.max(baseHeight, totalChildrenHeight + totalSpacing);
    };
    
    const calculateNodePositions = (node: FaultTreeNode, level: number, startY: number, availableHeight: number): FaultTreeNode => {
      const x = level * levelSpacing + 50;
      const childrenCount = node.children.length;
      
             if (childrenCount === 0) {
         // 리프 노드
         node.x = x;
         node.y = startY + availableHeight / 2;
         node.width = nodeWidth;
         node.height = Math.max(50, Math.ceil(node.name.length / 30) * 15 + 30);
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
      
      const childNodes: FaultTreeNode[] = [];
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
       node.height = Math.max(50, Math.ceil(node.name.length / 30) * 15 + 30);
      
      return node;
    };
    
    // 전체 트리의 높이를 계산하여 컨테이너 높이 결정
    const totalTreeHeight = calculateNodeHeight(faultTreeData);
    const containerHeight = Math.max(800, totalTreeHeight + 200); // 여유 공간 추가
    
    return calculateNodePositions(faultTreeData, 0, 50, containerHeight - 100);
  }, [faultTreeData]);

  // 빈 상태 여부: top-event 외에 자식이 없으면 빈 상태로 간주
  const hasContent = useMemo(() => {
    return (faultTreeData.children && faultTreeData.children.length > 0);
  }, [faultTreeData]);

  // 확대/축소 핸들러
  const handleZoomIn = () => {
    setScale(prev => Math.min(prev * 1.2, 3));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev / 1.2, 0.3));
  };

  const handleResetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  // 마우스 이벤트 핸들러
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) { // 좌클릭만
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(prev => Math.max(0.3, Math.min(3, prev * delta)));
  };

  // 노드 클릭 핸들러
  const handleNodeClick = (_node: FaultTreeNode) => {
    // 클릭 시 별도 동작 없음 (불필요 기능 제거)
  };

  // 노드 스타일 계산 (색깔 제거, 기본 스타일만)
  const getNodeStyle = (node: FaultTreeNode) => {
    return {
      width: node.width || 200,
      height: node.height || 60,
      borderRadius: '8px',
      border: '2px solid #333',
      backgroundColor: '#ffffff',
      color: '#000000',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2px',
      fontSize: '12px',
      fontWeight: '500',
      textAlign: 'center' as const,
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      wordBreak: 'break-word' as const,
      lineHeight: '1.0',
      userSelect: 'none' as const,
      WebkitUserSelect: 'none' as const,
      MozUserSelect: 'none' as const,
      msUserSelect: 'none' as const
    };
  };

  // 노드 라벨 계산
  const getNodeLabel = (node: FaultTreeNode) => {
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

  // 연결선 그리기 (각진 직선, 트리형식)
  const renderConnections = (node: FaultTreeNode) => {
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
  const renderGateNodes = (node: FaultTreeNode) => {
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

  // 모든 노드와 연결선 수집
  const allNodes: FaultTreeNode[] = [];
  const collectNodes = (node: FaultTreeNode) => {
    allNodes.push(node);
    node.children.forEach(child => collectNodes(child));
  };
  collectNodes(positionedTree);

  // SVG 크기 계산
  const svgWidth = Math.max(1400, ...allNodes.map(node => (node.x || 0) + (node.width || 200) + 100));
  const svgHeight = Math.max(800, ...allNodes.map(node => (node.y || 0) + (node.height || 60) + 100));

  // 컨테이너에 맞춰 자동 줌/중앙 정렬 (프로세스 변경 또는 레이아웃 갱신 시)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    if (cw <= 0 || ch <= 0) return;
    const fitScale = Math.min(cw / svgWidth, ch / svgHeight);
    const newScale = Math.max(0.3, Math.min(3, fitScale * 0.95));
    setScale(newScale);
    setPan({ x: (cw - svgWidth * newScale) / 2, y: (ch - svgHeight * newScale) / 2 });
  }, [svgWidth, svgHeight, selectedItemIds]);

  return (
    <div className="w-full h-full bg-white relative">
             {/* 확대/축소 컨트롤 */}
      <div className="absolute top-4 left-4 bg-white border border-gray-300 rounded-lg p-2 shadow-lg z-10">
        <div className="flex gap-2">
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
          <button
            onClick={handleResetZoom}
            className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
            title="초기화"
          >
            Reset
          </button>
        </div>
      </div>

             {/* 다이어그램 영역 */}
      <div 
         className="w-full h-full overflow-hidden"
          ref={containerRef}
         onMouseDown={handleMouseDown}
         onMouseMove={handleMouseMove}
         onMouseUp={handleMouseUp}
         onWheel={handleWheel}
         style={{ 
           cursor: isDragging ? 'grabbing' : 'grab',
           userSelect: 'none',
           WebkitUserSelect: 'none',
           MozUserSelect: 'none',
           msUserSelect: 'none'
         }}
       >
        {!hasContent ? (
          <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">
            No data found
          </div>
        ) : (
          <svg 
            width={svgWidth} 
            height={svgHeight} 
            className="bg-white"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
              transformOrigin: '0 0'
            }}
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
            </defs>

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

            {/* 노드 그리기 */}
            {allNodes.map(node => (
              <g key={node.id}>
                <foreignObject
                  x={node.x || 0}
                  y={node.y || 0}
                  width={node.width || 200}
                  height={node.height || 60}
                >
                  <div
                    style={getNodeStyle(node)}
                    onClick={() => handleNodeClick(node)}
                    title={node.name}
                  >
                    <div style={{ whiteSpace: 'pre-line', overflow: 'hidden' }}>
                      {getNodeLabel(node)}
                    </div>
                  </div>
                </foreignObject>
              </g>
            ))}
          </svg>
        )}
      </div>

             {/* 토스트 기능 제거됨 */}
    </div>
  );
};

export default FaultTreeDiagram;
