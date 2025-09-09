/**
 * FaultTreeDiagram - 커스텀 Fault Tree Analysis 다이어그램
 * 
 * 순수 React + SVG만으로 구현한 Fault Tree 시각화 컴포넌트
 * FlatItem 데이터 구조를 활용하여 논리 게이트와 실패 모드를 표현
 * 좌→우 방향의 트리 구조로 표시
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getFlatItemsForRiskGroup } from '../../../entities/flatItem';
import { type FlatItem } from '../../../entities/flatItem';
import { TreeViewToastManager } from '../fmeaTable/managers/TreeViewToastManager';
import TreeToasts from "../processMap/RiskStepsView/FMEADataToast";
import { FaultTreeManager, type FaultTreeNode } from './managers/FaultTreeManager';
import { FaultTreeUIManager } from './managers/FaultTreeUIManager';

interface FaultTreeDiagramProps {
  riskGroupId: number;
  finalGoal?: string;
}

const FaultTreeDiagram: React.FC<FaultTreeDiagramProps> = ({ riskGroupId, finalGoal }) => {
  const [, forceUpdate] = useState({});
  const triggerRerender = () => forceUpdate({});
  
  // 확대/축소 상태
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Major Process 선택 상태 (기본값을 첫 번째 프로세스로 설정)
  const [selectedMajorProcess, setSelectedMajorProcess] = useState<string | null>(null);

  // 게이트 타입 결정을 위한 상수 정의
  const GATE_THRESHOLDS = {
    HIGH_RPN: 150,        // 높은 RPN 기준값
    LOW_RPN: 50,          // 낮은 RPN 기준값
    HIGH_SEVERITY: 8,     // 높은 심각도 기준값
    MIN_FAILURE_MODES: 1  // 최소 실패 모드 개수
  } as const;

  // Manager 초기화
  const managerRef = useRef<FaultTreeManager | null>(null);
  const uiManagerRef = useRef<FaultTreeUIManager | null>(null);
  const treeToastManagerRef = useRef<TreeViewToastManager | null>(null);
  
  if (!managerRef.current) {
    managerRef.current = new FaultTreeManager();
  }
  if (!uiManagerRef.current) {
    uiManagerRef.current = new FaultTreeUIManager();
  }
  if (!treeToastManagerRef.current) {
    treeToastManagerRef.current = new TreeViewToastManager();
  }
  
  const manager = managerRef.current;
  const uiManager = uiManagerRef.current;
  const treeToastManager = treeToastManagerRef.current;

  // Manager 초기화 및 정리
  useEffect(() => {
    manager.initialize();
    uiManager.initialize();
    treeToastManager.initialize();
    manager.setOnStateChange(triggerRerender);
    uiManager.setOnStateChange(triggerRerender);
    treeToastManager.setOnStateChange(triggerRerender);
    
    return () => {
      manager.cleanup();
      uiManager.cleanup();
      treeToastManager.cleanup();
    };
  }, [manager, uiManager, treeToastManager]);

  // Major Process 목록 가져오기
  const majorProcesses = useMemo(() => {
    const flatItems = getFlatItemsForRiskGroup(riskGroupId);
    return flatItems
      .filter(item => item.level === 0 && item.isFolder)
      .sort((a, b) => a.order - b.order);
  }, [riskGroupId]);

  // 첫 번째 프로세스를 기본 선택으로 설정
  useEffect(() => {
    if (majorProcesses.length > 0 && !selectedMajorProcess) {
      setSelectedMajorProcess(majorProcesses[0].id);
    }
  }, [majorProcesses, selectedMajorProcess]);

  // Process 변경 시 자동으로 확대/축소 초기화
  useEffect(() => {
    if (selectedMajorProcess) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    }
  }, [selectedMajorProcess]);

  // 게이트 타입 결정을 위한 유틸리티 함수들
  const analyzeFailureModes = (failureModes: FlatItem[]) => {
    const totalRPN = failureModes.reduce((sum, fm) => sum + (fm.fmeaData?.avgRPN || 0), 0);
    const avgRPN = totalRPN / failureModes.length;
    const highRPNCount = failureModes.filter(fm => (fm.fmeaData?.avgRPN || 0) > GATE_THRESHOLDS.HIGH_RPN).length;
    const highSeverityCount = failureModes.filter(fm => (fm.fmeaData?.avgS || 0) >= GATE_THRESHOLDS.HIGH_SEVERITY).length;
    
    return { avgRPN, highRPNCount, highSeverityCount };
  };

  const isSingleFailureMode = (failureModes: FlatItem[]): boolean => {
    return failureModes.length === GATE_THRESHOLDS.MIN_FAILURE_MODES;
  };

  const hasHighRiskFailureModes = (failureModes: FlatItem[]): boolean => {
    const { highRPNCount, highSeverityCount } = analyzeFailureModes(failureModes);
    return highRPNCount > 0 || highSeverityCount > 0;
  };

  const areAllLowRiskFailureModes = (failureModes: FlatItem[]): boolean => {
    const { avgRPN, highSeverityCount } = analyzeFailureModes(failureModes);
    return avgRPN < GATE_THRESHOLDS.LOW_RPN && highSeverityCount === 0;
  };

  // 메인 게이트 타입 결정 함수
  const determineGateType = (failureModes: FlatItem[]): 'and-gate' | 'or-gate' => {
    if (failureModes.length === 0) return 'or-gate';
    
    // 조건 1: 단일 실패 모드 체크
    if (isSingleFailureMode(failureModes)) {
      return 'or-gate';
    }
    
    // 조건 2: 높은 위험도 실패 모드 존재 체크
    if (hasHighRiskFailureModes(failureModes)) {
      return 'or-gate';
    }
    
    // 조건 3: 모두 낮은 위험도 실패 모드 체크
    if (areAllLowRiskFailureModes(failureModes)) {
      return 'and-gate';
    }
    
    // 기본값: 보수적 접근으로 OR 게이트
    return 'or-gate';
  };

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

    // 선택된 Major Process만 표시 (무조건 개별 프로세스 선택)
    const processesToShow = selectedMajorProcess 
      ? majorProcesses.filter(p => p.id === selectedMajorProcess)
      : [];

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
          .sort((a, b) => a.order - b.order);

        // 게이트 타입 결정
        const gateType = determineGateType(failureModes);
        
        const dynamicGateNode: FaultTreeNode = {
          id: `${gateType}-${step.id}`,
          name: step.name,
          type: gateType,
          level: 2,
          children: [],
          parentId: orGateNode.id
        };

        // Failure Mode들 추가
        failureModes.forEach((failureMode) => {
          const failureNode: FaultTreeNode = {
            id: `failure-${failureMode.id}`,
            name: failureMode.fmeaData?.potentialFailureModes || failureMode.name,
            type: 'failure-mode',
            level: 3,
            children: [],
            parentId: dynamicGateNode.id,
            rpn: failureMode.fmeaData?.avgRPN,
            severity: failureMode.fmeaData?.avgS,
            occurrence: failureMode.fmeaData?.avgO,
            detection: failureMode.fmeaData?.avgD,
            rankNumber: failureMode.fmeaData?.rankNumber
          };
          dynamicGateNode.children.push(failureNode);
        });

        if (dynamicGateNode.children.length > 0) {
          orGateNode.children.push(dynamicGateNode);
        }
      });

      if (orGateNode.children.length > 0) {
        topEvent.children.push(orGateNode);
      }
    });

    return topEvent;
  }, [riskGroupId, finalGoal, selectedMajorProcess, majorProcesses]);

  // 노드 위치 계산 (좌→우 방향, 겹침 방지 개선)
  const positionedTree = useMemo(() => {
    const nodeWidth = 200; // 고정 가로 크기
    const levelSpacing = 300; // 레벨 간 간격
    const nodeSpacing = 60; // 노드 간 간격
    
         // 먼저 모든 노드의 높이를 계산
     const calculateNodeHeight = (node: FaultTreeNode): number => {
       const baseHeight = Math.max(50, Math.ceil(node.name.length / 30) * 15 + 30);
      
      if (node.children.length === 0) {
        return baseHeight;
      }
      
      // 자식 노드들의 총 높이 계산
      const childrenHeights = node.children.map(calculateNodeHeight);
      const totalChildrenHeight = childrenHeights.reduce((sum, height) => sum + height, 0);
      const totalSpacing = (node.children.length - 1) * nodeSpacing;
      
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
      const totalSpacing = (childrenCount - 1) * nodeSpacing;
      const requiredHeight = totalChildrenHeight + totalSpacing;
      
             // 필요한 높이가 사용 가능한 높이보다 크면 간격을 조정
       const actualSpacing = requiredHeight > availableHeight 
         ? Math.max(30, (availableHeight - totalChildrenHeight) / (childrenCount - 1))
         : nodeSpacing;
      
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
  const handleNodeClick = (node: FaultTreeNode) => {
    if (node.type === 'failure-mode' && node.rpn) {
      // Failure Mode 노드인 경우 TreeToast 사용
      const fmeaData = {
        potentialFailureModes: node.name,
        potentialCausesOfFailure: 'Failure cause information',
        potentialEffectsOfFailure: 'Failure effect information',
        avgO: node.occurrence || 0,
        avgS: node.severity || 0,
        avgD: node.detection || 0,
        avgRPN: node.rpn || 0,
        rankNumber: node.rankNumber || 1,
        notes: 'Additional notes and examples'
      };
      treeToastManager.showFMEAToast(fmeaData, node.name, node.id);
    }
    // 다른 노드 타입은 클릭해도 아무 동작 안함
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

               {/* Major Process 선택 헤더 컨트롤 */}
        <div className="absolute top-4 right-4 bg-white border border-gray-300 rounded-lg p-2 shadow-lg z-10">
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

             {/* 다이어그램 영역 */}
       <div 
         className="w-full h-full overflow-hidden"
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
      </div>

             {/* FMEADataToast 컴포넌트 */}
      <FMEADataToast toastManager={treeToastManager} />
     </div>
   );
 };

export default FaultTreeDiagram;
