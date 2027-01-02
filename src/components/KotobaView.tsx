import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  RotateCw,
  Square,
  Volume2,
} from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import type { KotobaItem, ModuleQuizQuestion } from '../types';
import {
  MEMORY_STATUS_META,
  countMemoryStatuses,
  getEffectiveMemoryStatus,
  matchesMemoryStatusFilter,
  type MemoryStatus,
  type MemoryStatusFilter,
  type MemoryStatusMap,
} from '../utils/memoryStatus';
import {
  MemoryStatusBadge,
  MemoryStatusButtons,
  MemoryStatusFilterBar,
  MemoryStatusSummaryStrip,
} from './MemoryStatusControls';
import { ModuleQuizPanel } from './ModuleQuizPanel';
import { MultiChapterPicker } from './MultiChapterPicker';
import { RubyText } from './RubyText';

interface KotobaViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  selectedChapters?: number[];
  onToggleMultiChapter?: (chapter: number) => void;
  onSelectAllChapters?: () => void;
  onResetChapters?: () => void;
  shuffleEnabled?: boolean;
  shuffleSeed?: number;
  onToggleShuffle?: () => void;
  onReshuffle?: () => void;
  initialQuizMode?: boolean;
  onConsumeInitialQuizMode?: () => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  masteredIds: string[];
  memoryStatusMap?: MemoryStatusMap;
  onSetMemoryStatus?: (id: string, status: MemoryStatus) => void;
  onToggleMastered: (id: string) => void;
  onQuizComplete?: (result: {
    module: 'kotoba';
    label: string;
    score: number;
    correctCount: number;
    total: number;
    chapter?: number;
  }) => void;
}

