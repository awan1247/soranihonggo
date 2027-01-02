export type MemoryStatus = 'hard' | 'unmemorized' | 'unsure' | 'mastered';
export type MemoryStatusFilter = 'all' | 'unmarked' | MemoryStatus;
export type MemoryStatusMap = Record<string, MemoryStatus>;

export const STORAGE_MEMORY_STATUS_KEY = 'soranihongo_memory_status_v1';
export const MAX_MEMORY_STATUS_ENTRIES = 4000;

export const MEMORY_STATUS_ORDER: MemoryStatus[] = [
  'hard',
  'unmemorized',
  'unsure',
  'mastered',
];

export interface MemoryStatusMeta {
  id: MemoryStatus;
  label: string;
  shortLabel: string;
  filterLabel: string;
  dotColor: string;
  badgeText: string;
  buttonIdle: string;
  buttonActive: string;
  summaryCard: string;
  ringColor: string;
}

export const MEMORY_STATUS_META: Record<MemoryStatus, MemoryStatusMeta> = {
  hard: {
    id: 'hard',
    label: 'Sulit Dihafal',
    shortLabel: 'Sulit',
    filterLabel: 'Hanya Sulit Dihafal',
    dotColor: 'bg-red-500',
    badgeText: 'text-red-700 dark:text-red-300',
    buttonIdle:
      'border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100/80 dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300 dark:hover:bg-red-500/20',
    buttonActive:
      'border-red-500 bg-red-600 text-white shadow-sm shadow-red-500/25 dark:border-red-400 dark:bg-red-600 dark:text-white',
    summaryCard:
      'border-red-200/80 bg-red-50/70 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200',
    ringColor: 'ring-red-400/70',
  },
  unmemorized: {
    id: 'unmemorized',
    label: 'Belum Hafal',
    shortLabel: 'Belum',
    filterLabel: 'Belum Hafal',
    dotColor: 'bg-orange-500',
    badgeText: 'text-orange-700 dark:text-orange-300',
    buttonIdle:
      'border-orange-200 bg-orange-50/70 text-orange-700 hover:bg-orange-100/80 dark:border-orange-500/35 dark:bg-orange-500/12 dark:text-orange-300 dark:hover:bg-orange-500/20',
    buttonActive:
      'border-orange-500 bg-orange-500 text-white shadow-sm shadow-orange-500/25 dark:border-orange-400 dark:bg-orange-500 dark:text-white',
    summaryCard:
      'border-orange-200/80 bg-orange-50/70 text-orange-800 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-200',
    ringColor: 'ring-orange-400/70',
  },
  unsure: {
    id: 'unsure',
    label: 'Ragu-ragu',
    shortLabel: 'Ragu',
    filterLabel: 'Ragu-ragu',
    dotColor: 'bg-amber-400',
    badgeText: 'text-amber-700 dark:text-amber-300',
    buttonIdle:
      'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100/80 dark:border-amber-500/35 dark:bg-amber-500/12 dark:text-amber-300 dark:hover:bg-amber-500/20',
    buttonActive:
      'border-amber-500 bg-amber-500 text-white shadow-sm shadow-amber-500/25 dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950',
    summaryCard:
      'border-amber-200/80 bg-amber-50/80 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
    ringColor: 'ring-amber-400/70',
  },
  mastered: {
    id: 'mastered',
    label: 'Sudah Hafal',
    shortLabel: 'Hafal',
    filterLabel: 'Sudah Hafal',
    dotColor: 'bg-emerald-500',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    buttonIdle:
      'border-emerald-200 bg-emerald-50/75 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-300 dark:hover:bg-emerald-500/20',
    buttonActive:
      'border-emerald-500 bg-emerald-600 text-white shadow-sm shadow-emerald-500/25 dark:border-emerald-400 dark:bg-emerald-600 dark:text-white',
    summaryCard:
      'border-emerald-200/80 bg-emerald-50/75 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200',
    ringColor: 'ring-emerald-400/70',
  },
};

export function isValidMemoryStatus(value: unknown): value is MemoryStatus {
  return (
    value === 'hard' ||
    value === 'unmemorized' ||
    value === 'unsure' ||
    value === 'mastered'
  );
}

export function sanitizeMemoryStatusMap(raw: unknown): MemoryStatusMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: MemoryStatusMap = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key.length > 0 && key.length <= 80 && isValidMemoryStatus(value)) {
      result[key] = value;
      count += 1;
      if (count >= MAX_MEMORY_STATUS_ENTRIES) break;
    }
  }
  return result;
}

export function loadMemoryStatusMap(): MemoryStatusMap {
  try {
    const saved = localStorage.getItem(STORAGE_MEMORY_STATUS_KEY);
    return saved ? sanitizeMemoryStatusMap(JSON.parse(saved)) : {};
  } catch {
    return {};
  }
}

export function saveMemoryStatusMap(map: MemoryStatusMap): void {
  try {
    localStorage.setItem(STORAGE_MEMORY_STATUS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getEffectiveMemoryStatus(
  id: string,
  statusMap: MemoryStatusMap,
  masteredSet?: Set<string>
): MemoryStatus | undefined {
  const mapped = statusMap[id];
  if (mapped) return mapped;
  if (masteredSet?.has(id)) return 'mastered';
  return undefined;
}

export interface MemoryStatusCounts {
  total: number;
  hard: number;
  unmemorized: number;
  unsure: number;
  mastered: number;
  unmarked: number;
}

export function countMemoryStatuses(
  ids: string[],
  statusMap: MemoryStatusMap,
  masteredIds: string[]
): MemoryStatusCounts {
  const masteredSet = new Set(masteredIds);
  const counts: MemoryStatusCounts = {
    total: ids.length,
    hard: 0,
    unmemorized: 0,
    unsure: 0,
    mastered: 0,
    unmarked: 0,
  };
  for (const id of ids) {
    const st = getEffectiveMemoryStatus(id, statusMap, masteredSet);
    if (st) {
      counts[st] += 1;
    } else {
      counts.unmarked += 1;
    }
  }
  return counts;
}

export function matchesMemoryStatusFilter(
  id: string,
  filter: MemoryStatusFilter,
  statusMap: MemoryStatusMap,
  masteredSet: Set<string>
): boolean {
  if (filter === 'all') return true;
  const st = getEffectiveMemoryStatus(id, statusMap, masteredSet);
  if (filter === 'unmarked') return st === undefined;
  return st === filter;
}

export function mergeMemoryStatusMaps(
  localMap: MemoryStatusMap,
  cloudMap: MemoryStatusMap,
  preferCloud: boolean
): MemoryStatusMap {
  const merged: MemoryStatusMap = preferCloud
    ? { ...localMap, ...cloudMap }
    : { ...cloudMap, ...localMap };
  return sanitizeMemoryStatusMap(merged);
}
