import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Layers,
  Search,
} from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import type { TabId } from '../types';
import { MultiChapterPicker } from './MultiChapterPicker';
import { StudyGoalsCard } from './StudyGoalsCard';
import type {
  GoalPeriod,
  GoalTargets,
  StudyGoalsState,
} from '../utils/studyGoals';

interface MinnaHubViewProps {
  selectedChapter: number;
  selectedChapters: number[];
  onToggleMultiChapter: (chapter: number) => void;
  onSelectAllChapters: () => void;
  onResetChapters: () => void;
  shuffleEnabled: boolean;
  onToggleShuffle: () => void;
  onReshuffle: () => void;
  onOpenChapter: (chapter: number, tab?: TabId) => void;
  onLaunchMultiKotoba: (mode: 'flashcard' | 'quiz') => void;
  masteredIds: string[];
  studyGoals: StudyGoalsState;
  onChangeGoalPeriod: (period: GoalPeriod) => void;
  onUpdateGoalTargets: (period: GoalPeriod, targets: GoalTargets) => void;
}

const CHAPTER_RANGES: { id: string; label: string; min: number; max: number }[] = [
  { id: 'all', label: 'Semua (50)', min: 1, max: 50 },
  { id: '1-10', label: 'Bab 1–10', min: 1, max: 10 },
  { id: '11-20', label: 'Bab 11–20', min: 11, max: 20 },
  { id: '21-30', label: 'Bab 21–30', min: 21, max: 30 },
  { id: '31-40', label: 'Bab 31–40', min: 31, max: 40 },
  { id: '41-50', label: 'Bab 41–50', min: 41, max: 50 },
];

