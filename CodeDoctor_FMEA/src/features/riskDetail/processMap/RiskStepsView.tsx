/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useCallback, useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { FiFolder, FiCpu } from 'react-icons/fi';
import { CreateConfirmModal, DeleteConfirmModal, UpdateConfirmModal } from '../../../shared/ui/Modal';

import AISuggestionModal from '../../../shared/ui/AISuggestionModal';
import {
  generateStepGroupId,
  generateStepId
} from '../../../shared/utils/idGenerator';
import type { RiskStepsViewProps, TreeNodeData } from '../_types/types';
import CustomTreeView, { type CustomTreeViewRef } from './CustomTreeView';
import { RiskStepEditManager, type EditManagerCallbacks } from './managers/RiskStepEditManager';
import { useRiskStepExportManager } from './managers/RiskStepExportManager';
import { useRiskStepSearchManager } from './managers/RiskStepSearchManager';
import { useRiskStepTreeDataManager } from './managers/RiskStepTreeDataManager';
import { convertAIPredictionToFlatItem, addFlatItem, bus } from '../../../entities/risk/api';


import { fetchGeminiPrediction } from '../../../utils/fetchPrediction';
import { getFMEADatasetFromRisk, getAllFMEADataset } from '../../../entities/risk/api';

const RiskStepsView = forwardRef<{
  suggestTitleForNode: (nodeId: string) => Promise<{ ok: boolean; message?: string }>;
}, RiskStepsViewProps>(({ 
  steps, 
  riskId, 
  onStepUpdate: _onStepUpdate, 
  selectedItem: _selectedItem, 
  onItemSelect: _onItemSelect, 
  onDataUpdate,
  rtUpdateEnabled: _rtUpdateEnabled = true,
  // 🎯 AI 제목 추천 관련 props
  onSuggestTitleForNode: _onSuggestTitleForNode,
  // 🎯 선택된 노드 ID를 상위로 전달
  onSelectedNodeChange,
  // 🎯 헤더 제목을 위한 prop
  headerTitle = "Process Steps",
  // 🎯 소제목을 위한 prop
  subtitle = "프로세스 단계별 구조 및 관리",
  // 🎯 AI 모달에서 변경사항 적용 후 호출될 콜백
  onAfterApply
}, ref) => {
  // Core state
  const [data, setData] = useState<TreeNodeData[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [, forceUpdate] = useState(0); // 강제 리렌더링용
  

  

  




  // 🎯 AI 제안 모달 상태 추가
  const [aiSuggestionModal, setAiSuggestionModal] = useState<{
    open: boolean;
    mode: 'major' | 'step';
    target: {
      id: string;
      name: string;
      level: number;
      parentId: string | null;
    } | null;
  }>({ open: false, mode: 'major', target: null });

  // 🎯 AI 제안 모달 상태 변화 추적
  useEffect(() => {
    console.log('🎯 aiSuggestionModal 상태 변화:', aiSuggestionModal);
  }, [aiSuggestionModal]);

  // 🔍 노드 ID로 노드 찾기 헬퍼 함수
  const findNodeById = (nodes: TreeNodeData[], targetId: string): TreeNodeData | null => {
    for (const node of nodes) {
      if (node.id === targetId) return node;
      if (node.children) {
        const found = findNodeById(node.children, targetId);
        if (found) return found;
      }
    }
    return null;
  };

  // 🔧 견고한 Top-3 파서 (코드펜스/JSON/리스트 모두 처리)
  const parseTop3 = (raw: string): string[] => {
    if (!raw) return [];
    let text = raw.trim();

    // 1) 코드펜스 제거 ```json ... ``` 또는 ``` ... ```
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      text = fenceMatch[1].trim();
    }

    // 2) 본문에서 첫 JSON 오브젝트 추출 시도
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const obj = JSON.parse(jsonMatch[0]);
        if (Array.isArray(obj?.titles)) {
          return obj.titles
            .slice(0, 3)
            .map((s: any) => String(s).trim()).filter(Boolean);
        }
      } catch {
        /* fallthrough */
      }
    }

    // 3) 리스트 fallback (줄/세미콜론/콤마)
    const items = text
      .split(/\r?\n|;|,/)
      .map((s: string) => s
        .replace(/^\s*[-*•\d.]+\s*/, '') // 불릿/번호 제거
        .replace(/^"+|"+$/g, '') // 앞뒤 큰따옴표 제거
        .replace(/^'+|'+$/g, '') // 앞뒤 작은따옴표 제거
        .replace(/^\s*```(?:json)?\s*$/i, '') // 단독 코드펜스 라인 제거
        .trim()
      )
      .filter(Boolean);

    // 코드펜스 라인(```json, ```) 같은 쓰레기 조각 제거
    const cleaned = items.filter((s: string) => !/^```(?:json)?$/i.test(s));
    return cleaned.slice(0, 3);
  };



  // 번호 접두부 뽑기: "1.1 - " 또는 ""
  const getAutoPrefix = (name: string) => {
    const m = name.match(/^(\d+(?:\.\d+)*)\s*-\s*/);
    return m ? `${m[1]} - ` : '';
  };

  // 접두부 + 새 제목으로 합성
  const withPrefix = (prefix: string, title: string) => {
    const clean = (title || '').trim() || 'Untitled';
    return `${prefix}${clean}`;
  };

  // ✅ 현재 노드 제목을 즉시 바꾸고 저장
  const applySuggestedTitle = (node: TreeNodeData, newTitle: string) => {
    const prefix = getAutoPrefix(node.name);
    const updatedName = withPrefix(prefix, newTitle);

    // 트리 교체
    const updateName = (nodes: TreeNodeData[]): TreeNodeData[] =>
      nodes.map(n => (n.id === node.id)
        ? { ...n, name: updatedName }
        : (n.children ? { ...n, children: updateName(n.children) } : n)
      );

    const newData = updateName(data);
    const numbered = treeDataManager.assignAutoNumbers(newData); // 번호 규칙 유지
    setData(numbered);

    treeDataManager.updateNode(node.id, { name: updatedName });
    treeDataManager.saveTreeData(numbered);
  };

  // ✅ 같은 부모(같은 레벨)에 형제 노드를 만들고, 추천 제목으로 저장
  const addSiblingWithTitle = (baseNode: TreeNodeData, title: string) => {
    const parentId = baseNode.parentId ?? null;
    const isFolder = !!baseNode.isFolder;

    // 1) 같은 부모/같은 타입으로 새 노드
    const newNode = treeDataManager.createNode(parentId, isFolder, '');

    // 2) 트리에 형제로 삽입
    const insertSibling = (nodes: TreeNodeData[]): TreeNodeData[] => {
      if (parentId === null) return [...nodes, newNode];
      return nodes.map(n =>
        n.id === parentId
          ? { ...n, children: [...(n.children || []), newNode] }
          : (n.children ? { ...n, children: insertSibling(n.children) } : n)
      );
    };
    const inserted = insertSibling(data);

    // 3) 자동 번호 부여(여기서 새 노드가 '1.2 - ' 처럼 번호를 얻게 됨)
    const numbered = treeDataManager.assignAutoNumbers(inserted);
    setData(numbered);
    treeDataManager.saveTreeData(numbered);

    // 4) 방금 추가된 형제 노드를 찾아, 그 **새 접두부**로 제목 합성
    const find = (nodes: TreeNodeData[], id: string): TreeNodeData | null => {
      for (const n of nodes) {
        if (n.id === id) return n;
        if (n.children) {
          const f = find(n.children, id);
          if (f) return f;
        }
      }
      return null;
    };
    const fresh = find(numbered, newNode.id);
    if (fresh) {
      const prefix = getAutoPrefix(fresh.name);  // 예: "1.2 - "
      const updatedName = withPrefix(prefix, title);

      // 이름 덮어쓰기
      const applyFinal = (nodes: TreeNodeData[]): TreeNodeData[] =>
        nodes.map(n => (n.id === fresh.id)
          ? { ...n, name: updatedName }
          : (n.children ? { ...n, children: applyFinal(n.children) } : n)
        );

      const finalTree = applyFinal(numbered);
      const finalNumbered = treeDataManager.assignAutoNumbers(finalTree); // 접두 형식 유지
      setData(finalNumbered);

      // DB 반영
      treeDataManager.updateNode(fresh.id, { name: updatedName });
      treeDataManager.saveTreeData(finalNumbered);

      // aiMeta 기록(선택)
      setData(prev => prev.map(n =>
        n.id === fresh.id
          ? {
              ...n,
              aiMeta: {
                previousTitle: '',
                suggestedTitle: title,
                candidates: [],
                suggestedAt: Date.now()
              }
            }
          : n
      ));
    }

    if (parentId) setExpandedIds(prev => new Set([...prev, parentId]));
    setSelectedNodeId(newNode.id);
    setTimeout(() => {
      document.querySelector(`[data-node-id="${newNode.id}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      customTreeViewRef.current?.showSuccessToast('추천 제목으로 형제 노드를 추가했습니다.', 'success');
    }, 50);

    onDataUpdate?.();
  };

  // 🎯 AI 제안 모달 열기 함수들
  const openAISuggestionModal = (node: TreeNodeData) => {
    console.log('🎯 AI 제안 모달 열기 함수 호출됨!');
    console.log('🎯 전달받은 노드:', node);
    console.log('🎯 노드 상세 정보:', {
      id: node.id,
      name: node.name,
      isFolder: node.isFolder,
      level: node.level,
      parentId: node.parentId
    });
    
    // 노드 타입에 따른 모드 설정
    let mode: 'major' | 'step';
    
    if (node.isFolder) {
      // 폴더 노드 (Major Process)
      mode = 'major';
      console.log('🎯 Major Process 노드로 인식됨');
    } else if (node.level === 1) {
      // Step 노드 (level 1)
      mode = 'step';
      console.log('🎯 Step 노드로 인식됨');
    } else {
      // Failure Mode 노드 (level 2+) - AI 제안 불가
      console.log('🎯 Failure Mode 노드에서는 AI 제안을 제공하지 않습니다:', node);
      return;
    }
    
    console.log('🎯 모달 설정:', { mode, nodeId: node.id, nodeName: node.name });
    
    const newModalState = {
      open: true,
      mode,
      target: {
        id: node.id,
        name: node.name,
        level: node.level,
        parentId: node.parentId
      }
    };
    
    console.log('🎯 새로운 모달 상태:', newModalState);
    setAiSuggestionModal(newModalState);
    console.log('🎯 aiSuggestionModal 상태 업데이트 완료');
    
    // 상태 업데이트 후 확인
    setTimeout(() => {
      console.log('🎯 현재 aiSuggestionModal 상태:', aiSuggestionModal);
    }, 100);
  };

  // 🎯 AI 제안 API 콜백 (실제 업로드 파일 기반 추천)
  const suggestAPI = async (payload: {
    mode: 'major' | 'step';
    currentTitle: string;
    riskId: number;
  }) => {
    try {
      console.log('🎯 suggestAPI 호출됨:', payload);
      
      // 실제 Gemini API 호출
      const apiKey = (import.meta as any)?.env?.VITE_GEMINI_API_KEY || '';
      if (!apiKey) {
        throw new Error('Gemini API 키가 설정되지 않았습니다.');
      }
      
      const prompt = buildAIPrompt(payload.mode, payload.currentTitle);
      const response = await fetchGeminiPrediction(prompt, apiKey);
      
      // 응답 파싱
      const suggestions = parseAIResponse(response);
      
      if (payload.mode === 'major') {
        return {
          titleSuggestions: suggestions.slice(0, 3),
          childSuggestions: generateStepSuggestions(payload.currentTitle).slice(0, 3)
        };
      } else {
        return {
          titleSuggestions: suggestions.slice(0, 3),
          failureSuggestions: generateFailureModeSuggestions(payload.currentTitle).slice(0, 3)
        };
      }
    } catch (error) {
      console.error('AI suggestion API error:', error);
      // fallback 반환
      return {
        titleSuggestions: generateFallbackTitles(payload.currentTitle, payload.mode).slice(0, 3),
        childSuggestions: payload.mode === 'major' ? generateStepSuggestions(payload.currentTitle).slice(0, 3) : undefined,
        failureSuggestions: payload.mode === 'step' ? generateFailureModeSuggestions(payload.currentTitle).slice(0, 3) : undefined
      };
    }
  };

  // AI 프롬프트 생성
  const buildAIPrompt = (mode: 'major' | 'step', currentTitle: string): string => {
    if (mode === 'major') {
      return `You are helping to suggest alternative titles for a Major Process in a healthcare FMEA workflow.
Current title: "${currentTitle}"
Please suggest 3 alternative, concise Major Process titles that are medically appropriate and non-redundant.
Return only the titles, one per line, no numbering.`;
    } else {
      return `You are helping to suggest sub-step titles for a healthcare FMEA workflow.
Current Major Process: "${currentTitle}"

Please suggest 3 specific, actionable sub-step titles that would logically follow this major process.
Each title should be a clear, concise action that healthcare staff would perform.

Format your response exactly like this:
하위 Step 제목 제안 (3)
[First sub-step title] (${currentTitle})
하위 Step로 추가
[Second sub-step title] (${currentTitle})
하위 Step로 추가
[Third sub-step title] (${currentTitle})
하위 Step로 추가

Make sure each sub-step title is:
- Specific and actionable
- Medically appropriate
- Logically sequential
- Clear and concise (under 50 characters)`;
    }
  };

  // AI 응답 파싱
  const parseAIResponse = (response: string): string[] => {
    try {
      // 코드블록 제거
      const cleaned = response.replace(/```.*?```/gs, '').trim();
      
      // 새로운 형식 파싱: "하위 Step 제목 제안 (3)" 형식
      if (cleaned.includes('하위 Step 제목 제안')) {
        const lines = cleaned.split('\n');
        const suggestions: string[] = [];
        
        for (const line of lines) {
          // "하위 Step로 추가" 앞의 제목 추출
          if (line.includes('하위 Step로 추가')) {
            const titleMatch = line.match(/^(.+?)\s*\([^)]+\)\s*하위 Step로 추가$/);
            if (titleMatch) {
              suggestions.push(titleMatch[1].trim());
            }
          }
        }
        
        if (suggestions.length > 0) {
          return suggestions.slice(0, 3);
        }
      }
      
      // JSON 파싱 시도
      try {
        const parsed = JSON.parse(cleaned);
        if (parsed.titles && Array.isArray(parsed.titles)) {
          return parsed.titles.slice(0, 3);
        }
      } catch {}
      
      // 기존 줄 단위 파싱 (fallback)
      return cleaned
        .split('\n')
        .map(line => line.replace(/^\d+[\.\)]\s*/, '').trim())
        .filter(line => line.length > 0 && !line.includes('하위 Step'))
        .slice(0, 3);
    } catch {
      return [];
    }
  };

  // Fallback 제목 생성
  const generateFallbackTitles = (currentTitle: string, mode: 'major' | 'step'): string[] => {
    const base = currentTitle.replace(/^\d+(?:\.\d+)*\s*-\s*/, '').trim();
    if (mode === 'major') {
      return [
        `${base} and Validation`,
        `Enhanced ${base}`,
        `${base} Management`
      ];
    } else {
      return [
        `${base} Process`,
        `${base} Verification`,
        `${base} Review`
      ];
    }
  };

  // Step 제안 생성
  const generateStepSuggestions = (majorProcessTitle: string): string[] => {
    const base = majorProcessTitle.replace(/^\d+\s*-\s*/, '').trim();
    return [
      `${base} Initiation`,
      `${base} Execution`,
      `${base} Completion`
    ];
  };

  // Failure Mode 제안 생성
  const generateFailureModeSuggestions = (stepTitle: string): string[] => {
    const base = stepTitle.replace(/^\d+\.\d+\s*-\s*/, '').trim();
    return [
      `Incomplete ${base}`,
      `Incorrect ${base}`,
      `Delayed ${base}`
    ];
  };

  // Manager instances
  const [treeDataManager] = useRiskStepTreeDataManager(riskId || null, (event) => {
    console.log('Tree data changed:', event);
    if (onDataUpdate) {
      onDataUpdate();
    }
  });

  const [searchManager] = useRiskStepSearchManager((searchState) => {
    console.log('Search state changed:', searchState);
  });

  const [exportManager] = useRiskStepExportManager(riskId);

  // 🎯 트리 데이터 새로고침 함수
  const refreshTree = useCallback(() => {
    console.log('🔄 트리 데이터 새로고침 시작');
    const loadResult = treeDataManager.loadTreeData();
    if (loadResult.success && loadResult.data) {
      // 1) 번호 재부여
      const numbered = treeDataManager.assignAutoNumbers(loadResult.data);
      // 2) 새 참조로 강제 갱신
      setData(numbered.map(n => ({ ...n })));
      console.log('✅ 트리 데이터 새로고침 완료');
      // 3) 상위 컴포넌트에 데이터 업데이트 알림
      onDataUpdate?.();
      // 4) 혹시 메모/가상화 때문에 막히는 케이스까지 대비
      forceUpdate(k => k + 1);
    }
  }, [treeDataManager, onDataUpdate]);

  // 🎯 AI 모달에서 변경사항 적용 후 호출될 콜백
  const handleAfterApply = useCallback((opts?: { expandId?: string }) => {
    console.log('🎯 AI 모달에서 변경사항 적용됨, 트리 새로고침 실행', opts);
    
    const res = treeDataManager.loadTreeData();
    if (res.success && res.data) {
      // 1) 번호 재부여
      const numbered = treeDataManager.assignAutoNumbers(res.data);
      // 2) 새 참조로 강제 갱신
      setData(numbered.map(n => ({ ...n })));
      
      // 3) 새로 추가된 노드의 부모를 자동으로 펼치기
      if (opts?.expandId) {
        console.log('🎯 새로 추가된 노드의 부모 ID:', opts.expandId);
        setExpandedIds(prev => {
          const s = new Set(prev);
          s.add(opts.expandId!);
          return s;
        });
      }
      
      // 4) 상위 갱신(Flow 쪽)
      onDataUpdate?.();
      
      // 5) 혹시 메모/가상화 때문에 막히는 케이스까지 대비
      forceUpdate(k => k + 1);
    }
  }, [treeDataManager, onDataUpdate]);

  const editManagerCallbacks: EditManagerCallbacks = {
    onNodeCreate: (nodeId: string, finalTitle: string) => {
      console.log('🎯 onNodeCreate 시작:', nodeId, finalTitle);
      
      // 임시 노드를 실제 노드로 변환
      const updateNodeInTree = (nodes: TreeNodeData[]): TreeNodeData[] => {
        return nodes.map(node => {
          if (node.id === nodeId) {
            // 실제 ID 생성
            const realId = node.isFolder ? 
              generateStepGroupId() : 
              generateStepId(riskId!);
            
            console.log('🔄 ID 변환:', nodeId, '->', realId);
            
            const updatedNode = {
              ...node,
              id: realId,
              name: finalTitle,
              newContent: undefined // newContent 플래그 제거
            };
            
            // FlatItem으로 저장
            console.log('💾 FlatItem 저장 시작:', realId);
            const saved = treeDataManager.updateNode(realId, updatedNode);
            console.log('💾 FlatItem 저장 결과:', saved);
            
            return updatedNode;
          } else if (node.children) {
            return {
              ...node,
              children: updateNodeInTree(node.children)
            };
          }
          return node;
        });
      };
      
      const updatedData = updateNodeInTree(data);
      const numberedData = treeDataManager.assignAutoNumbers(updatedData);
      setData(numberedData);
      
      console.log('💾 전체 트리 데이터 저장 시작');
      const saveResult = treeDataManager.saveTreeData(numberedData);
      console.log('💾 전체 트리 데이터 저장 결과:', saveResult);
      
      // 새로운 노드 추가 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('🔄 상위 컴포넌트 업데이트 호출');
          onDataUpdate();
        }, 100);
      }
    },
    onNodeUpdate: (nodeId: string, newName: string) => {
      console.log('🔧 onNodeUpdate 시작:', nodeId, newName);
      
      // 노드 이름 업데이트
      const updateNodeName = (nodes: TreeNodeData[]): TreeNodeData[] => {
        return nodes.map(node => {
          if (node.id === nodeId) {
            // 자동 부여된 번호 부분 추출
            const autoNumberMatch = node.name.match(/^(\d+(?:\.\d+)*)\s*-\s*/);
            const numberPart = autoNumberMatch ? autoNumberMatch[0] : '';
            const cleanValue = newName.trim() || 'Untitled';
            const updatedName = numberPart ? `${numberPart}${cleanValue}` : cleanValue;
            
            console.log('📝 노드 이름 업데이트:', node.name, '->', updatedName);
            
            const updatedNode = { ...node, name: updatedName };
            
            // FlatItem 업데이트
            console.log('💾 FlatItem 업데이트 시작:', nodeId);
            const updateResult = treeDataManager.updateNode(nodeId, { name: updatedName });
            console.log('💾 FlatItem 업데이트 결과:', updateResult);
            
            return updatedNode;
          } else if (node.children) {
            return { ...node, children: updateNodeName(node.children) };
          }
          return node;
        });
      };

      const updatedData = updateNodeName(data);
      const numberedData = treeDataManager.assignAutoNumbers(updatedData);
      setData(numberedData);
      
      console.log('💾 전체 트리 데이터 저장 시작');
      const saveResult = treeDataManager.saveTreeData(numberedData);
      console.log('💾 전체 트리 데이터 저장 결과:', saveResult);
      
      // 노드 업데이트 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('🔄 상위 컴포넌트 업데이트 호출 (업데이트)');
          onDataUpdate();
        }, 100);
      }
    },
    onNodeDelete: (nodeId: string) => {
      console.log('Deleting node:', nodeId);
      
      // TreeNodeData에서 노드 제거
      const deleteNodeFromTree = (nodes: TreeNodeData[]): TreeNodeData[] => {
        return nodes.filter(node => node.id !== nodeId).map(node => ({
          ...node,
          children: node.children ? deleteNodeFromTree(node.children) : []
        }));
      };
      
      // FlatItem에서도 삭제
      treeDataManager.deleteNode(nodeId);
      
      const newData = deleteNodeFromTree(data);
      const numberedData = treeDataManager.assignAutoNumbers(newData);
      setData(numberedData);
      treeDataManager.saveTreeData(numberedData);
      
      // 🎯 노드 삭제 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('🔄 상위 컴포넌트 업데이트 호출 (삭제)');
          onDataUpdate();
        }, 100);
      }
    },
    onShowToast: (message: string, type: 'success' | 'warning' | 'info' | 'error') => {
      console.log(`Toast [${type}]:`, message);
      if (customTreeViewRef.current) {
        customTreeViewRef.current.showSuccessToast(message, type);
      }
    }
  };

  // EditManager를 useRef로 생성
  const editManagerRef = useRef<RiskStepEditManager | null>(null);
  if (!editManagerRef.current) {
    console.log('🔧 EditManager 생성 중...');
    editManagerRef.current = new RiskStepEditManager(editManagerCallbacks);
    console.log('✅ EditManager 생성 완료 (콜백 없이)');
  }
  const editManager = editManagerRef.current;

  // 매번 최신 콜백들을 설정
  useEffect(() => {
    console.log('🔄 editManager 콜백들 재설정 중...');
    
    // callbacks 업데이트
    editManager.setCallbacks(editManagerCallbacks);
    
    // onStateChange 콜백 업데이트
    editManager.setOnStateChange(() => {
      console.log('🔄 Edit state changed - 강제 리렌더링 트리거');
      console.log('🔄 onStateChange 콜백이 실행됨!');
      
      // 🎯 강제 리렌더링만 수행 - 확장 상태는 React가 자동으로 유지함
      forceUpdate(prev => prev + 1);
    });
    
    console.log('✅ editManager 콜백들 재설정 완료');
  }); // 의존성 배열 없이 매번 실행

  // Refs
  const customTreeViewRef = useRef<CustomTreeViewRef>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 🎯 AI 제목 추천 함수들
  // 노드 경로 텍스트 만들기
  const getNodePath = (nodes: TreeNodeData[], id: string) => {
    const path: string[] = [];
    const dfs = (arr: TreeNodeData[], target: string, stack: string[]): boolean => {
      for (const n of arr) {
        const s = [...stack, n.name];
        if (n.id === target) { path.push(...s); return true; }
        if (n.children?.length && dfs(n.children, target, s)) return true;
      }
      return false;
    };
    dfs(nodes, id, []);
    return path.join(' > ');
  };

  // 단일 노드 제목 추천
  const suggestTitleForNode = async (nodeId: string, opts?: {autoApplyTop1?: boolean}) => {
    const node = findNodeInData(data, nodeId);
    if (!node) return { ok:false, message:'노드를 찾을 수 없습니다.' };

    // 업로드 데이터(엑셀 변환본) 불러오기
    let dataset = getFMEADatasetFromRisk(riskId || 0);
    if (!dataset.length) dataset = getAllFMEADataset();

    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
    if (!apiKey) return { ok:false, message:'Gemini API key 미설정' };

    const prompt = `
You are naming an FMEA failure-mode node.
Return STRICT JSON only:
{"titles":["<short 1>","<short 2>","<short 3>"]}

Rules:
- Each <= 8 words, imperative/concise, no quotes, no trailing punctuation.

Context:
- Node path: ${getNodePath(data, nodeId)}
- Current name: ${node.name}
- Dataset hints: ${dataset.slice(0,5).map(d=>`${d.failureModes} / ${d.rpn}`).join('; ')}
`.trim();

    try {
      const raw = await fetchGeminiPrediction(prompt, apiKey);
      const candidates = parseTop3(raw || '');
      if (!candidates.length) throw new Error('제안이 비어있습니다.');

      // 배치 옵션: Top-1 즉시 적용
      if (opts?.autoApplyTop1) {
        const chosen = candidates[0];
        applySuggestedTitle(node, chosen);

        // aiMeta 저장
        setData(prev => prev.map(n => n.id===nodeId ? ({
          ...n,
          aiMeta: { previousTitle: node.name, suggestedTitle: chosen, candidates, suggestedAt: Date.now() }
        }) : n));
        onDataUpdate?.();
        return { ok:true };
      }

      // TODO: AI 제목 추천 기능은 FloatingAIChatBot에서 사용하세요
      console.log('AI 제목 추천 기능은 FloatingAIChatBot에서 사용하세요');
      return { ok:true };
    } catch (e:any) {
      customTreeViewRef.current?.showSuccessToast(e?.message || '제목 추천 실패', 'error');
      return { ok:false };
    }
  };



  // 🎯 AI 제목 추천 함수들을 ref로 노출
  useImperativeHandle(ref, () => ({
    suggestTitleForNode
  }), [suggestTitleForNode]);
  
  // 🎯 선택된 노드 ID 변경 시 상위로 전달
  useEffect(() => {
    if (onSelectedNodeChange) {
      onSelectedNodeChange(selectedNodeId);
    }
  }, [selectedNodeId, onSelectedNodeChange]);

  // Initialize managers
  useEffect(() => {
    treeDataManager.initialize();
    searchManager.initialize();
    exportManager.initialize();
    editManager.initialize();

    return () => {
      treeDataManager.cleanup();
      searchManager.cleanup();
      exportManager.cleanup();
      editManager.cleanup();
    };
  }, []);

  // Load initial data
  useEffect(() => {
    console.log('🔄 RiskStepsView 데이터 로딩 시작:', { 
      riskId, 
      stepsLength: steps?.length,
      steps: steps 
    });
    
    if (!riskId) {
      console.log('❌ RiskId가 없어서 빈 배열로 설정');
      setData([]);
      return;
    }

    try {
      console.log('📂 localStorage에서 데이터 로드 시도...');
      const loadResult = treeDataManager.loadTreeData();
      console.log('📂 loadResult:', loadResult);
      
      if (loadResult.success && loadResult.data && Array.isArray(loadResult.data)) {
        console.log('✅ localStorage에서 데이터 로드 성공:', loadResult.data.length, '개 항목');
        console.log('📂 로드된 데이터:', loadResult.data);
        // 🎯 저장된 데이터를 불러올 때도 자동 번호 부여 적용
        const numberedData = treeDataManager.assignAutoNumbers(loadResult.data);
        console.log('🔢 자동 번호 부여 완료:', numberedData.length, '개 항목');
        setData(numberedData);
        // 번호가 업데이트된 데이터를 다시 저장
        treeDataManager.saveTreeData(numberedData);
      } else if (steps && steps.length > 0) {
        console.log('🔄 steps에서 데이터 변환 시도...');
        console.log('📋 steps 데이터:', steps);
        // Fallback to converting from steps (backward compatibility)
        const flatItems = treeDataManager.convertStepsToFlatItems(steps);
        console.log('📋 FlatItems 변환 결과:', flatItems.length, '개 항목');
        console.log('📋 FlatItems 상세:', flatItems);
        const conversionResult = treeDataManager.convertFlatItemsToTreeData(flatItems);
        console.log('🌳 TreeData 변환 결과:', conversionResult);
        
        if (conversionResult.success && conversionResult.data && Array.isArray(conversionResult.data)) {
          console.log('✅ steps에서 데이터 변환 성공:', conversionResult.data.length, '개 항목');
          console.log('🌳 변환된 TreeData:', conversionResult.data);
          const numberedData = treeDataManager.assignAutoNumbers(conversionResult.data);
          console.log('🔢 자동 번호 부여 완료:', numberedData.length, '개 항목');
          setData(numberedData);
          treeDataManager.saveTreeData(numberedData);
        } else {
          console.warn('❌ 데이터 변환 실패 또는 유효하지 않은 데이터:', conversionResult);
          setData([]);
        }
      } else {
        console.log('📭 데이터가 없습니다. 빈 배열로 초기화합니다.');
        console.log('📭 steps 상태:', steps);
        setData([]);
      }
    } catch (error) {
      console.error('❌ 데이터 로딩 중 오류 발생:', error);
      setData([]);
    }
  }, [riskId, steps]);

  // 🎯 저장소 변경 이벤트 리스너 - 자동 새로고침
  useEffect(() => {
    const onChanged = () => {
      console.log('🎯 저장소 변경 이벤트 감지, 트리 자동 새로고침');
      const res = treeDataManager.loadTreeData();
      if (res.success && res.data) {
        const numbered = treeDataManager.assignAutoNumbers(res.data);
        setData(numbered.map(n => ({ ...n })));
        forceUpdate(k => k + 1);
      }
    };
    
    bus.addEventListener('changed', onChanged);
    return () => bus.removeEventListener('changed', onChanged);
  }, [treeDataManager]);

  // Get current manager states - forceUpdate가 변경될 때마다 최신 상태 가져오기
  const searchState = searchManager.getSearchState();
  const editingState = editManager.getEditingState();
  const popupState = editManager.getPopupState();

  // 🎯 상태 변경 로깅
  useEffect(() => {
    console.log('🔄 Manager states updated:', {
      searchState,
      editingState,
      popupState
    });
  }, [searchState, editingState, popupState]);

  // Apply search filtering
  const filteredData = useCallback(() => {
    if (!Array.isArray(data)) {
      console.warn('data가 배열이 아닙니다:', data);
      return [];
    }
    
    console.log('🔍 필터링 실행:', { 
      dataLength: data.length, 
      searchTerm: searchState.term,
      isSearching: searchState.isSearching 
    });
    
    const filtered = searchManager.filterNodes(data);
    console.log('🔍 필터링 결과:', { 
      filteredLength: filtered.length
    });
    
    return filtered;
  }, [data, searchState.term, searchState.isSearching]);

  // Handle search expansion changes
  useEffect(() => {
    console.log('🔍 검색 확장 상태 변경 처리:', {
      term: searchState.term,
      isSearching: searchState.isSearching,
      dataLength: data.length
    });
    
    if (searchState.term && searchState.isSearching) {
      const searchExpandedIds = searchManager.getExpandedIdsForSearch(data);
      const originalExpandedIds = searchManager.getOriginalExpandedIds();
      
      console.log('🔍 확장할 폴더들:', {
        original: Array.from(originalExpandedIds),
        search: Array.from(searchExpandedIds)
      });
      
      const combinedExpandedIds = new Set([
        ...originalExpandedIds,
        ...searchExpandedIds
      ]);
      
      setExpandedIds(combinedExpandedIds);
    } else if (!searchState.term && !searchState.isSearching) {
      // 🎯 검색이 종료되면 원래 확장 상태로 복원하되, 현재 편집 중인 노드의 부모는 유지
      const originalExpandedIds = searchManager.getOriginalExpandedIds();

      
      // 편집 중인 노드의 부모 폴더들 찾기
      const editingNodeParentIds = new Set<string>();
      if (editingState.editingNodeId) {
        const findParentIds = (nodes: TreeNodeData[], targetId: string, parentIds: string[] = []): string[] => {
          for (const node of nodes) {
            if (node.id === targetId) {
              return parentIds;
            }
            if (node.children) {
              const found = findParentIds(node.children, targetId, [...parentIds, node.id]);
              if (found.length > 0) return found;
            }
          }
          return [];
        };
        
        const parentIds = findParentIds(data, editingState.editingNodeId);
        parentIds.forEach(id => editingNodeParentIds.add(id));
      }
      
      // 원래 상태 + 편집 중인 노드의 부모 폴더들 유지
      const finalExpandedIds = new Set([
        ...originalExpandedIds,
        ...editingNodeParentIds
      ]);
      
      console.log('🔍 검색 종료 - 원래 상태로 복원 (편집 중인 노드 부모 유지):', Array.from(finalExpandedIds));
      setExpandedIds(finalExpandedIds);
    }
  }, [searchState.term, searchState.isSearching, data, editingState.editingNodeId]);

  // Handle clicks outside editing mode
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // 편집 모드 외부 클릭 처리
      if (editingState.editingNodeId && !popupState.showNewContentConfirm && !popupState.showDeleteConfirm) {
        // 편집 중인 노드의 input 요소를 찾기
        const editingInput = document.querySelector(`[data-editing-node-id="${editingState.editingNodeId}"]`);
        
        // 편집 중인 input 요소 외부를 클릭한 경우
        if (editingInput && !editingInput.contains(target)) {
          console.log('🖱️ 편집 모드 외부 클릭 감지 - 편집 취소');
          const currentNode = findNodeInData(data, editingState.editingNodeId);
          if (currentNode) {
            editManager.cancelEdit(currentNode);
          }
        }
      }
    };

    // 편집 모드가 활성화되어 있을 때만 이벤트 리스너 추가
    if (editingState.editingNodeId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [editingState.editingNodeId, popupState.showNewContentConfirm, popupState.showDeleteConfirm, data]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (searchState.isSearchExpanded && !popupState.showNewContentConfirm && !popupState.showDeleteConfirm) {
        return; // Let search field handle it
      }

      const isAnyPopupOpen = popupState.showNewContentConfirm || popupState.showDeleteConfirm;
      if (isAnyPopupOpen) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      // Enter key to start editing
      if (event.key === 'Enter' && selectedNodeId && !editingState.editingNodeId && !editingState.editingFMEANodeId) {
        event.preventDefault();
        const selectedNode = findNodeInData(data, selectedNodeId);
        if (selectedNode) {
          editManager.startEdit(selectedNodeId, selectedNode.name);
        }
      }

      // Enter key to confirm edit
      if (event.key === 'Enter' && editingState.editingNodeId) {
        if (event.isComposing) return;
        event.preventDefault();
        const currentNode = findNodeInData(data, editingState.editingNodeId);
        if (currentNode) {
          editManager.confirmEdit(currentNode, editingState.editingValue);
        }
      }

      // Escape key handling
      if (event.key === 'Escape') {
        if (editingState.editingNodeId) {
          const currentNode = findNodeInData(data, editingState.editingNodeId);
          if (currentNode) {
            editManager.cancelEdit(currentNode);
          }
        } else if (popupState.showFailureModeInfo) {
          editManager.toggleFailureModeInfo(null);
        } else if (editingState.editingFMEANodeId) {
          editManager.cancelFMEAEdit();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    searchState.isSearchExpanded,
    selectedNodeId,
    editingState.editingNodeId,
    editingState.editingFMEANodeId,
    popupState.showFailureModeInfo,
    popupState.showNewContentConfirm,
    popupState.showDeleteConfirm,
    data
  ]);

  // Helper functions
  const findNodeInData = (nodes: TreeNodeData[], nodeId: string): TreeNodeData | null => {
    for (const node of nodes) {
      if (node.id === nodeId) return node;
      if (node.children) {
        const found = findNodeInData(node.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  };

  const handleSearchTermChange = (term: string) => {
    console.log('🔍 검색어 변경:', term);
    
    // 검색 시작 시 현재 확장 상태 저장
    if (!searchState.isSearching && term) {
      console.log('🔍 검색 시작 - 현재 확장 상태 저장:', expandedIds);
      searchManager.setOriginalExpandedIds(expandedIds);
    }
    
    // 검색어 설정
    searchManager.setSearchTerm(term);
    
    // 강제 리렌더링으로 UI 업데이트 보장
    forceUpdate(prev => prev + 1);
  };

  const handleNodeMove = (draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => {
    const result = treeDataManager.moveNode(draggedId, targetId, position, data);
    if (result.success && result.updatedData) {
      setData(result.updatedData);
      
      // 🎯 드래그&드롭 후 상위 컴포넌트에 데이터 변경 알림
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('🔄 드래그&드롭 완료 - 상위 컴포넌트 업데이트 호출');
          onDataUpdate();
        }, 100);
      }
    }
  };

  const handleExportCSV = () => {
    const result = exportManager.exportToCSV(data);
    if (customTreeViewRef.current) {
      customTreeViewRef.current.showSuccessToast(result.message, result.success ? 'success' : 'error');
    }
  };

  const handleExportJSON = () => {
    const result = exportManager.exportToJSON(data);
    if (customTreeViewRef.current) {
      customTreeViewRef.current.showSuccessToast(result.message, result.success ? 'success' : 'error');
    }
  };

  const handleExportMySQL = () => {
    const result = exportManager.exportToMySQL(data);
    if (customTreeViewRef.current) {  
      customTreeViewRef.current.showSuccessToast(result.message, result.success ? 'success' : 'error');
    }
  };

  const handleImportJSON = async () => {
    const result = await exportManager.importFromJSON();
    if (result.success && result.data) {
      const numberedData = treeDataManager.assignAutoNumbers(result.data);
      setData(numberedData);
      treeDataManager.saveTreeData(numberedData);
      
      // JSON 가져오기 후 ProcessFlowChart에 즉시 반영
      if (onDataUpdate) {
        setTimeout(() => {
          console.log('�� JSON 가져오기 완료 - 상위 컴포넌트 업데이트 호출');
          onDataUpdate();
        }, 100);
      }
    }
    if (customTreeViewRef.current) {
      customTreeViewRef.current.showSuccessToast(result.message, result.success ? 'success' : 'error');
    }
  };

  // Render empty state
  if (!data || data.length === 0) {
    return (
      <div className="bg-white p-6 shadow-sm">
        <div className="p-4 border-b">
        </div>
        <div className="text-center text-gray-500 py-8">
          <div className="mb-4">
            <span className="text-4xl">📁</span>
          </div>
          <p className="mb-4">아직 항목이 없습니다.</p>
          <button
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors flex items-center space-x-2"
            onClick={() => {
              if (!riskId) return;
              const newNode = treeDataManager.createNode(null, true, '');
              setData([newNode]);
            }}
            title="새 Major Process 추가"
          >
            <span>➕</span>
            <span>첫 번째 Major Process 추가</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-lg shadow-sm border border-slate-700 overflow-hidden h-full flex flex-col">
      {/* Unified Header */}
      <div className="px-4 py-3 border-b border-slate-700 bg-slate-800 flex-shrink-0">
        <div className="flex items-center justify-between">
          {/* Left side - Title and Add button */}
          <div className="flex items-center space-x-4">
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center">
                <FiFolder className="w-4 h-4 mr-2 text-blue-400" />
                {headerTitle}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
            </div>
            
            {/* Add Major Process button */}
            <button
              onClick={() => {
                if (!riskId) return;
                const newNode = treeDataManager.createNode(null, true, '');
                const newData = [...data, newNode];
                setData(newData);
                setTimeout(() => {
                  editManager.startEdit(newNode.id, newNode.name);
                  setSelectedNodeId(newNode.id);
                }, 100);
              }}
              className="px-3 py-1.5 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors flex items-center space-x-1"
              title="새 Major Process 추가"
            >
              <span>+</span>
              <span>Major Process</span>
            </button>

            {/* AI Major Process 제목 추천 버튼 */}
            <button
              onClick={() => {
                // TODO: AI 제목 추천 기능 구현
                console.log('AI 제목 추천 기능은 FloatingAIChatBot에서 사용하세요');
              }}
              className="px-3 py-1.5 bg-blue-700 text-white text-sm rounded hover:bg-blue-800 transition-colors flex items-center space-x-1"
              title="AI Major Process 제목 추천"
            >
              <span>AI Prediction</span>
            </button>
          </div>
          
          {/* Right side buttons */}
          <div className="flex items-center space-x-3">
            {/* Search box */}
            <div className="flex items-center">
              {searchState.isSearchExpanded && (
                <div className="flex items-center mr-2 animate-in slide-in-from-right-5 duration-200">
                  <div className="relative">
                    <input
                      ref={searchInputRef}
                      type="text"
                      placeholder="Search..."
                      value={searchState.term}
                      onChange={(e) => {
                        console.log('🔍 입력값 변경:', e.target.value);
                        handleSearchTermChange(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        console.log('🔍 키 입력:', e.key);
                        
                        if (e.nativeEvent.isComposing) return;
                        
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('🔍 ESC 키 - 검색 닫기');
                          searchManager.toggleSearchExpanded();
                        } else if (e.key === 'Enter') {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('🔍 Enter 키 - 검색 필드 포커스 해제');
                          if (searchInputRef.current) {
                            searchInputRef.current.blur();
                          }
                        }
                      }}
                      onBlur={() => {
                        console.log('🔍 검색 필드 포커스 해제');
                      }}
                      onFocus={() => {
                        console.log('🔍 검색 필드 포커스');
                      }}
                      className="w-64 px-3 py-1.5 pr-8 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      autoFocus
                      autoComplete="off"
                      spellCheck="false"
                    />
                    
                    {/* Clear button */}
                    {searchState.term && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSearchTermChange('');
                        }}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        title="검색어 지우기"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              {/* Search toggle button */}
              <button
                onClick={() => {
                  console.log('🔍 검색 토글 버튼 클릭:', {
                    현재상태: searchState.isSearchExpanded,
                    새상태: !searchState.isSearchExpanded
                  });
                  
                  searchManager.toggleSearchExpanded();
                  
                  // 검색이 열릴 때 포커스 설정
                  if (!searchState.isSearchExpanded) {
                    setTimeout(() => {
                      if (searchInputRef.current) {
                        console.log('🔍 검색 필드에 포커스 설정');
                        searchInputRef.current.focus();
                      }
                    }, 100);
                  }
                  
                  // 강제 리렌더링으로 UI 업데이트 보장
                  forceUpdate(prev => prev + 1);
                }}
                className={`relative p-2 rounded-md transition-all duration-200 flex items-center justify-center ${
                  searchState.isSearchExpanded 
                    ? 'text-blue-600 bg-blue-50 hover:bg-blue-100' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={searchState.isSearchExpanded ? "검색 닫기" : "검색"}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <path d="m21 21-4.35-4.35"></path>
                </svg>
                
                {/* Search active indicator */}
                {searchState.term && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  </div>
                )}
              </button>
            </div>


          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {searchState.term && filteredData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8">
            <div className="mb-4">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </div>
            <h3 className="text-lg font-medium text-slate-100 mb-2">검색 결과 없음</h3>
            <p className="text-center text-slate-300 mb-4">
              "<span className="font-semibold text-slate-100">{searchState.term}</span>"과(와) 일치하는 항목을 찾을 수 없습니다.
            </p>
            <button
              onClick={() => {
                console.log('🔍 검색 초기화 버튼 클릭');
                handleSearchTermChange('');
                // 강제 리렌더링으로 UI 업데이트 보장
                forceUpdate(prev => prev + 1);
              }}
              className="mt-6 px-4 py-2 text-sm bg-slate-600 text-slate-200 rounded-md hover:bg-slate-500 transition-colors"
            >
              검색 초기화
            </button>
          </div>
        ) : (
          <CustomTreeView
            ref={customTreeViewRef}
            data={filteredData()}
            selectedNodeId={selectedNodeId}
            editingNodeId={editingState.editingNodeId}
            editingFmeaNodeId={editingState.editingFMEANodeId}
            editingValue={editingState.editingValue}
            expandedIds={expandedIds}
            
            isPopupOpen={popupState.showDeleteConfirm || popupState.showNewContentConfirm}
            searchTerm={searchState.term}
            isSearchMode={searchManager.isSearchActive()}
            onNavigateToNode={(nodeId) => {
              const result = searchManager.navigateToNode(nodeId, data);
              if (result.success) {
                const newExpandedIds = new Set([...searchManager.getOriginalExpandedIds(), ...result.parentIds]);
                setExpandedIds(newExpandedIds);
                setSelectedNodeId(nodeId);
              }
            }}
            onNodeClick={(node) => {
              setSelectedNodeId(node.id);
              if (!node.isFolder && node.fmeaData) {
                editManager.toggleFailureModeInfo(node.id);
              }
            }}
            onNodeEdit={(nodeId, newName) => {
              console.log('🔧 onNodeEdit 호출:', nodeId, newName);
              
              // 빈 문자열은 취소 신호
              if (newName === '') {
                const currentNode = findNodeInData(data, nodeId);
                if (currentNode) {
                  console.log('❌ 편집 취소 신호 감지');
                  editManager.cancelEdit(currentNode);
                }
                return;
              }
              
              const currentNode = findNodeInData(data, nodeId);
              if (currentNode) {
                console.log('✅ 편집 확정 처리:', currentNode.name, '->', newName);
                editManager.confirmEdit(currentNode, newName);
              } else {
                console.error('❌ 노드를 찾을 수 없음:', nodeId);
              }
            }}
            onNodeDelete={(nodeId) => {
              const nodeToDelete = findNodeInData(data, nodeId);
              if (nodeToDelete) {
                editManager.showDeleteConfirmation(nodeId, nodeToDelete.name);
              }
            }}
            onNodeAdd={(parentId, isFolder) => {
              const newNode = treeDataManager.createNode(parentId, isFolder, '');
              
              // 트리에 노드 추가
              const addNodeToTree = (nodes: TreeNodeData[]): TreeNodeData[] => {
                if (parentId === 'root' || parentId === null) {
                  return [...nodes, newNode];
                }
                
                return nodes.map(node => {
                  if (node.id === parentId) {
                    return {
                      ...node,
                      children: [...(node.children || []), newNode]
                    };
                  } else if (node.children) {
                    return {
                      ...node,
                      children: addNodeToTree(node.children)
                    };
                  }
                  return node;
                });
              };

              const newData = addNodeToTree(data);
              
              // 🎯 부모 폴더 확장을 먼저 처리 (이미 확장된 경우 중복 처리 방지)
              if (parentId && parentId !== 'root') {
                setExpandedIds(prev => {
                  // 이미 확장된 폴더인지 확인
                  if (prev.has(parentId)) {
                    console.log('📁 부모 폴더가 이미 확장되어 있음:', parentId);
                    return prev; // 변경 없이 반환
                  }
                  console.log('📁 부모 폴더 확장:', parentId);
                  return new Set([...prev, parentId]);
                });
              }
              
              setData(newData);
              setSelectedNodeId(newNode.id);
              editManager.startEdit(newNode.id, newNode.name);
            }}
            onNodeMove={handleNodeMove}
            onFmeaEdit={(nodeId, fmeaData) => {
              const updateNodeInTree = (nodes: TreeNodeData[]): TreeNodeData[] => {
                return nodes.map(node => {
                  if (node.id === nodeId) {
                    return { ...node, fmeaData };
                  } else if (node.children) {
                    return { ...node, children: updateNodeInTree(node.children) };
                  }
                  return node;
                });
              };
              
              const newData = updateNodeInTree(data);
              setData(newData);
              
              // 🎯 데이터 플로우 업데이트
              if (onDataUpdate) {
                onDataUpdate();
              }
            }}
            onFmeaEditStart={(nodeId) => {
              editManager.startFMEAEdit(nodeId);
            }}
            onFmeaEditCancel={() => {
              editManager.cancelFMEAEdit();
            }}
            onToggleExpand={(nodeId) => {
              setExpandedIds(prev => {
                const newSet = new Set(prev);
                if (newSet.has(nodeId)) {
                  newSet.delete(nodeId);
                } else {
                  newSet.add(nodeId);
                }
                return newSet;
              });
            }}
            onSuggestTitleForNode={_onSuggestTitleForNode}
            onOpenAISuggestion={(node) => {
              console.log('🎯 AI 제안 모달 열기:', node);
              setAiSuggestionModal({
                open: true,
                mode: node.level === 0 ? 'major' : 'step',
                target: {
                  id: node.id,
                  name: node.name,
                  level: node.level,
                  parentId: node.parentId
                }
              });
            }}
            onAfterApply={onAfterApply}
          />
        )}
      </div>

      {/* Delete Confirmation Popup */}
      {popupState.showDeleteConfirm && popupState.nodeToDelete && (
        <DeleteConfirmModal
          isOpen={true}
          onConfirm={() => editManager.confirmDelete()}
          onCancel={() => editManager.cancelDelete()}
          itemName={popupState.nodeToDelete.name}
          title="Delete Item"
        />
      )}

      {/* New Content Confirmation Popup */}
      {(() => {
        console.log('🎭 팝업 렌더링 체크:');
        console.log('🎭 showNewContentConfirm:', popupState.showNewContentConfirm);
        console.log('🎭 pendingNewContent:', popupState.pendingNewContent);
        console.log('🎭 전체 popupState:', popupState);
        
        return popupState.showNewContentConfirm && popupState.pendingNewContent;
      })() && popupState.pendingNewContent && (
        <>
          {/* 새로운 노드 생성인 경우 - CreateConfirmModal 사용 */}
          {popupState.pendingNewContent.isNewContent && (
            <CreateConfirmModal
              isOpen={true}
              onConfirm={() => editManager.confirmNewContent()}
              onCancel={() => editManager.cancelNewContent()}
              itemName={popupState.pendingNewContent.title}
              isCancelMode={popupState.pendingNewContent.isEmpty}
              title="Create Item"
            />
          )}
          
          {/* 기존 노드 수정인 경우 - UpdateConfirmModal 사용 */}
          {!popupState.pendingNewContent.isNewContent && (
            <UpdateConfirmModal
              isOpen={true}
              onConfirm={() => editManager.confirmNewContent()}
              onCancel={() => editManager.cancelNewContent()}
              originalValue={popupState.pendingNewContent.originalTitle || popupState.pendingNewContent.title}
              newValue={popupState.pendingNewContent.title}
              title="Update Item"
            />
          )}
        </>
      )}





      {/* 🎯 AI 제안 모달 */}
      {aiSuggestionModal.target && (
        <AISuggestionModal
          open={aiSuggestionModal.open}
          onClose={() => setAiSuggestionModal({ open: false, mode: 'major', target: null })}
          mode={aiSuggestionModal.mode}
          target={aiSuggestionModal.target}
          riskId={riskId || 0}
          onAfterApply={(payload) => {
            console.log('🎯 AI 제안 적용 완료, 데이터 새로고침 시작', payload);
            
            // 트리 데이터 새로고침
            const result = treeDataManager.loadTreeData();
            if (result.success && result.data) {
              // 1) 번호 재부여
              const numbered = treeDataManager.assignAutoNumbers(result.data);
              // 2) 새 참조로 강제 갱신
              setData(numbered.map(n => ({ ...n })));
              
              // 3) 새로 추가된 노드의 부모를 자동으로 펼치기
              if (payload?.expandId) {
                console.log('🎯 새로 추가된 노드의 부모 ID:', payload.expandId);
                setExpandedIds(prev => {
                  const s = new Set(prev);
                  s.add(payload.expandId);
                  return s;
                });
              }
              
              // 4) 상위 갱신(Flow 쪽)
              onDataUpdate?.();
              
              // 5) 혹시 메모/가상화 때문에 막히는 케이스까지 대비
              forceUpdate(k => k + 1);
              
              console.log('🎯 새로고침된 데이터:', numbered);
            } else {
              console.error('🎯 트리 데이터 새로고침 실패:', result);
            }
          }}
          suggestAPI={suggestAPI}
        />
      )}




    </div>
  );
});

export default RiskStepsView;