interface TaggedKotoba extends KotobaItem {
  chapter: number;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildKotobaQuiz(
  items: TaggedKotoba[],
  distractorPool: TaggedKotoba[],
  count: number | 'all',
  shuffleEnabled: boolean,
  seed: number
): ModuleQuizQuestion[] {
  const ordered = shuffleEnabled ? seededShuffle(items, seed) : items;
  const targetCount =
    count === 'all' ? ordered.length : Math.min(count, ordered.length);
  const picked = ordered.slice(0, targetCount);

  return picked.map((target, idx) => {
    const askReading = idx % 2 === 1 && Boolean(target.kanji);
    const others = seededShuffle(
      distractorPool.filter((i) => i.id !== target.id),
      seed + idx * 17 + 3
    );

    if (askReading && target.kanji) {
      const seen = new Set<string>([`${target.kana} (${target.romaji})`]);
      const distractors: TaggedKotoba[] = [];
      for (const candidate of others) {
        const label = `${candidate.kana} (${candidate.romaji})`;
        if (!seen.has(label)) {
          seen.add(label);
          distractors.push(candidate);
        }
        if (distractors.length >= 3) break;
      }
      const optionsRaw = seededShuffle(
        [target, ...distractors],
        seed + idx * 31 + 7
      );
      return {
        id: `kq-${target.id}-${seed}-${idx}`,
        prompt: 'Bagaimana cara baca yang benar untuk kosakata berikut?',
        japaneseText: target.kanji,
        audioText: target.kana,
        chapterLabel: `Bab ${target.chapter}`,
        options: optionsRaw.map((o) => `${o.kana} (${o.romaji})`),
        correctIndex: optionsRaw.findIndex((o) => o.id === target.id),
        explanation: `${target.kanji} dibaca ${target.kana} (${target.romaji}), artinya "${target.meaning}".`,
      };
    }

    const seen = new Set<string>([target.meaning]);
    const distractors: TaggedKotoba[] = [];
    for (const candidate of others) {
      if (!seen.has(candidate.meaning)) {
        seen.add(candidate.meaning);
        distractors.push(candidate);
      }
      if (distractors.length >= 3) break;
    }
    const optionsRaw = seededShuffle(
      [target, ...distractors],
      seed + idx * 37 + 11
    );
    return {
      id: `kq-${target.id}-${seed}-${idx}`,
      prompt: 'Apa arti bahasa Indonesia dari kosakata berikut?',
      japaneseText: target.kanji ?? target.kana,
      japaneseSegments: target.kanji
        ? [{ text: target.kanji, reading: target.kana }]
        : [{ text: target.kana }],
      audioText: target.kana,
      chapterLabel: `Bab ${target.chapter}`,
      options: optionsRaw.map((o) => o.meaning),
      correctIndex: optionsRaw.findIndex((o) => o.id === target.id),
      explanation: `${target.kanji ?? target.kana} (${target.kana}) artinya "${target.meaning}".`,
    };
  });
}

const QUIZ_LENGTH_OPTIONS: { value: number | 'all'; label: string }[] = [
  { value: 5, label: '5 Soal' },
  { value: 10, label: '10 Soal' },
  { value: 15, label: '15 Soal' },
  { value: 'all', label: 'Semua' },
];

export function KotobaView({
  selectedChapter,
  onSelectChapter,
  selectedChapters: selectedChaptersProp,
  onToggleMultiChapter,
  onSelectAllChapters,
  onResetChapters,
  shuffleEnabled: shuffleEnabledProp,
  shuffleSeed: shuffleSeedProp,
  onToggleShuffle: onToggleShuffleProp,
  onReshuffle: onReshuffleProp,
  initialQuizMode = false,
  onConsumeInitialQuizMode,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  masteredIds,
  memoryStatusMap = {},
  onSetMemoryStatus,
  onToggleMastered,
  onQuizComplete,
}: KotobaViewProps) {
  const initialChapter = MINNA_CHAPTERS[selectedChapter] ? selectedChapter : 1;
  const [internalSelectedChapters, setInternalSelectedChapters] = useState<number[]>([
    initialChapter,
  ]);
  const [internalShuffleEnabled, setInternalShuffleEnabled] = useState(false);
  const [internalShuffleSeed, setInternalShuffleSeed] = useState(1);
  const [wordTypeFilter, setWordTypeFilter] = useState<string>('Semua');
  const [statusFilter, setStatusFilter] = useState<MemoryStatusFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [quizMode, setQuizMode] = useState(initialQuizMode);
  const [quizLength, setQuizLength] = useState<number | 'all'>(10);
  const [quizSeed, setQuizSeed] = useState(1);
  const [lastMarkedNote, setLastMarkedNote] = useState<string | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialQuizMode && onConsumeInitialQuizMode) {
      onConsumeInitialQuizMode();
    }
  }, [initialQuizMode, onConsumeInitialQuizMode]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const selectedChapters = selectedChaptersProp ?? internalSelectedChapters;
  const shuffleEnabled = shuffleEnabledProp ?? internalShuffleEnabled;
  const shuffleSeed = shuffleSeedProp ?? internalShuffleSeed;

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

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

  const availableChapterNums = useMemo(
    () => chapterOptions.filter((c) => c.available).map((c) => c.chapter),
    [chapterOptions]
  );

  const combinedItems = useMemo<TaggedKotoba[]>(() => {
    const sorted = [...selectedChapters].sort((a, b) => a - b);
    const list: TaggedKotoba[] = [];
    for (const chNum of sorted) {
      const ch = MINNA_CHAPTERS[chNum];
      if (!ch) continue;
      for (const item of ch.kotoba) {
        list.push({ ...item, chapter: chNum });
      }
    }
    return list;
  }, [selectedChapters]);

  const statusCounts = useMemo(
    () =>
      countMemoryStatuses(
        combinedItems.map((i) => i.id),
        memoryStatusMap,
        masteredIds
      ),
    [combinedItems, memoryStatusMap, masteredIds]
  );

  const wordTypes = useMemo(() => {
    const unique = Array.from(new Set(combinedItems.map((i) => i.wordType)));
    return ['Semua', ...unique];
  }, [combinedItems]);

  const effectiveWordType = wordTypes.includes(wordTypeFilter)
    ? wordTypeFilter
    : 'Semua';

  const filteredItems = useMemo(() => {
    const byType =
      effectiveWordType === 'Semua'
        ? combinedItems
        : combinedItems.filter((item) => item.wordType === effectiveWordType);
    return byType.filter((item) =>
      matchesMemoryStatusFilter(
        item.id,
        statusFilter,
        memoryStatusMap,
        masteredSet
      )
    );
  }, [combinedItems, effectiveWordType, statusFilter, memoryStatusMap, masteredSet]);

  const deck = useMemo(
    () => (shuffleEnabled ? seededShuffle(filteredItems, shuffleSeed) : filteredItems),
    [filteredItems, shuffleEnabled, shuffleSeed]
  );

  const quizQuestions = useMemo(() => {
    if (!quizMode || filteredItems.length === 0) return [];
    // Use combinedItems as distractorPool so filtered quizzes with 1-3 items still have 4 options
    return buildKotobaQuiz(
      filteredItems,
      combinedItems.length >= 4 ? combinedItems : filteredItems,
      quizLength,
      shuffleEnabled,
      quizSeed
    );
  }, [quizMode, filteredItems, combinedItems, quizLength, shuffleEnabled, quizSeed]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const currentCard = deck[safeIndex];
  const currentStatus = currentCard
    ? getEffectiveMemoryStatus(currentCard.id, memoryStatusMap, masteredSet)
    : undefined;

  const totalSelectedItems = combinedItems.length;
  const progressPct =
    totalSelectedItems > 0
      ? Math.round((statusCounts.mastered / totalSelectedItems) * 100)
      : 0;

  const handleToggleChapter = (ch: number) => {
    onStopAudio();
    if (onToggleMultiChapter) {
      onToggleMultiChapter(ch);
    } else {
      setInternalSelectedChapters((prev) => {
        const next = prev.includes(ch)
          ? prev.filter((item) => item !== ch)
          : [...prev, ch].sort((a, b) => a - b);
        if (next.length > 0) {
          onSelectChapter(next[0]);
        }
        return next;
      });
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleSelectAll = () => {
    onStopAudio();
    if (onSelectAllChapters) {
      onSelectAllChapters();
    } else {
      setInternalSelectedChapters(availableChapterNums);
      if (availableChapterNums.length > 0) {
        onSelectChapter(availableChapterNums[0]);
      }
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleReset = () => {
    onStopAudio();
    if (onResetChapters) {
      onResetChapters();
    } else {
      setInternalSelectedChapters([]);
    }
    setCurrentIndex(0);
    setIsFlipped(false);
    setQuizMode(false);
  };

  const handleToggleShuffle = () => {
    onStopAudio();
    if (onToggleShuffleProp) {
      onToggleShuffleProp();
    } else {
      setInternalShuffleEnabled((prev) => {
        const next = !prev;
        if (next) {
          setInternalShuffleSeed((s) => s + 1);
        }
        return next;
      });
    }
    setQuizSeed((s) => s + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleReshuffle = () => {
    onStopAudio();
    if (onReshuffleProp) {
      onReshuffleProp();
    } else {
      setInternalShuffleSeed((s) => s + 1);
    }
    setQuizSeed((s) => s + 1);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleStartQuiz = () => {
    if (filteredItems.length === 0) return;
    onStopAudio();
    setQuizSeed((s) => s + 1);
    setQuizMode(true);
  };

  const handleMarkStatusAndAdvance = (status: MemoryStatus) => {
    if (!currentCard) return;
    const cardLabel = currentCard.kanji ?? currentCard.kana;
    if (onSetMemoryStatus) {
      onSetMemoryStatus(currentCard.id, status);
    } else if (status === 'mastered') {
      onToggleMastered(currentCard.id);
    }

    setLastMarkedNote(`"${cardLabel}" ditandai ${MEMORY_STATUS_META[status].label}`);

    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    setIsFlipped(false);

    // Auto-advance cleanly after saving status
    const nextLength =
      statusFilter === 'all' || statusFilter === status
        ? deck.length
        : Math.max(0, deck.length - 1);

    advanceTimerRef.current = window.setTimeout(() => {
      if (statusFilter === 'all' || statusFilter === status) {
        if (deck.length > 1) {
          setCurrentIndex((prev) => (prev >= deck.length - 1 ? 0 : prev + 1));
        }
      } else {
        setCurrentIndex((prev) => (nextLength > 0 ? Math.min(prev, nextLength - 1) : 0));
      }
    }, 180);
  };

  const selectedLabel = useMemo(() => {
    const sorted = [...selectedChapters].sort((a, b) => a - b);
    if (sorted.length === 0) return 'Belum ada bab';
    if (
      sorted.length === availableChapterNums.length &&
      availableChapterNums.length > 1
    ) {
      return `Semua Bab (${sorted.length} bab)`;
    }
    return sorted.map((n) => `Bab ${n}`).join(', ');
  }, [selectedChapters, availableChapterNums.length]);

  const wordAudioId = currentCard ? `kotoba-word-${currentCard.id}` : '';
  const exampleAudioId = currentCard ? `kotoba-ex-${currentCard.id}` : '';
  const isWordPlaying = activeAudioId === wordAudioId;
  const isExamplePlaying = activeAudioId === exampleAudioId;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-300">
            Minna no Nihongo · Bab 1–50
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-3xl">
            Kotoba
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-300">
            Tandai status hafalan di bawah kartu, saring kosakata sulit dari multi-bab, dan latih dengan kuis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFurigana}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              showFurigana
                ? 'border-[#CFE5F7] bg-[#E5F1FA] text-[#0369A1] dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-300'
                : 'border-[#CFE5F7] bg-white text-[#4F6E8C] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-300'
            }`}
          >
            {showFurigana ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
            Hiragana
          </button>

          {combinedItems.length > 0 && (
            <button
              type="button"
              disabled={!quizMode && filteredItems.length === 0}
              onClick={() => (quizMode ? setQuizMode(false) : handleStartQuiz())}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-50"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {quizMode ? 'Kembali ke Flashcard' : 'Kuis Kotoba'}
            </button>
          )}
        </div>
      </div>

      {/* Top Mastery Status Summary Strip */}
      {combinedItems.length > 0 && (
        <MemoryStatusSummaryStrip
          counts={statusCounts}
          activeFilter={statusFilter}
          onSelectFilter={(next) => {
            setStatusFilter(next);
            setCurrentIndex(0);
            setIsFlipped(false);
            setQuizSeed((s) => s + 1);
          }}
          itemUnitLabel="kosakata"
        />
      )}

      {/* Multi-Select Chapter Picker */}
      <MultiChapterPicker
        label="kotoba"
        chapters={chapterOptions}
        selectedChapters={selectedChapters}
        onToggleChapter={handleToggleChapter}
        onSelectAll={handleSelectAll}
        onReset={handleReset}
        shuffleEnabled={shuffleEnabled}
        onToggleShuffle={handleToggleShuffle}
        onReshuffle={handleReshuffle}
        totalSelectedItems={totalSelectedItems}
        itemUnitLabel="kosakata"
      />

      {/* Memory Status Filter Bar */}
      {combinedItems.length > 0 && (
        <MemoryStatusFilterBar
          value={statusFilter}
          onChange={(next) => {
            setStatusFilter(next);
            setCurrentIndex(0);
            setIsFlipped(false);
            setQuizSeed((s) => s + 1);
          }}
          counts={statusCounts}
          itemUnitLabel="kosakata"
        />
      )}

      {combinedItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#131D31]">
          <p className="text-base font-bold text-[#0F2942] dark:text-white">
            Belum ada bab yang dipilih
          </p>
          <p className="mt-1.5 text-sm text-[#4F6E8C] dark:text-slate-300">
            Centang minimal satu bab di atas untuk mulai membuka flashcard atau kuis kosakata.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleSelectAll}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white hover:bg-[#0369A1]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Pilih Semua Bab
            </button>
            <button
              type="button"
              onClick={() => handleToggleChapter(1)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
            >
              Buka Bab 1
            </button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#131D31]">
          <p className="text-base font-bold text-[#0F2942] dark:text-white">
            Tidak ada kosakata dengan status ini
          </p>
          <p className="mt-1.5 text-sm text-[#4F6E8C] dark:text-slate-300">
            Belum ada kata yang ditandai{' '}
            <strong className="text-[#0F2942] dark:text-white">
              {statusFilter !== 'all' && statusFilter !== 'unmarked'
                ? MEMORY_STATUS_META[statusFilter].label
                : 'sesuai filter'}
            </strong>{' '}
            pada bab yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setWordTypeFilter('Semua');
            }}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#0284C7] px-5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            Tampilkan Semua Status
          </button>
        </div>
      ) : quizMode ? (
        <div className="space-y-4">
          {/* Quiz Length Control */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE5F7] bg-white px-4 py-3 dark:border-slate-700/80 dark:bg-[#131D31]">
            <p className="text-xs font-medium text-[#4F6E8C] dark:text-slate-300">
              Cakupan:{' '}
              <strong className="text-[#0F2942] dark:text-white">
                {selectedLabel}
              </strong>
              {statusFilter !== 'all' && statusFilter !== 'unmarked'
                ? ` · ${MEMORY_STATUS_META[statusFilter].label}`
                : ''}
              {effectiveWordType !== 'Semua' ? ` · ${effectiveWordType}` : ''}
              {shuffleEnabled ? ' · Urutan diacak' : ' · Urutan bab'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUIZ_LENGTH_OPTIONS.map((opt) => {
                const active = quizLength === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => {
                      onStopAudio();
                      setQuizLength(opt.value);
                      setQuizSeed((s) => s + 1);
                    }}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0284C7] text-white'
                        : 'border border-[#CFE5F7] bg-[#F8FBFE] text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <ModuleQuizPanel
            title={`Kuis Kotoba · ${selectedLabel}`}
            subtitle="Tebak arti dan cara baca dari gabungan kosakata bab yang dipilih."
            questions={quizQuestions}
            showFurigana={showFurigana}
            activeAudioId={activeAudioId}
            onSpeak={onSpeak}
            onStopAudio={onStopAudio}
            onBack={() => setQuizMode(false)}
            onRestart={() => setQuizSeed((s) => s + 1)}
            onQuizComplete={
              onQuizComplete
                ? (res) =>
                    onQuizComplete({
                      module: 'kotoba',
                      label: `Kotoba · ${selectedLabel}`,
                      score: res.score,
                      correctCount: res.correctCount,
                      total: res.total,
                      chapter:
                        selectedChapters.length === 1
                          ? selectedChapters[0]
                          : undefined,
                    })
                : undefined
            }
            backLabel="Kembali ke Flashcard"
          />
        </div>
      ) : (
        <>
          {/* Filter by word type + mastery progress */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
              role="tablist"
              aria-label="Filter jenis kata"
            >
              {wordTypes.map((type) => {
                const active = effectiveWordType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setWordTypeFilter(type);
                      setCurrentIndex(0);
                      setIsFlipped(false);
                    }}
                    className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#0284C7] text-white'
                        : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-3 text-xs text-[#4F6E8C] tabular-nums dark:text-slate-300">
              <span>
                Hafal:{' '}
                <strong className="font-semibold text-[#0F2942] dark:text-white">
                  {statusCounts.mastered}/{totalSelectedItems}
                </strong>
              </span>
              <div
                className="h-2 w-24 overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-800"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* 3D Flip Flashcard */}
            <div className="space-y-4 lg:col-span-7">
              {currentCard && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6E8C] tabular-nums dark:text-slate-300">
                    <span>
                      Bab {currentCard.chapter} · Kartu {safeIndex + 1} dari{' '}
                      {deck.length} · {currentCard.wordType}
                    </span>
                    <span className="text-[11px] font-medium text-[#0284C7] dark:text-sky-300">
                      {lastMarkedNote ?? (shuffleEnabled ? 'Urutan acak aktif' : 'Urutan bab')}
                    </span>
                  </div>

                  <div className="perspective-1200">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setIsFlipped((prev) => !prev)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsFlipped((prev) => !prev);
                        }
                      }}
                      className={`card-flip-inner relative grid h-auto min-h-[320px] w-full cursor-pointer rounded-3xl transform-style-preserve-3d focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0284C7] sm:min-h-[350px] ${
                        isFlipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* FRONT */}
                      <div
                        className={`backface-hidden col-start-1 row-start-1 flex h-full min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/80 bg-white/65 p-5 shadow-lg shadow-sky-900/5 backdrop-blur-xl sm:min-h-[350px] sm:p-7 dark:border-slate-700/80 dark:bg-[#131D31] dark:shadow-slate-950/60 ${
                          isFlipped ? 'pointer-events-none' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-400">
                              Bab {currentCard.chapter} ·{' '}
                              {currentCard.kanji ? 'Kanji & Kana' : 'Kana'}
                            </span>
                            <MemoryStatusBadge status={currentStatus} />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              isWordPlaying
                                ? onStopAudio()
                                : onSpeak(currentCard.kana, wordAudioId);
                            }}
                            aria-label={`Putar audio ${currentCard.kana}`}
                            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                              isWordPlaying
                                ? 'bg-[#0284C7] text-white'
                                : 'border border-white/80 bg-sky-100/80 text-sky-900 hover:bg-sky-200/80 dark:border-transparent dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
                            }`}
                          >
                            {isWordPlaying ? (
                              <Square
                                className="h-3.5 w-3.5 fill-current"
                                aria-hidden="true"
                              />
                            ) : (
                              <Volume2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            {isWordPlaying ? 'Hentikan' : 'Dengar'}
                          </button>
                        </div>

                        <div className="my-auto min-w-0 py-6 text-center">
                          {currentCard.kanji ? (
                            <>
                              {showFurigana && (
                                <p className="font-jp mb-1.5 max-w-full break-words text-base font-medium text-[#0369A1] [overflow-wrap:anywhere] sm:text-lg dark:text-sky-300">
                                  {currentCard.kana}
                                </p>
                              )}
                              <p
                                className={`font-jp max-w-full break-words font-bold leading-snug tracking-wide text-sky-950 [overflow-wrap:anywhere] dark:text-white ${
                                  currentCard.kanji.length >= 8
                                    ? 'text-xl sm:text-2xl'
                                    : 'text-3xl sm:text-4xl'
                                }`}
                              >
                                {currentCard.kanji}
                              </p>
                            </>
                          ) : (
                            <p
                              className={`font-jp max-w-full break-words font-bold leading-snug tracking-wide text-sky-950 [overflow-wrap:anywhere] dark:text-white ${
                                currentCard.kana.length >= 8
                                  ? 'text-xl sm:text-2xl'
                                  : 'text-2xl sm:text-4xl'
                              }`}
                            >
                              {currentCard.kana}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-center gap-2 border-t border-sky-900/10 pt-3.5 text-center text-xs font-medium text-slate-600 dark:border-slate-700/70 dark:text-slate-400">
                          <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Ketuk kartu untuk membalik &amp; melihat arti</span>
                        </div>
                      </div>

                      {/* BACK */}
                      <div
                        className={`backface-hidden rotate-y-180 col-start-1 row-start-1 flex h-full min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/85 bg-gradient-to-br from-sky-100/75 via-white/70 to-blue-50/70 p-5 shadow-lg shadow-sky-900/8 backdrop-blur-xl sm:min-h-[350px] sm:p-7 dark:border-sky-500/40 dark:bg-none dark:bg-[#16223D] dark:shadow-slate-950/70 ${
                          !isFlipped ? 'pointer-events-none' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-sky-900 dark:text-sky-300">
                              Bab {currentCard.chapter} · Arti &amp; Contoh
                            </span>
                            <MemoryStatusBadge status={currentStatus} />
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              isWordPlaying
                                ? onStopAudio()
                                : onSpeak(currentCard.kana, wordAudioId);
                            }}
                            aria-label={`Putar pelafalan ${currentCard.kana}`}
                            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                              isWordPlaying
                                ? 'bg-[#0369A1] text-white'
                                : 'border border-white/80 bg-white/80 text-sky-900 hover:bg-white dark:border-transparent dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isWordPlaying ? (
                              <Square
                                className="h-3.5 w-3.5 fill-current"
                                aria-hidden="true"
                              />
                            ) : (
                              <Volume2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            {isWordPlaying ? 'Hentikan' : 'Dengar'}
                          </button>
                        </div>

                        <div className="my-auto min-w-0 space-y-3 py-4 text-center">
                          <div className="min-w-0">
                            {currentCard.kanji && showFurigana && (
                              <p className="font-jp max-w-full break-words text-sm font-medium text-[#0369A1] [overflow-wrap:anywhere] sm:text-base dark:text-sky-300">
                                {currentCard.kana}
                              </p>
                            )}
                            <p className="font-jp max-w-full break-words text-xl font-bold leading-snug text-sky-950 [overflow-wrap:anywhere] sm:text-2xl dark:text-white">
                              {currentCard.kanji ?? currentCard.kana}
                            </p>
                            <p className="mt-1 max-w-full break-words text-xs font-medium text-slate-600 dark:text-slate-300">
                              {currentCard.romaji}
                            </p>
                          </div>

                          <p className="max-w-full break-words text-base font-bold text-slate-800 sm:text-xl dark:text-white">
                            {currentCard.meaning}
                          </p>

                          <div className="mx-auto mt-3 w-full max-w-md overflow-hidden rounded-2xl border border-white/80 bg-white/75 px-4 py-3 text-left shadow-sm shadow-sky-900/5 dark:border-slate-700/70 dark:bg-slate-900/75 dark:shadow-none">
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="font-jp break-words text-sm leading-loose text-sky-950 [overflow-wrap:anywhere] sm:text-base dark:text-slate-100">
                                  <RubyText
                                    segments={currentCard.exampleSegments}
                                    showFurigana={showFurigana}
                                  />
                                </p>
                                <p className="break-words text-xs leading-relaxed text-slate-700 dark:text-slate-400">
                                  {currentCard.exampleId}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  isExamplePlaying
                                    ? onStopAudio()
                                    : onSpeak(
                                        currentCard.exampleJa,
                                        exampleAudioId,
                                        0.9
                                      );
                                }}
                                aria-label="Putar contoh kalimat"
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                  isExamplePlaying
                                    ? 'bg-[#0284C7] text-white'
                                    : 'bg-sky-100/90 text-sky-900 hover:bg-sky-200/80 dark:bg-sky-500/20 dark:text-sky-300'
                                }`}
                              >
                                {isExamplePlaying ? (
                                  <Square
                                    className="h-3.5 w-3.5 fill-current"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-center gap-2 border-t border-sky-900/10 pt-3.5 text-center text-xs font-medium text-sky-900 dark:border-sky-500/20 dark:text-sky-300">
                          <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Ketuk kartu untuk kembali ke depan</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4-Level Memory Status Buttons */}
                  <div className="mt-2 space-y-2.5 rounded-2xl border border-white/80 bg-white/65 p-4 shadow-lg shadow-sky-900/5 backdrop-blur-xl dark:border-slate-700/80 dark:bg-[#131D31] dark:shadow-none">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-400">
                      Tandai tingkat penguasaan (otomatis lanjut ke kartu berikutnya):
                    </p>
                    <MemoryStatusButtons
                      currentStatus={currentStatus}
                      onSelect={handleMarkStatusAndAdvance}
                    />
                  </div>

                  {/* Prev / Next Navigation */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setCurrentIndex((prev) =>
                          prev <= 0 ? deck.length - 1 : prev - 1
                        );
                      }}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Sebelumnya</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setCurrentIndex((prev) =>
                          prev >= deck.length - 1 ? 0 : prev + 1
                        );
                      }}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Word list */}
            <div className="rounded-3xl border border-[#CFE5F7] bg-white p-4 dark:border-slate-700/80 dark:bg-[#131D31] sm:p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold text-[#0F2942] dark:text-white">
                  Daftar Kosakata ({deck.length})
                </h2>
                <span className="text-xs text-[#4F6E8C] dark:text-slate-400">
                  {selectedChapters.length > 1
                    ? `${selectedChapters.length} bab gabungan`
                    : selectedLabel}
                </span>
              </div>
              <ul className="max-h-[480px] divide-y divide-[#EAF4FC] overflow-y-auto pr-1 dark:divide-slate-800">
                {deck.map((item, idx) => {
                  const selected = idx === safeIndex;
                  const itemStatus = getEffectiveMemoryStatus(
                    item.id,
                    memoryStatusMap,
                    masteredSet
                  );
                  const listAudioId = `kotoba-list-${item.id}`;
                  const playing = activeAudioId === listAudioId;

                  return (
                    <li key={item.id} className="flex items-center gap-2 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          setIsFlipped(false);
                        }}
                        className={`flex min-h-[52px] flex-1 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                          selected
                            ? 'bg-[#EAF4FC] text-[#0F2942] dark:bg-sky-500/20 dark:text-white'
                            : 'text-[#0F2942] hover:bg-[#F4F9FD] dark:text-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-jp text-base font-bold">
                              {item.kanji ?? item.kana}
                            </span>
                            {item.kanji && showFurigana && (
                              <span className="font-jp text-xs text-[#0284C7] dark:text-sky-300">
                                {item.kana}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#4F6E8C] dark:text-slate-400">
                            {selectedChapters.length > 1
                              ? `Bab ${item.chapter} · ${item.meaning}`
                              : item.meaning}
                          </p>
                        </div>
                        {itemStatus && (
                          <MemoryStatusBadge status={itemStatus} showLabel={false} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          playing
                            ? onStopAudio()
                            : onSpeak(item.kana, listAudioId)
                        }
                        aria-label={`Dengar ${item.kana}`}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                          playing
                            ? 'bg-[#0284C7] text-white'
                            : 'text-[#0284C7] hover:bg-[#EAF4FC] dark:text-sky-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {playing ? (
                          <Square
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
