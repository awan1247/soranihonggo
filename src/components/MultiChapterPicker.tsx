import { useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Shuffle,
} from 'lucide-react';

export interface MultiChapterOption {
  chapter: number;
  title: string;
  available: boolean;
  itemCount?: number;
}

interface MultiChapterPickerProps {
  label: string;
  chapters: MultiChapterOption[];
  selectedChapters: number[];
  onToggleChapter: (chapter: number) => void;
  onSelectAll: () => void;
  onReset: () => void;
  shuffleEnabled: boolean;
  onToggleShuffle: () => void;
  onReshuffle?: () => void;
  accentColor?: 'blue' | 'merah' | 'hijau';
  totalSelectedItems?: number;
  itemUnitLabel?: string;
}

export function MultiChapterPicker({
  label,
  chapters,
  selectedChapters,
  onToggleChapter,
  onSelectAll,
  onReset,
  shuffleEnabled,
  onToggleShuffle,
  onReshuffle,
  accentColor = 'blue',
  totalSelectedItems,
  itemUnitLabel = 'item',
}: MultiChapterPickerProps) {
  const [showUpcoming, setShowUpcoming] = useState(false);

  const availableChapters = chapters.filter((ch) => ch.available);
  const upcomingChapters = chapters.filter((ch) => !ch.available);

  const allAvailableSelected =
    availableChapters.length > 0 &&
    availableChapters.every((ch) => selectedChapters.includes(ch.chapter));

  const accentClasses =
    accentColor === 'merah'
      ? {
          activeChip:
            'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/70 dark:bg-rose-950/40 dark:text-rose-200',
          activeCheck: 'bg-[#DC2626] text-white dark:bg-rose-500',
          toggleOn: 'bg-[#DC2626] dark:bg-rose-500',
          badgeText: 'text-[#B91C1C] dark:text-rose-300',
        }
      : accentColor === 'hijau'
        ? {
            activeChip:
              'border-[#059669] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/70 dark:bg-emerald-950/40 dark:text-emerald-200',
            activeCheck: 'bg-[#059669] text-white dark:bg-emerald-500',
            toggleOn: 'bg-[#059669] dark:bg-emerald-500',
            badgeText: 'text-[#047857] dark:text-emerald-300',
          }
        : {
            activeChip:
              'border-[#0284C7] bg-[#EAF4FC] text-[#0369A1] dark:border-sky-500/70 dark:bg-sky-950/40 dark:text-sky-200',
            activeCheck: 'bg-[#0284C7] text-white dark:bg-sky-500',
            toggleOn: 'bg-[#0284C7] dark:bg-sky-500',
            badgeText: 'text-[#0284C7] dark:text-sky-300',
          };

  const sortedSelected = [...selectedChapters].sort((a, b) => a - b);
  const selectedSummary =
    sortedSelected.length === 0
      ? 'Belum ada bab dipilih'
      : sortedSelected.length === availableChapters.length &&
          availableChapters.length > 0
        ? `Semua bab tersedia (${sortedSelected.length} bab)`
        : sortedSelected.map((n) => `Bab ${n}`).join(', ');

  return (
    <section
      aria-label={`Pemilihan multi-bab ${label}`}
      className="rounded-3xl border border-[#CFE5F7] bg-white p-4 shadow-sm shadow-[#0284C7]/5 transition-colors sm:p-5 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none"
    >
      {/* Top Row: Summary + Quick Actions + Shuffle Switch */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="text-sm font-bold text-[#0F2942] dark:text-slate-100">
              Pilih Bab ({sortedSelected.length})
            </h2>
            {typeof totalSelectedItems === 'number' && (
              <span className={`text-xs font-semibold tabular-nums ${accentClasses.badgeText}`}>
                · {totalSelectedItems} {itemUnitLabel}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-[#4F6E8C] dark:text-slate-400">
            {selectedSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSelectAll}
            disabled={availableChapters.length === 0 || allAvailableSelected}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/80 dark:text-sky-300 dark:hover:bg-slate-800"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Pilih Semua Bab
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={selectedChapters.length === 0}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#4F6E8C] transition-colors hover:bg-[#F4F9FD] hover:text-[#0F2942] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Pilihan
          </button>

          {/* Shuffle Toggle Switch */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              role="switch"
              aria-checked={shuffleEnabled}
              onClick={onToggleShuffle}
              className="inline-flex min-h-[38px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#0F2942] transition-colors hover:bg-[#F4F9FD] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Shuffle
                className={`h-3.5 w-3.5 ${
                  shuffleEnabled ? accentClasses.badgeText : 'text-[#4F6E8C] dark:text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span>Acak Urutan Kartu</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  shuffleEnabled ? accentClasses.toggleOn : 'bg-[#CBD5E1] dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    shuffleEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </span>
            </button>

            {shuffleEnabled && onReshuffle && (
              <button
                type="button"
                onClick={onReshuffle}
                title="Acak ulang urutan"
                aria-label="Acak ulang urutan kartu"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#CFE5F7] bg-[#EAF4FC] text-[#0369A1] transition-colors hover:bg-[#D2E8F8] dark:border-sky-500/40 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/50"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Chapter Checkbox Chips */}
      {availableChapters.length > 0 ? (
        <div className="mt-3.5 flex flex-wrap gap-2" role="group" aria-label="Daftar bab tersedia">
          {availableChapters.map((ch) => {
            const checked = selectedChapters.includes(ch.chapter);
            return (
              <button
                key={ch.chapter}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleChapter(ch.chapter)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  checked
                    ? accentClasses.activeChip
                    : 'border-[#DCECF8] bg-[#F8FBFE] text-[#294B6A] hover:border-[#9ACCF0] hover:bg-[#EAF4FC] dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    checked
                      ? `border-transparent ${accentClasses.activeCheck}`
                      : 'border-[#9ACCF0] bg-white dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span className="whitespace-nowrap">Bab {ch.chapter}</span>
                <span className="hidden max-w-[160px] truncate font-normal opacity-80 sm:inline">
                  {ch.title}
                </span>
                {typeof ch.itemCount === 'number' && (
                  <span className="tabular-nums opacity-70">({ch.itemCount})</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 rounded-xl bg-[#F4F9FD] px-3.5 py-2.5 text-xs text-[#4F6E8C] dark:bg-slate-800/60 dark:text-slate-400">
          Belum ada bab yang terisi untuk bagian ini.
        </p>
      )}

      {/* Optional Collapsible Empty Slots */}
      {upcomingChapters.length > 0 && (
        <div className="mt-3 border-t border-[#EAF4FC] pt-2.5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowUpcoming((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4F6E8C] transition-colors hover:text-[#0369A1] dark:text-slate-400 dark:hover:text-sky-300"
          >
            {showUpcoming ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {showUpcoming ? 'Sembunyikan' : 'Lihat'} {upcomingChapters.length} slot bab berikutnya (belum diisi)
            </span>
          </button>

          {showUpcoming && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {upcomingChapters.map((ch) => (
                <span
                  key={ch.chapter}
                  title="Materi bab ini segera ditambahkan"
                  className="inline-flex min-h-[32px] items-center rounded-lg border border-dashed border-[#DCECF8] bg-[#F8FBFE] px-2.5 text-[11px] font-medium text-[#8BA3B8] tabular-nums dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500"
                >
                  Bab {ch.chapter}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
