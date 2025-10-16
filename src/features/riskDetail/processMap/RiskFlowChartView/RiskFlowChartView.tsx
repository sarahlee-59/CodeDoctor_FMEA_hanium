/**
 * RiskFlowChartView - Interactive Fishbone Diagram for FMEA Risk Analysis
 * 
 * 이 컴포넌트는 FMEA 데이터를 Fishbone(Ishikawa) 다이어그램 형태로 시각화합니다.
 * - Major Process들이 중앙 spine에서 위아래로 번갈아 배치
 * - Step들은 계층적으로 확장/축소 가능
 * - 레벨별 색상과 크기 자동 조정
 * - 실시간 업데이트 지원
 */

import React, { useCallback, useMemo, useState } from 'react';
import { FiBarChart } from 'react-icons/fi';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  NodeToolbar,
  Position,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node
} from 'reactflow';
import 'reactflow/dist/style.css';
import type { FlatItem } from '../../../../entities/flatItem';

// 🎯 타입 정의
interface SelectedItem {
  type: 'majorProcess' | 'step' | 'failureMode';
  majorProcessIndex?: number;
  stepIndex?: number;
  itemIndex?: number;
  isClosing?: boolean;
}

interface RiskFlowChartViewProps {
  flatItems: FlatItem[];
  selectedRisk?: string;
  finalGoal?: string;
  selectedItem?: SelectedItem | null;
  onItemSelect?: (item: SelectedItem | null) => void;
  rtUpdateEnabled?: boolean;
  onRtUpdateToggle?: (enabled: boolean) => void;
  riskGroupId?: number;
}



interface ColorTheme {
  bg: string;
  border: string;
  text: string;
}

// 🎯 상수 정의
const LAYOUT_CONFIG = {
  STEP_VERTICAL_SPACING: 70,
  STEP_NODE_HEIGHT: 50,
  STEP_NODE_WIDTH: 180,
  MAJOR_PROCESS_SPACING: 150,
  SPINE_START_X: 100,
  SPINE_Y: 300,
  UPPER_BRANCH_LENGTH: 100,
  LOWER_BRANCH_LENGTH: 60,
  LEVEL_SIZE_REDUCTION: 4, // 레벨당 크기 감소량
} as const;