export function MinnaHubView({
  selectedChapter,
  selectedChapters,
  onToggleMultiChapter,
  onSelectAllChapters,
  onResetChapters,
  shuffleEnabled,
  onToggleShuffle,
  onReshuffle,
  onOpenChapter,
  onLaunchMultiKotoba,
  masteredIds,
  studyGoals,
  onChangeGoalPeriod,
  onUpdateGoalTargets,
}: MinnaHubViewProps) {
  const [rangeId, setRangeId] = useState<string>('1-10');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'multi'>('list');

  const chapterOptions = useMemo(
    () =>
      MINNA_CHAPTER_LIST.map((ch) => ({
        chapter: ch.chapter,
        title: ch.title,
        available: ch.available,
        itemCount: MINNA_CHAPTERS[ch.chapter]?.kotoba.length,
      })),
    []
  );

  const totalSelectedItems = useMemo(() => {
    let total = 0;
    for (const chNum of selectedChapters) {
      total += MINNA_CHAPTERS[chNum]?.kotoba.length ?? 0;
    }
    return total;
  }, [selectedChapters]);

  const activeRange =
    CHAPTER_RANGES.find((r) => r.id === rangeId) ?? CHAPTER_RANGES[0];

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MINNA_CHAPTER_LIST.filter((meta) => {
      if (!meta.available) return false;
      const inRange =
        q.length > 0 ||
        (meta.chapter >= activeRange.min && meta.chapter <= activeRange.max);
      if (!inRange) return false;
      if (!q) return true;
      const ch = MINNA_CHAPTERS[meta.chapter];
      return (
        `bab ${meta.chapter}`.includes(q) ||
        String(meta.chapter) === q ||
        meta.title.toLowerCase().includes(q) ||
        (ch?.themeJa.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activeRange, searchQuery]);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Kurikulum Utama · 50 Bab Lengkap
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Minna no Nihongo
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Pilih satu bab untuk belajar Kotoba, Bunpou, Kaiwa, Choukai, dan Dokkai, atau gabungkan beberapa bab untuk Flashcard dan Kuis.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-2xl bg-[#E5F1FA] p-1 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              viewMode === 'list'
                ? 'bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Daftar Bab
          </button>
          <button
            type="button"
            onClick={() => setViewMode('multi')}
            className={`min-h-[40px] whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              viewMode === 'multi'
                ? 'bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Multi-Select Bab
          </button>
        </div>
      </div>

      {/* Daily / Weekly Study Goals Tracker */}
      <StudyGoalsCard
        goals={studyGoals}
        onChangePeriod={onChangeGoalPeriod}
        onUpdateTargets={onUpdateGoalTargets}
      />

      {/* Multi-Select Mode Panel */}
      {viewMode === 'multi' ? (
        <div className="space-y-4">
          <MultiChapterPicker
            label="minna-hub"
            chapters={chapterOptions}
            selectedChapters={selectedChapters}
            onToggleChapter={onToggleMultiChapter}
            onSelectAll={onSelectAllChapters}
            onReset={onResetChapters}
            shuffleEnabled={shuffleEnabled}
            onToggleShuffle={onToggleShuffle}
            onReshuffle={onReshuffle}
            totalSelectedItems={totalSelectedItems}
            itemUnitLabel="kosakata"
          />

          <div className="flex flex-col gap-3 rounded-3xl border border-[#CFE5F7] bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700/70 dark:bg-slate-900/80">
            <div>
              <p className="text-sm font-bold text-[#0F2942] dark:text-slate-100">
                Siap latihan gabungan?
              </p>
              <p className="mt-0.5 text-xs text-[#4F6E8C] tabular-nums dark:text-slate-400">
                {selectedChapters.length > 0
                  ? `${selectedChapters.length} bab dipilih · ${totalSelectedItems} kosakata siap dibuka`
                  : 'Centang minimal satu bab di atas terlebih dahulu.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={selectedChapters.length === 0}
                onClick={() => onLaunchMultiKotoba('flashcard')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-4 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
                Mulai Flashcard
              </button>
              <button
                type="button"
                disabled={selectedChapters.length === 0}
                onClick={() => onLaunchMultiKotoba('quiz')}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Mulai Kuis Kotoba
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Multi-Select Promo Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#CFE5F7] bg-[#EAF4FC]/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-sky-500/30 dark:bg-sky-950/30">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0284C7] dark:bg-slate-900 dark:text-sky-400">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#0F2942] dark:text-slate-100">
                  Ingin gabungkan beberapa bab sekaligus?
                </p>
                <p className="text-xs text-[#4F6E8C] dark:text-slate-300">
                  Gunakan mode Multi-Select Bab untuk Flashcard & Kuis Kotoba lintas bab.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('multi')}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0284C7] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              Buka Multi-Select
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Search & Range Filters */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
              role="tablist"
              aria-label="Filter rentang bab"
            >
              {CHAPTER_RANGES.map((range) => {
                const active = rangeId === range.id && searchQuery.trim() === '';
                return (
                  <button
                    key={range.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSearchQuery('');
                      setRangeId(range.id);
                    }}
                    className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                        : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4F6E8C] dark:text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari bab atau topik..."
                aria-label="Cari bab Minna no Nihongo"
                className="min-h-[40px] w-full rounded-xl border border-[#CFE5F7] bg-white pl-9 pr-3 text-xs text-[#0F2942] placeholder:text-[#6B87A3] focus:border-[#0284C7] focus:outline-none dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
              />
            </div>
          </div>

          {/* Chapter Grid */}
          {filteredChapters.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900/60">
              <p className="text-sm font-bold text-[#0F2942] dark:text-slate-100">
                Bab tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-[#4F6E8C] dark:text-slate-400">
                Coba kata kunci lain seperti nomor bab atau topik tata bahasa.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredChapters.map((meta) => {
                const ch = MINNA_CHAPTERS[meta.chapter];
                if (!ch) return null;
                const isActive = meta.chapter === selectedChapter;
                const masteredInCh = ch.kotoba.filter((k) =>
                  masteredSet.has(k.id)
                ).length;

                return (
                  <button
                    key={meta.chapter}
                    type="button"
                    onClick={() => onOpenChapter(meta.chapter, 'kotoba')}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#0284C7]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:hover:shadow-sky-900/30 ${
                      isActive
                        ? 'border-[#0284C7] bg-[#EAF4FC]/70 dark:border-sky-500/70 dark:bg-sky-950/35'
                        : 'border-[#CFE5F7] bg-white hover:border-[#55AFE6] dark:border-slate-700/70 dark:bg-slate-900/80 dark:hover:border-sky-500/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-[#0284C7] tabular-nums dark:text-sky-400">
                          Bab {meta.chapter}
                          {isActive ? ' · Terakhir dibuka' : ''}
                        </span>
                        <BookOpen
                          className="h-4 w-4 shrink-0 text-[#9ACCF0] transition-colors group-hover:text-[#0284C7] dark:text-slate-600 dark:group-hover:text-sky-400"
                          aria-hidden="true"
                        />
                      </div>

                      <h2 className="mt-1.5 text-sm font-bold leading-snug text-[#0F2942] dark:text-slate-100">
                        {ch.title}
                      </h2>
                      <p className="font-jp mt-1 text-xs text-[#4F6E8C] dark:text-slate-400">
                        {ch.themeJa}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5F1FA] pt-2.5 text-[11px] text-[#4F6E8C] tabular-nums dark:border-slate-800 dark:text-slate-400">
                      <span>
                        {ch.kotoba.length} kotoba · {ch.bunpou.length} pola
                      </span>
                      <span
                        className={`font-semibold ${
                          masteredInCh > 0
                            ? 'text-[#047857] dark:text-emerald-400'
                            : 'text-[#0284C7] dark:text-sky-400'
                        }`}
                      >
                        {masteredInCh > 0
                          ? `Hafal ${masteredInCh}/${ch.kotoba.length}`
                          : 'Buka →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
