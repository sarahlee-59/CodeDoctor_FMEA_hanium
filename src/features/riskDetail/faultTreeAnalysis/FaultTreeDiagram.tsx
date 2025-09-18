import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FaultTreeRow } from '../../../entities/ftaData/faultTreeStorage';
import { getFaultTreeRowsByRisk } from '../../../entities/ftaData/faultTreeStorage';
import { useProcessTreeExport } from '../processTreeAnalysis/hooks/useProcessTreeExport';

type Node = {
  id: string;
  label: string;
  level: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children: string[]; // child node ids
};

type Edge = {
  from: string;
  to: string;
  kind: 'line' | 'and' | 'or';
};

interface FaultTreeDiagramProps {
  riskId: number;
  maxHeightClass?: string;
  onRegisterExport?: (fn: () => Promise<void>) => void;
  selectedIds?: string[]; // 선택된 항목들의 ID 배열 추가
}

const parseLevel = (lv: string): number[] => lv.split('.').map(n => parseInt(n, 10));
const getParentLevel = (lv: string): string | null => {
  const parts = lv.split('.');
  if (parts.length <= 1) return null;
  return parts.slice(0, -1).join('.');
};

// 텍스트를 노드 너비에 맞게 줄바꿈하는 함수 (단어 경계 우선)
const wrapText = (text: string, maxWidth: number, fontSize: number = 12): string[] => {
  if (!text) return [''];

  const lines = text.split('\n');
  const wrappedLines: string[] = [];

  const charWidth = (char: string) => {
    if (/[가-힣]/.test(char)) return fontSize * 1.2; // 한글
    if (/[A-Z]/.test(char)) return fontSize * 0.8;  // 영문 대문자
    if (/[a-z]/.test(char)) return fontSize * 0.6;  // 영문 소문자
    if (/[0-9]/.test(char)) return fontSize * 0.6;  // 숫자
    return fontSize * 0.5; // 기타 문자 및 기호
  };

  const measureText = (s: string) => {
    if (!s) return 0;
    let w = 0;
    for (let i = 0; i < s.length; i++) w += charWidth(s[i]);
    return w;
  };

  lines.forEach(line => {
    if (line.length === 0) {
      wrappedLines.push('');
      return;
    }

    const hasWhitespace = /\s/.test(line);
    if (hasWhitespace) {
      // 단어 단위 줄바꿈
      const words = line.trim().split(/\s+/);
      let current = '';
      let currentWidth = 0;
      const spaceW = measureText(' ');

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const wordW = measureText(word);
        const needSpace = current.length > 0 ? spaceW : 0;
        if (currentWidth + needSpace + wordW <= maxWidth) {
          current = current.length > 0 ? current + ' ' + word : word;
          currentWidth += needSpace + wordW;
        } else {
          if (current.length > 0) wrappedLines.push(current);
          // 단어 자체가 너무 길면 글자 단위로 강제 분할
          if (wordW > maxWidth) {
            let chunk = '';
            let chunkW = 0;
            for (let j = 0; j < word.length; j++) {
              const cw = charWidth(word[j]);
              if (chunkW + cw > maxWidth && chunk.length > 0) {
                wrappedLines.push(chunk);
                chunk = word[j];
                chunkW = cw;
              } else {
                chunk += word[j];
                chunkW += cw;
              }
            }
            current = chunk;
            currentWidth = chunkW;
          } else {
            current = word;
            currentWidth = wordW;
          }
        }
      }
      if (current.length > 0) wrappedLines.push(current);
    } else {
      // 공백이 없으면 글자 단위 줄바꿈 (기존 동작)
      let current = '';
      let currentWidth = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const cw = charWidth(ch);
        if (currentWidth + cw > maxWidth && current.length > 0) {
          wrappedLines.push(current);
          current = ch;
          currentWidth = cw;
        } else {
          current += ch;
          currentWidth += cw;
        }
      }
      if (current.length > 0) wrappedLines.push(current);
    }
  });

  return wrappedLines;
};

