// Fault Tree entities stored in localStorage

export type FaultTreeLinkType = 'end' | 'and' | 'or' | 'join';

export interface FaultTreeRow {
  id: string;
  riskGroupId: number;
  level: string; // e.g., "1", "1.1", "2.3.1"
  problem: string;
  linkType: FaultTreeLinkType;
  joinLevel?: string | null; // used when linkType === 'join'
  order: number;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'fault_tree_rows_v1';

function readAllRows(): FaultTreeRow[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as FaultTreeRow[];
    return [];
  } catch {
    return [];
  }
}

function writeAllRows(rows: FaultTreeRow[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  } catch {
    // ignore quota errors
  }
}

function generateId(): string {
  return `ft_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function nowISO(): string {
  return new Date().toISOString();
}

export function getFaultTreeRowsByRisk(riskGroupId: number): FaultTreeRow[] {
  const all = readAllRows();
  return all
    .filter(r => r.riskGroupId === riskGroupId)
    .sort((a, b) => {
      // sort by hierarchical level first, then order
      const ap = a.level.split('.').map(n => parseInt(n, 10));
      const bp = b.level.split('.').map(n => parseInt(n, 10));
      const len = Math.max(ap.length, bp.length);
      for (let i = 0; i < len; i++) {
        const av = ap[i] ?? -1;
        const bv = bp[i] ?? -1;
        if (av !== bv) return av - bv;
      }
      return (a.order ?? 0) - (b.order ?? 0);
    });
}

type CreateRowInput = Partial<Omit<FaultTreeRow, 'id' | 'riskGroupId' | 'createdAt' | 'updatedAt'>> & {
  level: string;
  problem?: string;
  linkType?: FaultTreeLinkType;
  order?: number;
};

export function createFaultTreeRow(riskGroupId: number, input: CreateRowInput): FaultTreeRow {
  const all = readAllRows();
  const row: FaultTreeRow = {
    id: generateId(),
    riskGroupId,
    level: input.level,
    problem: input.problem ?? '',
    linkType: input.linkType ?? 'end',
    joinLevel: input.joinLevel ?? null,
    order: typeof input.order === 'number' ? input.order : all.length,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  all.push(row);
  writeAllRows(all);
  return row;
}

export function upsertFaultTreeRow(next: FaultTreeRow): FaultTreeRow {
  const all = readAllRows();
  const idx = all.findIndex(r => r.id === next.id);
  const updated: FaultTreeRow = { ...next, updatedAt: nowISO() };
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.push(updated);
  }
  writeAllRows(all);
  return updated;
}

export function deleteFaultTreeRow(id: string): void {
  const all = readAllRows();
  const next = all.filter(r => r.id !== id);
  writeAllRows(next);
}

export function clearAllFaultTreeRows(): void {
  writeAllRows([]);
}