const LEVEL_COLORS: readonly ColorTheme[] = [
  { bg: '#e0f2fe', border: '#0277bd', text: '#01579b' }, // Level 1
  { bg: '#f3e8ff', border: '#7c3aed', text: '#581c87' }, // Level 2  
  { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' }, // Level 3
  { bg: '#dcfce7', border: '#16a34a', text: '#14532d' }, // Level 4+
] as const;

const SPINE_STYLE = {
  stroke: '#ffffff',
  strokeWidth: 6,
} as const;

const GOAL_NODE_STYLE = {
  backgroundColor: '#dcfce7',
  borderColor: '#16a34a',
  color: '#14532d',
  fontWeight: 'bold',
  fontSize: '12px',
  borderWidth: '3px',
} as const;

// 🎯 유틸리티 함수들

/**
 * FlatItem의 실제 level을 부모 관계를 통해 계산합니다.
 * 폴더 이동 시 level 값이 업데이트되지 않을 수 있으므로 실시간 계산이 필요합니다.
 */
const calculateActualLevel = (stepItem: FlatItem, flatItems: FlatItem[]): number => {
  let currentLevel = 0;
  let currentItem: FlatItem | null = stepItem;
  
  while (currentItem && currentItem.parentId !== null) {
    currentLevel++;
    currentItem = flatItems.find((item: FlatItem) => item.id === currentItem!.parentId) || null;
  }
  
  return Math.max(currentLevel, 1);
};

/**
 * 레벨에 따른 노드 크기와 중앙 정렬된 위치를 계산합니다.
 * 상위 레벨일수록 노드가 작아지고 중앙 정렬을 유지합니다.
 */
const calculateNodeSizeAndPosition = (level: number, baseX: number, baseY: number) => {
  const levelReduction = Math.max(0, level - 1) * LAYOUT_CONFIG.LEVEL_SIZE_REDUCTION;
  const nodeWidth = LAYOUT_CONFIG.STEP_NODE_WIDTH - levelReduction;
  const nodeHeight = LAYOUT_CONFIG.STEP_NODE_HEIGHT;
  const adjustedX = baseX + levelReduction / 2;
  const adjustedY = baseY;
  
  return { nodeWidth, nodeHeight, adjustedX, adjustedY };
};

/**
 * Fishbone 다이어그램의 중앙 spine 노드들을 생성합니다.
 */
const createSpineNodes = (spineStartX: number, spineEndX: number): Node[] => {
  const nodes: Node[] = [];
  
  // Spine 시작 노드
  nodes.push(
    createNode(
      'spine-start',
      '',
      { x: spineStartX, y: LAYOUT_CONFIG.SPINE_Y },
      'default',
      8,
      8,
      {
        backgroundColor: '#ffffff',
        border: 'none',
        borderRadius: '50%',
      },
      Position.Right,
      undefined,
      false
    )
  );

  // Spine 끝 노드
  nodes.push(
    createNode(
      'spine-end',
      '',
      { x: spineEndX, y: LAYOUT_CONFIG.SPINE_Y },
      'default',
      8,
      8,
      {
        backgroundColor: '#ffffff',
        border: 'none',
        borderRadius: '50%',
      },
      Position.Right,
      Position.Left,
      false
    )
  );
  
  return nodes;
};

const createGoalNode = (spineEndX: number, finalGoal?: string): Node => {
  const goalNodeId = 'successful-treatment';
  const displayGoal = finalGoal || 'Successful Treatment';
  
  return createNode(
    goalNodeId,
    displayGoal,
    { x: spineEndX + 50, y: LAYOUT_CONFIG.SPINE_Y - 22.5 },
    'output',
    160,
    60,
    GOAL_NODE_STYLE,
    undefined,
    Position.Left,
    false
  );
};

const createSpineEdges = (): Edge[] => {
  const edges: Edge[] = [];
  
  // Main spine 엣지
  edges.push(
    createEdge(
      'main-spine',
      'spine-start',
      'spine-end',
      false,
      SPINE_STYLE,
      'straight'
    )
  );
  
  // Spine에서 goal로 연결
  edges.push(
    createEdge(
      'spine-to-goal',
      'spine-end',
      'successful-treatment',
      false,
      { 
        stroke: '#16a34a', 
        strokeWidth: 6,
      },
      'straight'
    )
  );
  
  return edges;
};

// 🎯 통합된 색상 헬퍼 함수
const getStepColor = (level: number, isExpanded: boolean) => {
  const colorIndex = Math.min(level - 1, LEVEL_COLORS.length - 1);
  const color = LEVEL_COLORS[colorIndex];
  
  return {
    backgroundColor: isExpanded ? color.border : color.bg,
    borderColor: color.border,
    color: isExpanded ? '#ffffff' : color.text
  };
};

// 노드 생성 헬퍼 함수
const createNode = (
  id: string,
  label: string,
  position: { x: number; y: number },
  type: string = 'default',
  width: number = 200,
  height: number = 60,
  style: Record<string, string | number> = {},
  sourcePosition?: Position,
  targetPosition?: Position,
  draggable: boolean = true,
  data: Record<string, unknown> = {}
): Node => ({
  id,
  type,
  position,
  data: { label, ...data },
  draggable,
  style: {
    width,
    height,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid #ccc',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    color: '#333',
    fontSize: '14px',
    fontWeight: '500',
    textAlign: 'center',
    padding: '8px',
    ...style,
  },
  sourcePosition,
  targetPosition,
});

// 엣지 생성 헬퍼 함수
const createEdge = (
  id: string,
  source: string,
  target: string,
  animated: boolean = false,
  style: Record<string, string | number> = {},
  type: string = 'smoothstep'
): Edge => ({
  id,
  source,
  target,
  type,
  animated,
  style: {
    stroke: '#6366f1',
    strokeWidth: 2,
    ...style,
  },
});

// Fishbone/Process MAP 형태의 플로우 데이터 준비 함수 - FlatItem 기반으로 변경
const prepareFishboneFlowData = (flatItems: FlatItem[], expandedProcesses: Set<number>, expandedSteps: Set<string>, isLocked: boolean, finalGoal?: string): { initialNodes: Node[], initialEdges: Edge[] } => {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  if (flatItems.length === 0) {
    return { initialNodes: nodes, initialEdges: edges };
  }

  // FlatItem에서 Major Process들을 추출하고 order로 정렬
  const majorProcesses = flatItems
    .filter(item => item.level === 0 && item.isFolder) // Major Process는 level 0이고 폴더
    .sort((a, b) => a.order - b.order); // order 순으로 정렬

  // Fishbone 메인 spine 설정
  const spineStartX = LAYOUT_CONFIG.SPINE_START_X;
  
  // ✅ Major Process 개수에 따라 동적으로 spine 확장
  const dynamicSpineLength = (majorProcesses.length * LAYOUT_CONFIG.MAJOR_PROCESS_SPACING) + LAYOUT_CONFIG.MAJOR_PROCESS_SPACING;
  const spineEndX = spineStartX + dynamicSpineLength;
  
  // ✅ Spine, Goal 노드 및 엣지 생성
  const spineNodes = createSpineNodes(spineStartX, spineEndX);
  const goalNode = createGoalNode(spineEndX, finalGoal);
  const spineEdges = createSpineEdges();
  
  nodes.push(...spineNodes, goalNode);
  edges.push(...spineEdges);

  // 모든 레벨의 Step들을 동적 Y 위치로 일렬 배치하는 함수
  const renderStepsWithDynamicPositions = (
    directSteps: FlatItem[],
    majorProcessIndex: number,
    baseX: number,
    baseY: number,
    isUpper: boolean
  ) => {
    let currentYOffset = 0; // 전체 Major Process 내에서의 Y 오프셋
    
    // 모든 Step을 순회하면서 동적으로 Y 위치 계산
    const renderStepAtPosition = (
      steps: FlatItem[],
      stepIndexPath: number[] = []
    ) => {
      steps.forEach((step, stepIndex) => {
        const currentStepIndexPath = [...stepIndexPath, stepIndex];
        // 🎯 FlatItem ID를 기반으로 step 노드 ID 생성 (level 변경에도 불변)
        const stepNodeId = `step-${step.id}`;
        
        // 현재 Step의 Y 위치 계산
        const stepX = baseX;
        let stepY;
        
              if (isUpper) {
        stepY = baseY - 80 - (currentYOffset * LAYOUT_CONFIG.STEP_VERTICAL_SPACING);
      } else {
        stepY = baseY + 80 + (currentYOffset * LAYOUT_CONFIG.STEP_VERTICAL_SPACING);
      }
        
        currentYOffset++; // 현재 Step이 한 자리 차지
        
        // 🎯 Step 관련 데이터 계산 - level 조건 제거하고 parentId로만 직계 자식 판단
        const childSteps = flatItems.filter(item =>
          item.isFolder &&
          item.parentId === step.id  // parentId만으로 직계 자식 판단 (level 조건 제거)
        ).sort((a, b) => a.order - b.order);

        const childStepCount = childSteps.length;
        const isStepExpanded = expandedSteps.has(stepNodeId);

        // 🐛 디버그: Step 노드 렌더링 정보
        if (childStepCount > 0) {
          console.log(`📊 Step 노드 렌더링:`, {
            stepName: step.name,
            stepNodeId,
            childStepCount,
            isStepExpanded,
            childSteps: childSteps.map(c => ({ id: c.id, name: c.name }))
          });
        }
        
        // 🎯 Step 번호 계산 - order 속성 기반으로 좌측 컨테이너와 일치
        const calculateStepNumber = (item: FlatItem, flatItems: FlatItem[]): string => {
          const numbers: number[] = [];
          let currentItem: FlatItem | undefined = item;

          // 루트까지 거슬러 올라가며 각 레벨에서의 order 수집
          while (currentItem) {
            if (currentItem.level === 0) {
              // Major Process level
              numbers.unshift(currentItem.order + 1); // order는 0부터 시작하므로 +1
              break;
            } else {
              // Step levels
              numbers.unshift(currentItem.order + 1);
              currentItem = flatItems.find(i => i.id === currentItem!.parentId);
            }
          }

          return numbers.join('.');
        };

        const stepNumber = calculateStepNumber(step, flatItems);

        // Step 레이블 생성
        let stepLabel = `${stepNumber} ${step.name}`;
        const fullStepLabel = `${stepNumber} ${step.name}`;

        if (childStepCount > 0) {
          stepLabel = `${stepNumber} ${step.name} (${childStepCount} steps)`;
        }

        if (stepLabel.length > 80) {
          stepLabel = stepLabel.substring(0, 77) + '...';
        }

        // source/target position 설정
        let sourcePosition, targetPosition;
        
        if (isUpper) {
          targetPosition = Position.Bottom;
          sourcePosition = Position.Top;
        } else {
          targetPosition = Position.Top;
          sourcePosition = Position.Bottom;
        }
        
        // 🎯 실시간 level 계산 - 부모 관계를 통한 실제 level 계산
        const actualLevel = calculateActualLevel(step, flatItems);
        const stepColors = getStepColor(actualLevel, isStepExpanded);
        
        // 🎯 레벨별 노드 크기 계산 (level 2부터 4픽셀씩 감소)
        const { nodeWidth, nodeHeight, adjustedX, adjustedY } = calculateNodeSizeAndPosition(actualLevel, stepX, stepY);
        
        // 노드 생성
        nodes.push(
          createNode(
            stepNodeId,
            stepLabel,
            { x: adjustedX, y: adjustedY },
            'default',
            nodeWidth,
            nodeHeight,
            {
              ...stepColors,
              fontSize: '10px',
              fontWeight: isStepExpanded ? 'bold' : '500',
              borderWidth: '1px',
              whiteSpace: 'normal',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              lineHeight: '1.2',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              textOverflow: 'ellipsis',
              cursor: 'pointer',
            },
            sourcePosition,
            targetPosition,
            !isLocked,
            { 
              fullLabel: fullStepLabel,
              type: 'step',
              majorProcessIndex: majorProcessIndex,
              stepIndexPath: currentStepIndexPath,
              childStepCount: childStepCount,
              flatItemId: step.id,
              level: actualLevel // 🎯 실시간 계산된 level 사용
            }
          )
        );
        
        // 사용자가 직접 클릭해서 확장한 경우에만 하위 Step들 렌더링
        // 단순히 expandedSteps에 있다고 자동 확장하지 않음
        if (isStepExpanded && childSteps.length > 0) {
          console.log(`🔽 하위 Step 렌더링 시작:`, {
            parentStep: step.name,
            childCount: childSteps.length
          });
          renderStepAtPosition(childSteps, currentStepIndexPath);
        } else if (childSteps.length > 0) {
          console.log(`⏸️ 하위 Step 렌더링 건너뜀 (확장되지 않음):`, {
            parentStep: step.name,
            isStepExpanded,
            childCount: childSteps.length
          });
        }
      });
    };
    
    // 모든 Step 렌더링 시작
    renderStepAtPosition(directSteps);
    
    return currentYOffset; // 사용된 총 Y 오프셋 반환
  };

  // Major Process 노드들을 위아래로 번갈아가며 배치 (지그재그)
  majorProcesses.forEach((majorProcess, index) => {
    // 인덱스가 홀수(1, 3, 5...)인 경우 아래쪽, 짝수(0, 2, 4...)인 경우 위쪽에 배치
    const isUpper = index % 2 === 0; // 짝수는 위쪽, 홀수는 아래쪽
    const isExpanded = expandedProcesses.has(index);
    
    // 🎯 해당 Major Process의 직계 자식들만 찾기 (level에 관계없이 parentId로 판단)
    const directSteps = flatItems.filter(item => 
      item.isFolder && 
      item.parentId === majorProcess.id  // level 조건 제거 - parentId만으로 직계 자식 판단
    ).sort((a, b) => a.order - b.order);
    
    // Major Process 노드들 생성
    const { majorNode, badgeNode, spinePointNode } = createMajorProcessNode(
      index,
      majorProcess,
      isExpanded,
      isUpper,
      spineStartX
    );

    nodes.push(majorNode, badgeNode, spinePointNode);
    
    // Spine point에서 Major Process로 연결
    const majorProcessEdge = createMajorProcessEdge(index, spinePointNode.id, majorNode.id);
    edges.push(majorProcessEdge);

    // 확장된 경우에만 Step 노드들을 일렬로 표시
    if (isExpanded && directSteps.length > 0) {
      // 직계 Step들과 모든 하위 Step들을 동적 Y 위치로 렌더링
      renderStepsWithDynamicPositions(
        directSteps,
        index,
        majorNode.position.x,
        majorNode.position.y,
        isUpper
      );

      // 현재 렌더링된 Step들만 연결 (자동 확장 방지)
      const createSequentialConnections = (steps: FlatItem[], majorIndex: number, stepIndexPath: number[] = []) => {
        let allStepIds: string[] = [];
        
        steps.forEach((step, stepIndex) => {
          const currentStepIndexPath = [...stepIndexPath, stepIndex];
          // 🎯 FlatItem ID를 기반으로 step 노드 ID 생성 (일관성 유지)
          const stepNodeId = `step-${step.id}`;
          
          // 해당 노드가 실제로 렌더링되는 경우에만 추가
          allStepIds.push(stepNodeId);
          
          // 사용자가 직접 확장한 경우에만 하위 Step들 추가
                  const isStepExpanded = expandedSteps.has(stepNodeId);
        if (isStepExpanded) {
            // 🎯 하위 Step들 찾기 - level 조건 제거하고 parentId로만 직계 자식 판단
            const childSteps = flatItems.filter(item => 
              item.isFolder && 
              item.parentId === step.id  // parentId만으로 직계 자식 판단 (level 조건 제거)
            ).sort((a, b) => a.order - b.order);
            
            if (childSteps.length > 0) {
              const childStepIds = createSequentialConnections(childSteps, majorIndex, currentStepIndexPath);
              allStepIds = allStepIds.concat(childStepIds);
            }
          }
        });
        
        return allStepIds;
      };

      // 모든 확장된 Step ID들을 순서대로 수집
      const allExpandedStepIds = createSequentialConnections(directSteps, index);

      // Major Process에서 첫 번째 Step으로 연결
      if (allExpandedStepIds.length > 0) {
        edges.push(
          createEdge(
            `edge-${majorNode.id}-${allExpandedStepIds[0]}`,
            majorNode.id,
            allExpandedStepIds[0],
            false,
            { 
              stroke: '#94a3b8', 
              strokeWidth: 3,
            },
            'straight'
          )
        );
      }

      // 모든 Step들을 순차적으로 연결
      for (let i = 0; i < allExpandedStepIds.length - 1; i++) {
        edges.push(
          createEdge(
            `edge-seq-${allExpandedStepIds[i]}-${allExpandedStepIds[i + 1]}`,
            allExpandedStepIds[i],
            allExpandedStepIds[i + 1],
            false,
            { 
              stroke: '#94a3b8', 
              strokeWidth: 3,
            },
            'straight'
          )
        );
      }
    }
  });

  return { initialNodes: nodes, initialEdges: edges };
};

const createMajorProcessNode = (
  index: number,
  majorProcess: FlatItem,
  isExpanded: boolean,
  isUpper: boolean,
  spineStartX: number
): { majorNode: Node; badgeNode: Node; spinePointNode: Node } => {
  const majorNodeWidth = 180;
  const majorNodeHeight = 60;
  
  const majorNodeX = spineStartX + (index * LAYOUT_CONFIG.MAJOR_PROCESS_SPACING) + LAYOUT_CONFIG.MAJOR_PROCESS_SPACING - (majorNodeWidth / 2);
  const majorNodeY = isUpper ? LAYOUT_CONFIG.SPINE_Y - LAYOUT_CONFIG.UPPER_BRANCH_LENGTH : LAYOUT_CONFIG.SPINE_Y + LAYOUT_CONFIG.LOWER_BRANCH_LENGTH;
  
  const majorNodeId = `major-${index}`;
  const backgroundColor = '#d3deee';
  const borderColor = '#9ca3af';
  
  // Major Process 노드 (배지에 번호가 있으므로 label에는 번호 제외)
  const majorNode = createNode(
    majorNodeId,
    majorProcess.name,
    { x: majorNodeX, y: majorNodeY },
    'default',
    majorNodeWidth,
    majorNodeHeight,
    {
      backgroundColor: isExpanded ? borderColor : backgroundColor,
      borderColor,
      color: isExpanded ? '#ffffff' : '#1f2937',
      fontWeight: 'bold',
      fontSize: '10px',
      borderWidth: '2px',
      cursor: 'pointer',
    },
    isUpper ? Position.Bottom : Position.Top,
    isUpper ? Position.Bottom : Position.Top,
    false,
    {
      fullLabel: majorProcess.name,
      flatItemId: majorProcess.id,
      processNumber: index + 1
    }
  );

  // 번호 배지 노드 (order 기반으로 좌측 컨테이너와 일치)
  const badgeNode = createNode(
    `badge-${index}`,
    (majorProcess.order + 1).toString(),
    { x: majorNodeX - 12, y: majorNodeY - 12 },
    'default',
    24,
    24,
    {
      backgroundColor: '#3b82f6',
      borderColor: '#ffffff',
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: '11px',
      borderWidth: '2px',
      borderRadius: '4px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
      zIndex: 1000,
      pointerEvents: 'none',
    },
    undefined,
    undefined,
    false,
    { isBadge: true, parentMajorId: majorNodeId }
  );

  // Spine point 노드
  const spinePointX = spineStartX + (index * LAYOUT_CONFIG.MAJOR_PROCESS_SPACING) + LAYOUT_CONFIG.MAJOR_PROCESS_SPACING - 8;
  const spinePointNode = createNode(
    `spine-point-${index}`,
    '',
    { x: spinePointX, y: LAYOUT_CONFIG.SPINE_Y },
    'default',
    4,
    4,
    {
      backgroundColor: '#374151',
      border: 'none',
      borderRadius: '50%',
    },
    isUpper ? Position.Top : Position.Bottom,
    undefined,
    false
  );

  return { majorNode, badgeNode, spinePointNode };
};

const createMajorProcessEdge = (index: number, spinePointId: string, majorNodeId: string): Edge => {
  const borderColor = '#9ca3af';
  return createEdge(
    `spine-${index}-to-major`,
    spinePointId,
    majorNodeId,
    false,
    { 
      stroke: borderColor, 
      strokeWidth: 4,
    },
    'straight'
  );
};

// 🎯 React Flow 설정을 컴포넌트 외부로 이동 (성능 최적화)
const defaultEdgeOptions = {
  type: 'smoothstep',
  style: { strokeWidth: 3, stroke: '#6366f1' }
};

const proOptions = { hideAttribution: true };

const RiskFlowChartViewInner: React.FC<RiskFlowChartViewProps> = ({ 
  flatItems, 
  selectedRisk, 
  finalGoal, 
  selectedItem, 
  onItemSelect,
  rtUpdateEnabled = true, // 🎯 기본값: 활성화
  onRtUpdateToggle,
  riskGroupId
}) => {
  const reactFlowInstance = useReactFlow();
  const [expandedProcesses, setExpandedProcesses] = useState<Set<number>>(new Set());
  const [expandedSteps, setExpandedSteps] = useState<Set<string>>(new Set());
  const isLocked = true; // 기본값: 드래그 비활성화 (고정값)
  
  // 🎯 RT Update가 꺼져있을 때 사용할 고정된 flatItems 상태
  const [frozenFlatItems, setFrozenFlatItems] = useState<FlatItem[]>(flatItems);
  
  // 🎯 실제로 사용할 flatItems 결정 (RT Update 상태에 따라)
  const activeFlatItems = rtUpdateEnabled ? flatItems : frozenFlatItems;

  // 🎯 RT Update 상태 변경 시 frozenFlatItems 업데이트
  React.useEffect(() => {
    if (rtUpdateEnabled) {
      // RT Update가 켜질 때 현재 flatItems를 frozen 상태로 저장
      setFrozenFlatItems(flatItems);
    }
  }, [rtUpdateEnabled, flatItems]);

  // 🎯 flatItems 변경 시 노드와 엣지 업데이트
  React.useEffect(() => {
    if (rtUpdateEnabled) {
      const { initialNodes: newNodes, initialEdges: newEdges } = prepareFishboneFlowData(
        flatItems, 
        expandedProcesses, 
        expandedSteps, 
        isLocked, 
        finalGoal
      );
      
      setNodes(newNodes);
      setEdges(newEdges);

    }
  }, [flatItems, expandedProcesses, expandedSteps, isLocked, finalGoal, rtUpdateEnabled]);

  // 🎯 삭제 이벤트 리스너 추가
  React.useEffect(() => {
    const handleFlatItemDeleted = (event: CustomEvent) => {
      const { deletedItemId, riskGroupId: eventRiskGroupId } = event.detail;
      
      // 현재 riskGroupId와 일치하는 경우에만 처리
      if (eventRiskGroupId && eventRiskGroupId === riskGroupId) {
        // 노드와 엣지에서 삭제된 아이템 제거
        setNodes(prevNodes => {
          const filteredNodes = prevNodes.filter(node => {
            // 노드 ID가 삭제된 아이템 ID와 정확히 일치하거나 포함되지 않는 경우만 유지
            return !node.id.includes(deletedItemId) && 
                   !node.data?.itemId?.includes(deletedItemId);
          });
          console.log('🗑️ Flow Visualization 노드 필터링:', {
            originalCount: prevNodes.length,
            filteredCount: filteredNodes.length,
            deletedItemId
          });
          return filteredNodes;
        });
        
        setEdges(prevEdges => {
          const filteredEdges = prevEdges.filter(edge => 
            !edge.id.includes(deletedItemId) && 
            !edge.source.includes(deletedItemId) && 
            !edge.target.includes(deletedItemId)
          );
          console.log('🗑️ Flow Visualization 엣지 필터링:', {
            originalCount: prevEdges.length,
            filteredCount: filteredEdges.length,
            deletedItemId
          });
          return filteredEdges;
        });
        
        
        // 🎯 추가: flatItems 기반으로 전체 데이터 재구성 (더 확실한 업데이트)
        setTimeout(() => {
          const { initialNodes: newNodes, initialEdges: newEdges } = prepareFishboneFlowData(
            flatItems, 
            expandedProcesses, 
            expandedSteps, 
            isLocked, 
            finalGoal
          );
          
          setNodes(newNodes);
          setEdges(newEdges);
          
          // 🎯 삭제 후 재구성 요약
          console.log('📊 삭제 후 재구성 요약:', {
            노드: newNodes.length,
            엣지: newEdges.length,
            데이터: flatItems.length,
            삭제된노드: deletedItemId
          });
        }, 100);
      }
    };

    window.addEventListener('flatItemDeleted', handleFlatItemDeleted as EventListener);
    
    return () => {
      window.removeEventListener('flatItemDeleted', handleFlatItemDeleted as EventListener);
    };
  }, [riskGroupId]);

  const { initialNodes, initialEdges } = useMemo(() => {
    return prepareFishboneFlowData(activeFlatItems, expandedProcesses, expandedSteps, isLocked, finalGoal);
  }, [activeFlatItems, expandedProcesses, expandedSteps, isLocked, finalGoal]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 노드 클릭 핸들러 - Major Process 및 Step 확장/축소
  const onNodeClick = useCallback((_event: unknown, node: Node) => {
    if (node.id.startsWith('major-')) {
      const processIndex = parseInt(node.id.split('-')[1]);
      
      // Major Process 확장/축소 토글
      setExpandedProcesses(prev => {
        const newSet = new Set(prev);
        const wasExpanded = newSet.has(processIndex);
        
        if (wasExpanded) {
          newSet.delete(processIndex);
          onItemSelect?.({
            type: 'majorProcess',
            majorProcessIndex: processIndex,
            isClosing: true
          });
        } else {
          newSet.add(processIndex);
          onItemSelect?.({
            type: 'majorProcess',
            majorProcessIndex: processIndex
          });
        }
        
        return newSet;
      });
    } else if (node.id.startsWith('step-')) {
      const stepNodeId = node.id;
      const stepData = node.data;
      
      // 🎯 FlatItem ID 추출 (step-{flatItemId} → {flatItemId})
      const flatItemId = stepNodeId.replace('step-', '');
      
      // 🎯 FlatItem을 기반으로 Major Process와 Step 인덱스 찾기
      const stepFlatItem = activeFlatItems.find(item => item.id === flatItemId);
      if (!stepFlatItem) {
        return;
      }
      
      // Major Process 찾기
      const majorProcess = activeFlatItems.find(item => 
        item.level === 0 && item.id === stepFlatItem.parentId
      );
      const majorProcessIndex = majorProcess ? 
        activeFlatItems.filter(item => item.level === 0).sort((a, b) => a.order - b.order).findIndex(item => item.id === majorProcess.id) : 
        undefined;
      
      // Step 인덱스 찾기 (같은 부모 내에서의 순서)
      const siblingSteps = activeFlatItems.filter(item => 
        item.level === stepFlatItem.level && item.parentId === stepFlatItem.parentId
      ).sort((a, b) => a.order - b.order);
      const stepIndex = siblingSteps.findIndex(item => item.id === stepFlatItem.id);
      
      // 모든 Step에 대해 토글 처리 (하위 Step 유무와 관계없이)
      setExpandedSteps(prev => {
        const newSet = new Set(prev);
        const wasExpanded = newSet.has(stepNodeId);

        console.log(`🖱️ Step 노드 클릭:`, {
          stepNodeId,
          stepName: stepFlatItem.name,
          wasExpanded,
          childStepCount: stepData.childStepCount,
          currentExpandedSteps: Array.from(prev)
        });

        if (wasExpanded) {
          // 간단한 토글: 클릭된 노드만 접기
          newSet.delete(stepNodeId);
          console.log(`➖ Step 접기:`, stepNodeId);

          onItemSelect?.({
            type: 'step',
            majorProcessIndex,
            stepIndex,
            isClosing: true
          });
        } else {
          // 하위 Step이 있는 경우에만 확장
          if (stepData.childStepCount > 0) {
            newSet.add(stepNodeId);
            console.log(`➕ Step 확장:`, stepNodeId);
          } else {
            console.log(`⚠️ 하위 Step 없음, 확장 안함:`, stepNodeId);
          }

          onItemSelect?.({
            type: 'step',
            majorProcessIndex,
            stepIndex
          });
        }

        console.log(`🔄 업데이트된 expandedSteps:`, Array.from(newSet));
        return newSet;
      });
    }
  }, [onItemSelect, activeFlatItems]);

  // 툴팁 표시할 노드 ID 상태
  const [tooltipNode, setTooltipNode] = useState<string | null>(null);
  
  // 노드 마우스 오버 핸들러 - 툴팁만
  const onNodeMouseEnter = useCallback((_event: React.MouseEvent, node: Node) => {
    if (node.id.startsWith('step-') && node.data.fullLabel) {
      setTooltipNode(node.id);
    }
  }, []);

  // 노드 마우스 아웃 핸들러 - 툴팁만
  const onNodeMouseLeave = useCallback(() => {
    setTooltipNode(null);
  }, []);

  // 🎯 flatItems 변경 시 expandedSteps 상태 정리 (RT Update 활성화 시에만)
  React.useEffect(() => {
    // RT Update가 비활성화되어 있으면 상태 정리하지 않음
    if (!rtUpdateEnabled) {
      return;
    }

    // 🎯 flatItems가 비어있으면 상태 정리 건너뛰기
    if (activeFlatItems.length === 0) {
      return;
    }

    // 현재 존재하는 step ID들만 추출
    const currentStepIds = new Set(
      activeFlatItems
        .filter(item => item.isFolder && item.level > 0) // Major Process(level 0) 제외한 모든 폴더
        .map(item => `step-${item.id}`)
    );
    
    // expandedSteps에서 존재하지 않는 step ID 제거, 존재하는 것은 보존
    setExpandedSteps(prev => {
      const cleanedSet = new Set<string>();
      
      // 기존 확장 상태 중 현재도 존재하는 것들만 보존
      prev.forEach(stepId => {
        if (currentStepIds.has(stepId)) {
          cleanedSet.add(stepId);
        }
      });
      
      return cleanedSet;
    });
  }, [activeFlatItems, rtUpdateEnabled]);

  // 🎯 초기 뷰 설정 (RT Update 활성화 시에만)
  React.useEffect(() => {
    // RT Update가 비활성화되어 있으면 노드 업데이트하지 않음
    if (!rtUpdateEnabled) {
      return;
    }

    setNodes((prevNodes: Node[]) => {
      // 노드 위치 맵 생성 (기존 위치 보존용)
      const nodePositions = new Map();
      prevNodes.forEach(node => {
        nodePositions.set(node.id, node.position);
      });
      
      const updatedNodes = initialNodes.map(newNode => {
        const savedPosition = nodePositions.get(newNode.id);
        
        // Goal 노드와 spine-end 노드는 항상 새 위치로 업데이트 (spine 확장에 따라 위치 변경)
        if (newNode.id === 'successful-treatment' || newNode.id === 'spine-end') {
          return {
            ...newNode,
            data: { ...newNode.data },
            style: { ...newNode.style }
          };
        }
        
        // Step 노드들은 확장/축소 시 동적 위치 변경이 필요하므로 새 위치 사용
        // 🎯 그리고 level 변경 시 색깔도 강제 업데이트
        if (newNode.id.startsWith('step-')) {
          return {
            ...newNode,
            data: { ...newNode.data },
            style: { ...newNode.style } // style 강제 업데이트로 색깔 반영
          };
        }
        
        // 다른 노드들 (Major Process, spine 관련)은 기존 위치 보존
        return {
          ...newNode,
          position: savedPosition || newNode.position,
          // 강제로 모든 노드 속성 업데이트
          data: { ...newNode.data },
          style: { ...newNode.style }
        };
      });
      
      return updatedNodes;
    });
    
    setEdges(initialEdges);

  }, [initialNodes, initialEdges, setNodes, setEdges, reactFlowInstance, rtUpdateEnabled]);

  // 외부 동기화 최소화 - 사용자 직접 클릭만 허용
  React.useEffect(() => {
    if (!selectedItem) return;
    
    // Major Process 동기화만 유지 (단순함)
    if (selectedItem.type === 'majorProcess' && selectedItem.majorProcessIndex !== undefined) {
      setExpandedProcesses(prev => {
        const newSet = new Set(prev);
        if (selectedItem.isClosing) {
          newSet.delete(selectedItem.majorProcessIndex!);
        } else {
          newSet.add(selectedItem.majorProcessIndex!);
        }
        return newSet;
      });
    }
    
    // Step 동기화는 제거 - 사용자 직접 클릭만 허용
  }, [selectedItem]);

  if (activeFlatItems.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Process Flow Visualization</h3>
          <p className="text-gray-500">
            {selectedRisk ? `Upload data to visualize process flow for ${selectedRisk}` : 'Upload FMEA data to visualize the process flow'}
          </p>
        </div>
      </div>
    );
  }

  // FlatItem에서 통계 계산
  // const majorProcessCount = activeFlatItems.filter(item => item.level === 0 && item.isFolder).length;
  // const totalStepCount = activeFlatItems.filter(item => item.level >= 1 && item.isFolder).length;

  return (
    <div className="w-full h-full bg-slate-800 rounded-lg shadow-sm border border-slate-700 overflow-hidden flex flex-col">
      {/* Unified Header */}
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-800 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Left side - Title and stats */}
          <div className="flex items-center space-x-6">
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center">
                <FiBarChart className="w-4 h-4 mr-2 text-emerald-400" />
                Flow Visualization
              </h3>
              <p className="text-xs text-slate-400 mt-1">전체 프로세스 플로우 시각화</p>
            </div>
            
            {/* Stats and info */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1 text-xs text-slate-300">
                <span className="text-blue-400">💡</span>
                <span>Click Major Process to expand/collapse</span>
              </div>
            </div>
          </div>
          
          {/* Right side - RT Update toggle */}
          <div className="flex items-center space-x-4">
            {/* 🎯 RT-Update 슬라이더 */}
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-300 font-medium">RT Update</span>
              <button
                onClick={() => onRtUpdateToggle?.(!rtUpdateEnabled)}
                className={`
                  relative inline-flex h-3 w-8 items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                  ${rtUpdateEnabled ? 'bg-blue-600' : 'bg-slate-600'}
                `}
                role="switch"
                aria-checked={rtUpdateEnabled}
              >
                <span
                  className={`
                    inline-block h-2 w-2 transform rounded-full bg-white transition duration-200 ease-in-out
                    ${rtUpdateEnabled ? 'translate-x-5' : 'translate-x-1'}
                  `}
                />
              </button>
              <span className={`text-xs ${rtUpdateEnabled ? 'text-emerald-400' : 'text-red-400'}`}>
                {rtUpdateEnabled ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* ReactFlow 영역 */}
      <div className="flex-1 overflow-hidden">
        
        {/* ReactFlow Canvas */}
        <div className="w-full h-full">
          <style>
            {`
              .react-flow__handle {
                opacity: 0 !important;
                pointer-events: none !important;
              }
              .react-flow__handle.connectionindicator {
                opacity: 0 !important;
              }
            `}
          </style>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onNodeMouseEnter={onNodeMouseEnter}
            onNodeMouseLeave={onNodeMouseLeave}
            proOptions={proOptions}
            defaultEdgeOptions={defaultEdgeOptions}
            nodesDraggable={!isLocked}
            nodesConnectable={false}
            elementsSelectable={true}
            connectOnClick={false}
            minZoom={0.1}
            maxZoom={1.5}
          >
            {tooltipNode && nodes.find(node => node.id === tooltipNode)?.data.fullLabel && (
              <NodeToolbar nodeId={tooltipNode} position={Position.Top}>
                <div className="bg-gray-800 text-white text-xs rounded px-2 py-1 max-w-xs">
                  {nodes.find(node => node.id === tooltipNode)?.data.fullLabel}
                </div>
              </NodeToolbar>
            )}
            <Controls position="top-right" showZoom={true} showFitView={false} showInteractive={false}>
            </Controls>
            <Background 
              color="#6b7280" 
              gap={30} 
              size={1.5}
            />
            <MiniMap 
              nodeColor="#4f46e5"
              nodeStrokeWidth={3}
              pannable
              zoomable
              position="bottom-right"
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
              }}
            />
          </ReactFlow>
        </div>
      </div>
    </div>
  );
};

const RiskFlowChartView: React.FC<RiskFlowChartViewProps> = (props) => {
  return (
    <ReactFlowProvider>
      <RiskFlowChartViewInner {...props} />
    </ReactFlowProvider>
  );
};

export default RiskFlowChartView; 