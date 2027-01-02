import {
  MEMORY_STATUS_META,
  MEMORY_STATUS_ORDER,
  type MemoryStatus,
  type MemoryStatusCounts,
  type MemoryStatusFilter,
} from '../utils/memoryStatus';

interface MemoryStatusButtonsProps {
  currentStatus?: MemoryStatus;
  onSelect: (status: MemoryStatus) => void;
  compact?: boolean;
}

/**
 * 4 distinct colored mastery status buttons shown below flashcards or compactly on cards.
 */
export function MemoryStatusButtons({
  currentStatus,
  onSelect,
  compact = false,
}: MemoryStatusButtonsProps) {
  return (
    <div
      className={`grid gap-2 ${
        compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
      }`}
      role="group"
      aria-label="Pilih status hafalan"
    >
      {MEMORY_STATUS_ORDER.map((status) => {
        const meta = MEMORY_STATUS_META[status];
        const active = currentStatus === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(status);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${
              compact
                ? 'min-h-[38px] px-2 text-[11px]'
                : 'min-h-[46px] px-2.5 text-xs'
            } ${active ? meta.buttonActive : meta.buttonIdle}`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                active ? 'bg-white/95 ring-1 ring-black/10' : meta.dotColor
              }`}
            />
            <span className="truncate">
              {compact ? meta.shortLabel : meta.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface MemoryStatusSummaryStripProps {
  counts: MemoryStatusCounts;
  activeFilter: MemoryStatusFilter;
  onSelectFilter: (filter: MemoryStatusFilter) => void;
  itemUnitLabel: string;
}

/**
 * Compact summary strip showing counts for all 4 mastery levels. Clicking filters immediately.
 */
export function MemoryStatusSummaryStrip({
  counts,
  activeFilter,
  onSelectFilter,
  itemUnitLabel,
}: MemoryStatusSummaryStripProps) {
  return (
    <div
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      aria-label={`Ringkasan status hafalan ${itemUnitLabel}`}
    >
      {MEMORY_STATUS_ORDER.map((status) => {
        const meta = MEMORY_STATUS_META[status];
        const count = counts[status];
        const active = activeFilter === status;
        return (
          <button
            key={status}
            type="button"
            onClick={() => onSelectFilter(active ? 'all' : status)}
            aria-pressed={active}
            className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${
              active
                ? `${meta.summaryCard} ring-2 ${meta.ringColor}`
                : 'border-[#CFE5F7] bg-white/90 text-[#0F2942] hover:bg-[#F4F9FD] dark:border-slate-700/80 dark:bg-[#131D31]/90 dark:text-slate-100 dark:hover:bg-slate-800/80'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotColor}`}
                />
                <span className="truncate text-[11px] font-semibold">
                  {meta.label}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] text-[#4F6E8C] dark:text-slate-400">
                {active ? 'Filter aktif' : `Filter ${meta.shortLabel.toLowerCase()}`}
              </p>
            </div>
            <span className="shrink-0 text-lg font-bold tabular-nums">
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface MemoryStatusFilterBarProps {
  value: MemoryStatusFilter;
  onChange: (filter: MemoryStatusFilter) => void;
  counts: MemoryStatusCounts;
  itemUnitLabel?: string;
}

/**
 * Horizontal filter selector for Multi-Select chapters, Flashcards, and Quizzes.
 */
export function MemoryStatusFilterBar({
  value,
  onChange,
  counts,
}: MemoryStatusFilterBarProps) {
  const options: {
    id: MemoryStatusFilter;
    label: string;
    count: number;
    dotColor?: string;
  }[] = [
    { id: 'all', label: 'Semua Status', count: counts.total },
    {
      id: 'hard',
      label: MEMORY_STATUS_META.hard.filterLabel,
      count: counts.hard,
      dotColor: MEMORY_STATUS_META.hard.dotColor,
    },
    {
      id: 'unmemorized',
      label: MEMORY_STATUS_META.unmemorized.label,
      count: counts.unmemorized,
      dotColor: MEMORY_STATUS_META.unmemorized.dotColor,
    },
    {
      id: 'unsure',
      label: MEMORY_STATUS_META.unsure.label,
      count: counts.unsure,
      dotColor: MEMORY_STATUS_META.unsure.dotColor,
    },
    {
      id: 'mastered',
      label: MEMORY_STATUS_META.mastered.label,
      count: counts.mastered,
      dotColor: MEMORY_STATUS_META.mastered.dotColor,
    },
  ];

  return (
    <div
      className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
      role="tablist"
      aria-label="Filter berdasarkan status hafalan"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${
              active
                ? 'border-[#0284C7] bg-[#0284C7] text-white shadow-sm'
                : 'border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700/80 dark:bg-[#131D31] dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {opt.dotColor && (
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  active ? 'bg-white/95' : opt.dotColor
                }`}
              />
            )}
            <span>{opt.label}</span>
            <span
              className={`tabular-nums ${
                active ? 'text-sky-100' : 'text-[#4F6E8C] dark:text-slate-400'
              }`}
            >
              ({opt.count})
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface MemoryStatusBadgeProps {
  status?: MemoryStatus;
  showLabel?: boolean;
}

/**
 * Small status indicator dot (plus optional text label) shown on card corners and list rows.
 */
export function MemoryStatusBadge({
  status,
  showLabel = true,
}: MemoryStatusBadgeProps) {
  if (!status) return null;
  const meta = MEMORY_STATUS_META[status];
  return (
    <span
      title={`Status: ${meta.label}`}
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.badgeText}`}
    >
      <span
        aria-hidden="true"
        className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dotColor}`}
      />
      {showLabel && <span className="whitespace-nowrap">{meta.label}</span>}
    </span>
  );
}
