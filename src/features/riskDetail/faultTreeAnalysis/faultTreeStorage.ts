import { useCallback, useEffect, useMemo, useState } from 'react';

// LocalStorage 키 (버저닝 포함)
const FAULT_TREE_CONFIG_STORAGE_KEY = 'fault_tree_config_v1';

// 스텝(게이트) 레벨 설정
export interface FaultTreeStepConfig {
  gateTypeOverride?: 'and-gate' | 'or-gate';
  andClusterItemIds?: string[]; // 특정 실패모드들을 AND 묶음으로 강제
  notes?: string;
}

// 노드(실패모드) 레벨 설정
export interface FaultTreeNodeConfig {
  hidden?: boolean; // 테이블/다이어그램에서 숨김
  weight?: number; // 중요도 가중치 (향후 분석용)
  customLabel?: string; // 커스텀 라벨
  color?: string; // 표시 색상 (다이어그램 스타일용)
}

export interface FaultTreeConfig {
  version: number; // 변경 트리거용 버전
  updatedAt: string;
  steps: Record<string, FaultTreeStepConfig>; // key: stepId
  nodes: Record<string, FaultTreeNodeConfig>; // key: itemId (failure-mode)
  links?: Record<string, FaultTreeLinkConfig>; // key: source itemId
}

type FaultTreeConfigMap = Record<number, FaultTreeConfig>; // key: riskId

function getNowISO(): string {
  return new Date().toISOString();
}

// 간단한 퍼블리시/구독 메커니즘 (동일 탭 내 컴포넌트 동기화)
type ConfigListener = (config: FaultTreeConfig) => void;
const subscribers: Map<number, Set<ConfigListener>> = new Map();

function notifySubscribers(riskId: number, config: FaultTreeConfig) {
  const set = subscribers.get(riskId);
  if (!set) return;
  set.forEach((fn) => {
    try { fn(config); } catch { /* noop */ }
  });
}

export function subscribeFaultTreeConfig(riskId: number, listener: ConfigListener): () => void {
  const set = subscribers.get(riskId) || new Set<ConfigListener>();
  set.add(listener);
  subscribers.set(riskId, set);
  return () => {
    const current = subscribers.get(riskId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) subscribers.delete(riskId);
  };
}

function readAllConfigs(): FaultTreeConfigMap {
  try {
    const raw = localStorage.getItem(FAULT_TREE_CONFIG_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as FaultTreeConfigMap;
  } catch {
    return {};
  }
}

function writeAllConfigs(map: FaultTreeConfigMap): void {
  try {
    localStorage.setItem(FAULT_TREE_CONFIG_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // noop
  }
}

function createDefaultConfig(): FaultTreeConfig {
  return {
    version: 1,
    updatedAt: getNowISO(),
    steps: {},
    nodes: {},
    links: {},
  };
}

export function getFaultTreeConfig(riskId: number): FaultTreeConfig {
  const all = readAllConfigs();
  if (!all[riskId]) {
    all[riskId] = createDefaultConfig();
    writeAllConfigs(all);
  }
  return all[riskId];
}

export function setFaultTreeConfig(riskId: number, config: FaultTreeConfig): void {
  const all = readAllConfigs();
  all[riskId] = config;
  writeAllConfigs(all);
  notifySubscribers(riskId, config);
}

export function updateFaultTreeConfig(
  riskId: number,
  updater: (prev: FaultTreeConfig) => FaultTreeConfig
): FaultTreeConfig {
  const prev = getFaultTreeConfig(riskId);
  const next = updater(prev);
  next.version = (prev.version || 1) + 1;
  next.updatedAt = getNowISO();
  setFaultTreeConfig(riskId, next);
  return next;
}

export function updateStepConfig(
  riskId: number,
  stepId: string,
  config: Partial<FaultTreeStepConfig>
): FaultTreeConfig {
  return updateFaultTreeConfig(riskId, (prev) => {
    const steps = { ...prev.steps };
    steps[stepId] = { ...(steps[stepId] || {}), ...config };
    return { ...prev, steps };
  });
}

export function updateNodeConfig(
  riskId: number,
  itemId: string,
  config: Partial<FaultTreeNodeConfig>
): FaultTreeConfig {
  return updateFaultTreeConfig(riskId, (prev) => {
    const nodes = { ...prev.nodes };
    nodes[itemId] = { ...(nodes[itemId] || {}), ...config };
    return { ...prev, nodes };
  });
}

// 링크(엣지) 설정: and | or | end | join
export type FaultTreeLinkType = 'and' | 'or' | 'end' | 'join';

export interface FaultTreeLinkConfig {
  type: FaultTreeLinkType;
  refItemId?: string; // and/or/end의 대상 또는 join의 기준 아이템
}

export function updateLinkConfig(
  riskId: number,
  itemId: string,
  config: Partial<FaultTreeLinkConfig>
): FaultTreeConfig {
  return updateFaultTreeConfig(riskId, (prev) => {
    const links = { ...(prev.links || {}) };
    links[itemId] = { ...(links[itemId] || { type: 'end' as FaultTreeLinkType }), ...config } as FaultTreeLinkConfig;
    return { ...prev, links };
  });
}

// React 훅: 구성 읽기/업데이트 제공 (테이블/다이어그램에서 사용)
export function useFaultTreeConfig(riskId: number | null) {
  const [config, setConfig] = useState<FaultTreeConfig | null>(null);

  useEffect(() => {
    if (!riskId) {
      setConfig(null);
      return;
    }
    const cfg = getFaultTreeConfig(riskId);
    setConfig(cfg);
    // 동일 탭 내 실시간 동기화를 위해 구독
    const unsubscribe = subscribeFaultTreeConfig(riskId, (newCfg) => {
      setConfig(newCfg);
    });
    return () => unsubscribe();
  }, [riskId]);

  const refresh = useCallback(() => {
    if (!riskId) return;
    setConfig(getFaultTreeConfig(riskId));
  }, [riskId]);

  const setStep = useCallback(
    (stepId: string, partial: Partial<FaultTreeStepConfig>) => {
      if (!riskId) return;
      const next = updateStepConfig(riskId, stepId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const setNode = useCallback(
    (itemId: string, partial: Partial<FaultTreeNodeConfig>) => {
      if (!riskId) return;
      const next = updateNodeConfig(riskId, itemId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const setLink = useCallback(
    (itemId: string, partial: Partial<FaultTreeLinkConfig>) => {
      if (!riskId) return;
      const next = updateLinkConfig(riskId, itemId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const version = config?.version ?? 0;

  return useMemo(
    () => ({ config, version, refresh, setStep, setNode, setLink }),
    [config, version, refresh, setStep, setNode, setLink]
  );
}