const FaultTreeDiagram: React.FC<FaultTreeDiagramProps> = ({ riskId, maxHeightClass, onRegisterExport, selectedIds }) => {
  const [rows, setRows] = useState<FaultTreeRow[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const { exportToPNG, getScaleLimits } = useProcessTreeExport();
  const { min: MIN_SCALE, max: MAX_SCALE } = getScaleLimits();
  const ZOOM_STEP = 0.25;

  useEffect(() => {
    // selectedIds가 있을 때만 필터링된 데이터를 표시
    if (selectedIds && selectedIds.length > 0) {
      const allRows = getFaultTreeRowsByRisk(riskId);
      const filteredRows = allRows.filter((row: FaultTreeRow) => selectedIds.includes(row.id));
      setRows(filteredRows);
    } else {
      // selectedIds가 없으면 빈 배열로 설정 (다이어그램 표시 안함)
      setRows([]);
    }
  }, [riskId, selectedIds]); // rows 의존성 제거

  const { nodes, edges } = useMemo(() => {
    // Build nodes by unique levels (multiple rows on same level become siblings under their parent level)
    const map = new Map<string, Node>();
    const findOrCreate = (level: string): Node => {
      let n = map.get(level);
      if (!n) {
        n = { id: level, label: '', level, children: [] };
        map.set(level, n);
      }
      return n;
    };

    // Aggregate problems by level (concat with \n)
    rows.forEach(r => {
      const n = findOrCreate(r.level);
      n.label = n.label ? `${n.label}\n${r.problem}` : r.problem;
    });

    // Build join relationship map
    const joinRelations = new Map<string, string[]>();
    rows.forEach(r => {
      if (r.linkType === 'join' && r.joinLevel) {
        // 양방향 join 관계 설정
        if (!joinRelations.has(r.level)) {
          joinRelations.set(r.level, []);
        }
        if (!joinRelations.has(r.joinLevel)) {
          joinRelations.set(r.joinLevel, []);
        }
        joinRelations.get(r.level)!.push(r.joinLevel);
        joinRelations.get(r.joinLevel)!.push(r.level);
      }
    });

    // Build parent override map for join
    const levelToRows = rows.reduce<Record<string, FaultTreeRow[]>>((acc, r) => {
      (acc[r.level] = acc[r.level] || []).push(r);
      return acc;
    }, {});
    
    const parentOverride = new Map<string, string | null>();
    rows.forEach(r => {
      if (r.linkType === 'join' && r.joinLevel) {
        const targetParent = getParentLevel(r.joinLevel);
        if (targetParent && map.has(targetParent)) {
          parentOverride.set(r.level, targetParent);
        }
      }
    });

    // Create parent-child relations by level nesting with join override
    Array.from(map.values()).forEach(n => {
      const override = parentOverride.get(n.level);
      const parent = override !== undefined ? override : getParentLevel(n.level);
      if (parent && map.has(parent)) {
        map.get(parent)!.children.push(n.id);
      }
    });

    // join 관계를 가진 노드들이 공통의 하위 노드를 가질 수 있도록 처리
    joinRelations.forEach((joinedLevels, level) => {
      const node = map.get(level);
      if (!node) return;

      // join된 모든 레벨들을 하나의 그룹으로 처리
      const allJoinedLevels = [level, ...joinedLevels];
      
      // 각 join된 레벨의 하위 노드들을 찾아서 공통으로 추가
      allJoinedLevels.forEach(joinedLevel => {
        const joinedNode = map.get(joinedLevel);
        if (joinedNode) {
          // join된 노드의 하위 노드들을 현재 노드에도 추가
          joinedNode.children.forEach(childId => {
            if (!node.children.includes(childId)) {
              node.children.push(childId);
            }
          });
        }
      });
    });

    // join 관계가 많은 경우 중복 연결을 정리하여 시각적 복잡성 줄이기
    const processedJoins = new Set<string>();
    joinRelations.forEach((joinedLevels, level) => {
      if (processedJoins.has(level)) return;
      
      const allJoinedLevels = [level, ...joinedLevels];
      const commonChildren = new Set<string>();
      
      // 공통 하위 노드 찾기
      allJoinedLevels.forEach(joinedLevel => {
        const joinedNode = map.get(joinedLevel);
        if (joinedNode) {
          joinedNode.children.forEach(childId => commonChildren.add(childId));
        }
      });
      
      // 공통 하위 노드가 있는 경우, join된 모든 노드들이 공통 하위 노드와 연결되도록 설정
      if (commonChildren.size > 0) {
        allJoinedLevels.forEach(joinedLevel => {
          const joinedNode = map.get(joinedLevel);
          if (joinedNode) {
            // 각 join된 노드가 모든 공통 하위 노드와 연결되도록 설정
            commonChildren.forEach(childId => {
              if (!joinedNode.children.includes(childId)) {
                joinedNode.children.push(childId);
              }
            });
          }
        });
      }
      
      // 처리 완료 표시
      allJoinedLevels.forEach(l => processedJoins.add(l));
    });

    // Apply AND/OR grouping by inspecting rows with same parent; if any child level has any row marked and/or to a sibling, mark edge kind
    const edges: Edge[] = [];
    const entries = Array.from(map.entries()).sort((a, b) => parseLevel(a[0]).length - parseLevel(b[0]).length);

    entries.forEach(([level, node]) => {
      node.children.forEach(childLevel => {
        const childRows = levelToRows[childLevel] || [];
        const parentRows = levelToRows[level] || [];
        
        // 부모 노드의 linkType을 우선적으로 고려
        let kind: Edge['kind'] = 'line';
        
        // 단일 자식 노드인 경우 OR 게이트 표시하지 않음
        if (node.children.length === 1) {
          kind = 'line';
        } else {
          // 부모 노드에 and/or가 설정되어 있는지 확인
          const parentAndCount = parentRows.filter(r => r.linkType === 'and').length;
          const parentOrCount = parentRows.filter(r => r.linkType === 'or').length;
          
          if (parentAndCount > 0) {
            kind = 'and';
          } else if (parentOrCount > 0) {
            kind = 'or';
          } else {
            // 부모 노드에 and/or가 없으면 자식 노드의 linkType을 확인
            const andCount = childRows.filter(r => r.linkType === 'and').length;
            const orCount = childRows.filter(r => r.linkType === 'or').length;
            if (andCount > 0 && andCount >= orCount) kind = 'and';
            else if (orCount > 0) kind = 'or';
          }
        }
        
        edges.push({ from: level, to: childLevel, kind });
      });
    });

    // Simple layout: columns by depth, rows spaced by tree order
    const nodes = Array.from(map.values());
    const width = 220;
    const levelGap = 280;
    const heightBase = 60;
    const rowGap = 100;
    // Determine y by DFS ordering
    const roots = nodes.filter(n => getParentLevel(n.level) === null).sort((a, b) => parseLevel(a.level)[0] - parseLevel(b.level)[0]);
    let cursorY = 50;
    const place = (n: Node, depth: number) => {
      n.width = width;
      
      // 텍스트를 노드 너비에 맞게 줄바꿈하여 정확한 높이 계산
      const wrappedLines = wrapText(n.label || '', width - 20, 12);
      n.height = Math.max(heightBase, wrappedLines.length * 16 + 20);
      
      n.x = 40 + depth * levelGap;
      n.y = cursorY;
      const startY = cursorY;
      const children = n.children.sort((a, b) => a.localeCompare(b));
      if (children.length === 0) {
        cursorY += (n.height || heightBase) + rowGap;
        return;
      }
      const childYs: number[] = [];
      children.forEach(chId => {
        const ch = map.get(chId)!;
        place(ch, depth + 1);
        childYs.push((ch.y || 0) + (ch.height || heightBase) / 2);
      });
      // center this node by children median
      const centerY = (Math.min(...childYs) + Math.max(...childYs)) / 2 - (n.height || heightBase) / 2;
      n.y = Math.max(startY, centerY);
    };
    roots.forEach(r => place(r, 0));

    return { nodes, edges };
  }, [rows]);

  const all = nodes;
  // 줌 레벨에 관계없이 잘리지 않도록 여유 공간을 크게 확보
  const svgWidth = Math.max(2400, ...all.map(n => (n.x || 0) + (n.width || 220) + 200));
  const svgHeight = Math.max(1600, ...all.map(n => (n.y || 0) + (n.height || 60) + 200));

  // Register export function
  useEffect(() => {
    if (!onRegisterExport) return;
    onRegisterExport(async () => {
      const node = svgRef.current;
      if (!node) return;
      await exportToPNG(node, `fault_tree_${riskId}`, svgWidth, svgHeight);
    });
  }, [onRegisterExport, exportToPNG, riskId, svgWidth, svgHeight]);

  // 마우스 이벤트 핸들러
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) { // 좌클릭만
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  // 직접적인 드래그 처리
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const sensitivity = 3.0;
    setPan({
      x: pan.x + (e.clientX - dragStart.x) * sensitivity,
      y: pan.y + (e.clientY - dragStart.y) * sensitivity
    });
    setDragStart({ x: e.clientX, y: e.clientY });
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

  // 마우스 스크롤 줌 기능 비활성화
  // const handleWheel = (e: React.WheelEvent) => {
  //   e.preventDefault();
  //   const delta = e.deltaY > 0 ? 0.9 : 1.1;
  //   if (rafIdRef.current !== null) return;
  //   rafIdRef.current = requestAnimationFrame(() => {
  //     rafIdRef.current = null;
  //     setScale(prev => Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev * delta)));
  //   });
  // };

  // 전체 컨텐츠 바운딩 계산
  const contentBounds = useMemo(() => {
    if (nodes.length === 0) return { minX: 0, minY: 0, maxX: svgWidth, maxY: svgHeight, centerX: svgWidth / 2, centerY: svgHeight / 2 };
    const minX = Math.min(...nodes.map(n => (n.x || 0)));
    const minY = Math.min(...nodes.map(n => (n.y || 0)));
    const maxX = Math.max(...nodes.map(n => (n.x || 0) + (n.width || 220)));
    const maxY = Math.max(...nodes.map(n => (n.y || 0) + (n.height || 60)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    return { minX, minY, maxX, maxY, centerX, centerY };
  }, [nodes, svgWidth, svgHeight]);

  const centerDiagram = useCallback((desiredScale?: number) => {
    const nextScale = desiredScale !== undefined ? Math.max(MIN_SCALE, Math.min(MAX_SCALE, desiredScale)) : scale;
    const viewCenterX = svgWidth / 2;
    const viewCenterY = svgHeight / 2;
    setScale(nextScale);
    setPan({ x: viewCenterX - nextScale * contentBounds.centerX, y: viewCenterY - nextScale * contentBounds.centerY });
  }, [contentBounds.centerX, contentBounds.centerY, svgWidth, svgHeight, scale, MIN_SCALE, MAX_SCALE]);

  // 초기 및 데이터 변경 시 중앙 정렬
  useEffect(() => {
    centerDiagram(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.length, svgWidth, svgHeight]);

  return (
    <div className={`w-full h-full bg-white ${maxHeightClass || ''}`}>
      {rows.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-500">
            <p className="text-lg font-medium mb-2">No items selected</p>
            <p className="text-sm">Please select items from the table to view the diagram</p>
          </div>
        </div>
      ) : (
        <div className="w-full h-full relative" style={{ userSelect: 'none' }}>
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
          <svg ref={svgRef} width="100%" height="100%" viewBox={`0 0 ${svgWidth} ${svgHeight}`} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} style={{ cursor: isDragging ? 'grabbing' : 'grab', userSelect: 'none' }}>
          <defs>
            <marker id="arrow2" markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
              <polygon points="0 0, 6 2, 0 4" fill="#333" />
            </marker>
          </defs>
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${scale})`}>
            {edges.map((e, i) => {
              const from = nodes.find(n => n.id === e.from)!;
              const to = nodes.find(n => n.id === e.to)!;
              const sx = (from.x || 0) + (from.width || 220);
              const sy = (from.y || 0) + (from.height || 60) / 2;
              const ex = to.x || 0;
              const ey = (to.y || 0) + (to.height || 60) / 2;
              const midX = sx + (ex - sx) / 2;
              return (
                <g key={i}>
                  <line x1={sx} y1={sy} x2={midX} y2={sy} stroke="#333" strokeWidth={2} />
                  <line x1={midX} y1={sy} x2={midX} y2={ey} stroke="#333" strokeWidth={2} />
                  <line x1={midX} y1={ey} x2={ex} y2={ey} stroke="#333" strokeWidth={2} markerEnd="url(#arrow2)" />
                  {e.kind !== 'line' && (
                    <g>
                      <circle cx={midX} cy={sy} r={12} fill="#fff" stroke="#333" strokeWidth={2} />
                      <text x={midX} y={sy + 4} fontSize={10} fontWeight="bold" textAnchor="middle" fill="#333" style={{ userSelect: 'none', pointerEvents: 'none' }}>{e.kind === 'and' ? 'AND' : 'OR'}</text>
                    </g>
                  )}
                </g>
              );
            })}
            {nodes.map(n => {
              const x = n.x || 0;
              const y = n.y || 0;
              const w = n.width || 220;
              const h = n.height || 60;
              
              // 텍스트를 노드 너비에 맞게 줄바꿈
              const wrappedLines = wrapText(n.label || '', w - 20, 12); // 좌우 여백 20px 고려
              const lineH = 16;
              const totalH = wrappedLines.length * lineH;
              const startY = y + (h - totalH) / 2 + lineH / 2;
              
              return (
                <g key={n.id}>
                  <rect x={x} y={y} width={w} height={h} rx={8} ry={8} fill="#fff" stroke="#333" strokeWidth={2} />
                  <text x={x + w / 2} y={startY} fontSize={12} fontWeight={500} textAnchor="middle" dominantBaseline="middle" fill="#000" style={{ userSelect: 'none', pointerEvents: 'none' }}>
                    {wrappedLines.length === 0 ? (
                      <tspan x={x + w / 2} y={y + h / 2}> </tspan>
                    ) : (
                      wrappedLines.map((l, idx) => (
                        <tspan key={idx} x={x + w / 2} y={startY + idx * lineH}>{l}</tspan>
                      ))
                    )}
                  </text>
                </g>
              );
            })}
          </g>
          </svg>
        </div>
      )}
    </div>
  );
};

export default FaultTreeDiagram;
