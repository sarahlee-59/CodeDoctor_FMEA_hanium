import { useCallback, useEffect, useMemo, useState } from 'react';

// LocalStorage 키 (버저닝 포함)
const PROCESS_TREE_CONFIG_STORAGE_KEY = 'process_tree_config_v1';
const LEGACY_FAULT_TREE_CONFIG_STORAGE_KEY = 'fault_tree_config_v1';

// 스텝(게이트) 레벨 설정
export interface ProcessTreeStepConfig {
  gateTypeOverride?: 'and-gate' | 'or-gate';
  andClusterItemIds?: string[];
  notes?: string;
}

// 노드(실패모드) 레벨 설정
export interface ProcessTreeNodeConfig {
  hidden?: boolean;
  weight?: number;
  customLabel?: string;
  color?: string;
}

export interface ProcessTreeConfig {
  version: number;
  updatedAt: string;
  steps: Record<string, ProcessTreeStepConfig>;
  nodes: Record<string, ProcessTreeNodeConfig>;
  links?: Record<string, ProcessTreeLinkConfig>;
}

type ProcessTreeConfigMap = Record<number, ProcessTreeConfig>;

function getNowISO(): string {
  return new Date().toISOString();
}

// 간단한 퍼블리시/구독 메커니즘 (동일 탭 내 컴포넌트 동기화)
type ConfigListener = (config: ProcessTreeConfig) => void;
const subscribers: Map<number, Set<ConfigListener>> = new Map();

function notifySubscribers(riskId: number, config: ProcessTreeConfig) {
  const set = subscribers.get(riskId);
  if (!set) return;
  set.forEach((fn) => {
    try { fn(config); } catch { /* noop */ }
  });
}

export function subscribeProcessTreeConfig(riskId: number, listener: ConfigListener): () => void {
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

function readAllConfigs(): ProcessTreeConfigMap {
  try {
    // 1) 신 키 우선 읽기
    const rawNew = localStorage.getItem(PROCESS_TREE_CONFIG_STORAGE_KEY);
    if (rawNew) {
      const parsedNew = JSON.parse(rawNew);
      if (typeof parsedNew === 'object' && parsedNew !== null) return parsedNew as ProcessTreeConfigMap;
    }
    // 2) 신 키가 없으면 구 키 읽고 즉시 마이그레이션 저장
    const rawOld = localStorage.getItem(LEGACY_FAULT_TREE_CONFIG_STORAGE_KEY);
    if (rawOld) {
      const parsedOld = JSON.parse(rawOld);
      if (typeof parsedOld === 'object' && parsedOld !== null) {
        try {
          localStorage.setItem(PROCESS_TREE_CONFIG_STORAGE_KEY, JSON.stringify(parsedOld));
        } catch {
          // ignore quota errors
        }
        return parsedOld as ProcessTreeConfigMap;
      }
    }
    return {};
  } catch {
    return {};
  }
}

function writeAllConfigs(map: ProcessTreeConfigMap): void {
  try {
    localStorage.setItem(PROCESS_TREE_CONFIG_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // noop
  }
}

function createDefaultConfig(): ProcessTreeConfig {
  return {
    version: 1,
    updatedAt: getNowISO(),
    steps: {},
    nodes: {},
    links: {},
  };
}

export function getProcessTreeConfig(riskId: number): ProcessTreeConfig {
  const all = readAllConfigs();
  if (!all[riskId]) {
    all[riskId] = createDefaultConfig();
    writeAllConfigs(all);
  }
  return all[riskId];
}

export function setProcessTreeConfig(riskId: number, config: ProcessTreeConfig): void {
  const all = readAllConfigs();
  all[riskId] = config;
  writeAllConfigs(all);
  notifySubscribers(riskId, config);
}

export function updateProcessTreeConfig(
  riskId: number,
  updater: (prev: ProcessTreeConfig) => ProcessTreeConfig
): ProcessTreeConfig {
  const prev = getProcessTreeConfig(riskId);
  const next = updater(prev);
  next.version = (prev.version || 1) + 1;
  next.updatedAt = getNowISO();
  setProcessTreeConfig(riskId, next);
  return next;
}

export function updateProcessTreeStepConfig(
  riskId: number,
  stepId: string,
  config: Partial<ProcessTreeStepConfig>
): ProcessTreeConfig {
  return updateProcessTreeConfig(riskId, (prev) => {
    const steps = { ...prev.steps };
    steps[stepId] = { ...(steps[stepId] || {}), ...config };
    return { ...prev, steps };
  });
}

export function updateProcessTreeNodeConfig(
  riskId: number,
  itemId: string,
  config: Partial<ProcessTreeNodeConfig>
): ProcessTreeConfig {
  return updateProcessTreeConfig(riskId, (prev) => {
    const nodes = { ...prev.nodes };
    nodes[itemId] = { ...(nodes[itemId] || {}), ...config };
    return { ...prev, nodes };
  });
}

// 링크(엣지) 설정: and | or | end | join
export type ProcessTreeLinkType = 'and' | 'or' | 'end' | 'join';

export interface ProcessTreeLinkConfig {
  type: ProcessTreeLinkType;
  refItemId?: string;
}

export function updateProcessTreeLinkConfig(
  riskId: number,
  itemId: string,
  config: Partial<ProcessTreeLinkConfig>
): ProcessTreeConfig {
  return updateProcessTreeConfig(riskId, (prev) => {
    const links = { ...(prev.links || {}) };
    links[itemId] = { ...(links[itemId] || { type: 'end' as ProcessTreeLinkType }), ...config } as ProcessTreeLinkConfig;
    return { ...prev, links };
  });
}

export function resetAllProcessTreeLinks(
  riskId: number
): ProcessTreeConfig {
  return updateProcessTreeConfig(riskId, (prev) => {
    return { ...prev, links: {} };
  });
}

// React 훅: 구성 읽기/업데이트 제공
export function useProcessTreeConfig(riskId: number | null) {
  const [config, setConfig] = useState<ProcessTreeConfig | null>(null);

  useEffect(() => {
    if (!riskId) {
      setConfig(null);
      return;
    }
    const cfg = getProcessTreeConfig(riskId);
    setConfig(cfg);
    const unsubscribe = subscribeProcessTreeConfig(riskId, (newCfg) => {
      setConfig(newCfg);
    });
    return () => unsubscribe();
  }, [riskId]);

  const refresh = useCallback(() => {
    if (!riskId) return;
    setConfig(getProcessTreeConfig(riskId));
  }, [riskId]);

  const setStep = useCallback(
    (stepId: string, partial: Partial<ProcessTreeStepConfig>) => {
      if (!riskId) return;
      const next = updateProcessTreeStepConfig(riskId, stepId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const setNode = useCallback(
    (itemId: string, partial: Partial<ProcessTreeNodeConfig>) => {
      if (!riskId) return;
      const next = updateProcessTreeNodeConfig(riskId, itemId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const setLink = useCallback(
    (itemId: string, partial: Partial<ProcessTreeLinkConfig>) => {
      if (!riskId) return;
      const next = updateProcessTreeLinkConfig(riskId, itemId, partial);
      setConfig(next);
    },
    [riskId]
  );

  const resetLinks = useCallback(() => {
    if (!riskId) return;
    const next = resetAllProcessTreeLinks(riskId);
    setConfig(next);
  }, [riskId]);

  const version = config?.version ?? 0;

  return useMemo(
    () => ({ config, version, refresh, setStep, setNode, setLink, resetLinks }),
    [config, version, refresh, setStep, setNode, setLink, resetLinks]
  );
}


