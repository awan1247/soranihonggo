import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  Languages,
  Layers,
  PenTool,
  RotateCw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  KANJI_CHAPTERS_BY_VOLUME,
  KANJI_VOLUME_META,
  getKanjiChapterList,
} from '../data/basicKanji';
import type { KanjiEntry, KanjiVolume, ModuleQuizQuestion } from '../types';
import {
  MEMORY_STATUS_META,
  countMemoryStatuses,
  getEffectiveMemoryStatus,
  matchesMemoryStatusFilter,
  type MemoryStatus,
  type MemoryStatusFilter,
  type MemoryStatusMap,
} from '../utils/memoryStatus';
import { KanjiCanvas } from './KanjiCanvas';
import { KanjiWritingQuiz } from './KanjiWritingQuiz';
import {
  MemoryStatusBadge,
  MemoryStatusButtons,
  MemoryStatusFilterBar,
  MemoryStatusSummaryStrip,
} from './MemoryStatusControls';
import { ModuleQuizPanel } from './ModuleQuizPanel';
import { MultiChapterPicker } from './MultiChapterPicker';
import { RubyText } from './RubyText';

interface KanjiViewProps {
  volume?: KanjiVolume;
  onVolumeChange?: (volume: KanjiVolume) => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  masteredIds?: string[];
  memoryStatusMap?: MemoryStatusMap;
  onSetMemoryStatus?: (id: string, status: MemoryStatus) => void;
  onQuizComplete?: (result: {
    module: 'kanji';
    label: string;
    score: number;
    correctCount: number;
    total: number;
    chapter?: number;
  }) => void;
}

type KanjiQuizMode = 'reading' | 'character' | 'meaning_hidden' | 'writing';

interface TaggedKanji extends KanjiEntry {
  chapter: number;
  chapterTitle: string;
}

interface MeaningPoolItem {
  id: string;
  isCompound: boolean;
  chapter: number;
  text: string;
  segments: { text: string; reading?: string }[];
  meaning: string;
  audioText: string;
  furiganaHint?: string;
  explanation: string;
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

function pickUniqueOptions<T>(
  target: T,
  pool: T[],
  getLabel: (item: T) => string,
  seed: number
): { options: string[]; correctIndex: number } {
  const targetLabel = getLabel(target);
  const seen = new Set<string>([targetLabel]);
  const distractors: T[] = [];
  const shuffledPool = seededShuffle(pool, seed);
  for (const candidate of shuffledPool) {
    const label = getLabel(candidate);
    if (!seen.has(label)) {
      seen.add(label);
      distractors.push(candidate);
    }
    if (distractors.length >= 3) break;
  }
  const combined = seededShuffle([target, ...distractors], seed + 97);
  return {
    options: combined.map(getLabel),
    correctIndex: combined.findIndex((x) => getLabel(x) === targetLabel),
  };
}

function buildKanjiQuizByMode(
  entries: TaggedKanji[],
  distractorEntries: TaggedKanji[],
  mode: KanjiQuizMode,
  count: number | 'all',
  shuffleEnabled: boolean,
  seed: number
): ModuleQuizQuestion[] {
  if (entries.length === 0 || mode === 'writing') return [];
  const dPool = distractorEntries.length >= 4 ? distractorEntries : entries;

  if (mode === 'reading') {
    const ordered = shuffleEnabled ? seededShuffle(entries, seed) : entries;
    const targetCount =
      count === 'all' ? ordered.length : Math.min(count, ordered.length);
    const picked = ordered.slice(0, targetCount);

    return picked.map((target, idx) => {
      const { options, correctIndex } = pickUniqueOptions(
        target,
        dPool,
        (o) => `${o.onyomi[0] ?? '-'} / ${o.kunyomi[0] ?? '-'}`,
        seed + idx * 19 + 5
      );
      return {
        id: `kr-${target.id}-${seed}-${idx}`,
        prompt:
          'Manakah cara baca Onyomi / Kunyomi yang benar untuk kanji berikut?',
        japaneseText: target.character,
        displayLarge: true,
        chapterLabel: `Bab ${target.chapter}`,
        options,
        correctIndex,
        explanation: `${target.character} (${target.meaning}) dibaca Onyomi: ${target.onyomi.join('・')} dan Kunyomi: ${target.kunyomi.join('・')}.`,
      };
    });
  }

  if (mode === 'character') {
    const ordered = shuffleEnabled ? seededShuffle(entries, seed) : entries;
    const targetCount =
      count === 'all' ? ordered.length : Math.min(count, ordered.length);
    const picked = ordered.slice(0, targetCount);

    return picked.map((target, idx) => {
      const { options, correctIndex } = pickUniqueOptions(
        target,
        dPool,
        (o) => o.character,
        seed + idx * 23 + 11
      );
      return {
        id: `kc-${target.id}-${seed}-${idx}`,
        prompt: `Manakah karakter Kanji untuk arti "${target.meaning}"?`,
        audioText: target.kunyomi[0] ?? target.onyomi[0],
        chapterLabel: `Bab ${target.chapter}`,
        options,
        correctIndex,
        explanation: `"${target.meaning}" ditulis dengan kanji ${target.character} (Onyomi: ${target.onyomi.join('・')}, Kunyomi: ${target.kunyomi.join('・')}).`,
      };
    });
  }

  // Mode 3: Tebak Arti (Furigana tersembunyi default + tombol View/Hide di atas Kanji)
  const buildPool = (list: TaggedKanji[]): MeaningPoolItem[] => {
    const out: MeaningPoolItem[] = [];
    for (const entry of list) {
      const primaryReading = entry.kunyomi[0] ?? entry.onyomi[0] ?? '';
      out.push({
        id: `char-${entry.id}`,
        isCompound: false,
        chapter: entry.chapter,
        text: entry.character,
        segments: [{ text: entry.character, reading: primaryReading }],
        meaning: entry.meaning,
        audioText: primaryReading || entry.character,
        furiganaHint: `Onyomi: ${entry.onyomi.join('・') || '-'} · Kunyomi: ${entry.kunyomi.join('・') || '-'}`,
        explanation: `${entry.character} berarti "${entry.meaning}". Onyomi: ${entry.onyomi.join('・')}, Kunyomi: ${entry.kunyomi.join('・')}.`,
      });
      for (const comp of entry.compounds) {
        if (comp.word === entry.character) continue;
        out.push({
          id: `comp-${entry.id}-${comp.word}`,
          isCompound: true,
          chapter: entry.chapter,
          text: comp.word,
          segments: comp.segments,
          meaning: comp.meaning,
          audioText: comp.reading,
          furiganaHint: `Cara baca: ${comp.reading}`,
          explanation: `${comp.word} (${comp.reading}) berarti "${comp.meaning}".`,
        });
      }
    }
    return out;
  };

  const pool = buildPool(entries);
  const distractorPool = buildPool(dPool);
  const orderedPool = shuffleEnabled ? seededShuffle(pool, seed) : pool;
  const targetCount =
    count === 'all' ? orderedPool.length : Math.min(count, orderedPool.length);
  const picked = orderedPool.slice(0, targetCount);

  return picked.map((target, idx) => {
    const { options, correctIndex } = pickUniqueOptions(
      target,
      distractorPool,
      (o) => o.meaning,
      seed + idx * 29 + 13
    );
    return {
      id: `km-${target.id}-${seed}-${idx}`,
      prompt: target.isCompound
        ? 'Apa arti bahasa Indonesia dari kosakata Kanji berikut?'
        : 'Apa arti bahasa Indonesia dari karakter Kanji berikut?',
      japaneseText: target.text,
      japaneseSegments: target.segments,
      audioText: target.audioText,
      displayLarge: true,
      furiganaHint: target.furiganaHint,
      hideAudioBeforeReveal: true,
      chapterLabel: target.isCompound
        ? `Kosakata · Bab ${target.chapter}`
        : `Kanji · Bab ${target.chapter}`,
      options,
      correctIndex,
      explanation: target.explanation,
    };
  });
}

const QUIZ_MODES: {
  id: KanjiQuizMode;
  badge: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'reading',
    badge: 'Mode 1',
    title: 'Tebak Cara Baca',
    description:
      'Lihat karakter Kanji lalu pilih pasangan Onyomi / Kunyomi yang benar.',
    icon: BookOpen,
  },
  {
    id: 'character',
    badge: 'Mode 2',
    title: 'Tebak Kanji dari Arti',
    description: 'Baca arti bahasa Indonesia lalu pilih karakter Kanji yang tepat.',
    icon: Languages,
  },
  {
    id: 'meaning_hidden',
    badge: 'Mode 3',
    title: 'Tebak Arti (Tanpa Furigana)',
    description:
      'Furigana disembunyikan otomatis setiap soal baru, lengkap dengan tombol Tampilkan/Sembunyikan Furigana.',
    icon: EyeOff,
  },
  {
    id: 'writing',
    badge: 'Mode 4',
    title: 'Kuis Menulis (Urutan Coretan)',
    description:
      'Tulis Kanji tunggal & Jukugo (2–4 kanji) dari bacaan Furigana sesuai urutan goresan KanjiVG.',
    icon: PenTool,
  },
];

const QUIZ_LENGTH_OPTIONS: { value: number | 'all'; label: string }[] = [
  { value: 5, label: '5 Soal' },
  { value: 10, label: '10 Soal' },
  { value: 15, label: '15 Soal' },
  { value: 'all', label: 'Semua' },
];

export function KanjiView({
  volume: volumeProp,
  onVolumeChange,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  masteredIds = [],
  memoryStatusMap = {},
  onSetMemoryStatus,
  onQuizComplete,
}: KanjiViewProps) {
  const [internalVolume, setInternalVolume] = useState<KanjiVolume>('merah');
  const volume = volumeProp ?? internalVolume;
  const [selectedByVolume, setSelectedByVolume] = useState<
    Record<KanjiVolume, number[]>
  >({
    merah: [1],
    hijau: [22],
  });
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [statusFilter, setStatusFilter] = useState<MemoryStatusFilter>('all');
  const [viewMode, setViewMode] = useState<'list' | 'flashcard'>('list');
  const [flashIndex, setFlashIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [lastMarkedNote, setLastMarkedNote] = useState<string | null>(null);
  const [showQuizSelector, setShowQuizSelector] = useState(false);
  const [activeQuizMode, setActiveQuizMode] = useState<KanjiQuizMode | null>(
    null
  );
  const [quizLength, setQuizLength] = useState<number | 'all'>(10);
  const [quizSeed, setQuizSeed] = useState(1);
  const [openCanvasId, setOpenCanvasId] = useState<string | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  const volumeMeta = KANJI_VOLUME_META[volume];
  const volumeChapters = KANJI_CHAPTERS_BY_VOLUME[volume];
  const rawChapterList = useMemo(() => getKanjiChapterList(volume), [volume]);
  const chapterOptions = useMemo(
    () =>
      rawChapterList.map((ch) => ({
        chapter: ch.chapter,
        title: ch.title,
        available: ch.available && Boolean(volumeChapters[ch.chapter]),
        itemCount: volumeChapters[ch.chapter]?.entries.length,
      })),
    [rawChapterList, volumeChapters]
  );

  const availableChapterNums = useMemo(
    () => chapterOptions.filter((c) => c.available).map((c) => c.chapter),
    [chapterOptions]
  );

  const selectedChapters = selectedByVolume[volume];

  const combinedEntries = useMemo<TaggedKanji[]>(() => {
    const sorted = [...selectedChapters].sort((a, b) => a - b);
    const list: TaggedKanji[] = [];
    for (const chNum of sorted) {
      const ch = volumeChapters[chNum];
      if (!ch) continue;
      for (const entry of ch.entries) {
        list.push({ ...entry, chapter: chNum, chapterTitle: ch.title });
      }
    }
    return list;
  }, [selectedChapters, volumeChapters]);

  const statusCounts = useMemo(
    () =>
      countMemoryStatuses(
        combinedEntries.map((e) => e.id),
        memoryStatusMap,
        masteredIds
      ),
    [combinedEntries, memoryStatusMap, masteredIds]
  );

  const filteredEntries = useMemo(
    () =>
      combinedEntries.filter((entry) =>
        matchesMemoryStatusFilter(
          entry.id,
          statusFilter,
          memoryStatusMap,
          masteredSet
        )
      ),
    [combinedEntries, statusFilter, memoryStatusMap, masteredSet]
  );

  const displayedEntries = useMemo(
    () =>
      shuffleEnabled
        ? seededShuffle(filteredEntries, shuffleSeed)
        : filteredEntries,
    [filteredEntries, shuffleEnabled, shuffleSeed]
  );

  const quizQuestions = useMemo(() => {
    if (!activeQuizMode || filteredEntries.length === 0) return [];
    return buildKanjiQuizByMode(
      filteredEntries,
      combinedEntries,
      activeQuizMode,
      quizLength,
      shuffleEnabled,
      quizSeed
    );
  }, [
    activeQuizMode,
    filteredEntries,
    combinedEntries,
    quizLength,
    shuffleEnabled,
    quizSeed,
  ]);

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

  const safeFlashIndex =
    displayedEntries.length > 0
      ? Math.min(flashIndex, displayedEntries.length - 1)
      : 0;
  const currentFlashCard = displayedEntries[safeFlashIndex];
  const currentFlashStatus = currentFlashCard
    ? getEffectiveMemoryStatus(currentFlashCard.id, memoryStatusMap, masteredSet)
    : undefined;

  const handleVolumeChange = (nextVol: KanjiVolume) => {
    onStopAudio();
    if (onVolumeChange) {
      onVolumeChange(nextVol);
    } else {
      setInternalVolume(nextVol);
    }
    setActiveQuizMode(null);
    setShowQuizSelector(false);
    setOpenCanvasId(null);
    setFlashIndex(0);
    setIsFlipped(false);
  };

  const handleToggleChapter = (ch: number) => {
    onStopAudio();
    setSelectedByVolume((prev) => {
      const curr = prev[volume];
      const next = curr.includes(ch)
        ? curr.filter((x) => x !== ch)
        : [...curr, ch].sort((a, b) => a - b);
      return { ...prev, [volume]: next };
    });
    setFlashIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleSelectAll = () => {
    onStopAudio();
    setSelectedByVolume((prev) => ({
      ...prev,
      [volume]: availableChapterNums,
    }));
    setFlashIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleReset = () => {
    onStopAudio();
    setSelectedByVolume((prev) => ({
      ...prev,
      [volume]: [],
    }));
    setActiveQuizMode(null);
    setShowQuizSelector(false);
    setFlashIndex(0);
    setIsFlipped(false);
  };

  const handleToggleShuffle = () => {
    onStopAudio();
    setShuffleEnabled((prev) => {
      const next = !prev;
      if (next) setShuffleSeed((s) => s + 1);
      return next;
    });
    setFlashIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleReshuffle = () => {
    onStopAudio();
    setShuffleSeed((s) => s + 1);
    setFlashIndex(0);
    setIsFlipped(false);
    setQuizSeed((s) => s + 1);
  };

  const handleStartQuizMode = (mode: KanjiQuizMode) => {
    if (filteredEntries.length === 0) return;
    onStopAudio();
    setQuizSeed((s) => s + 1);
    setActiveQuizMode(mode);
    setShowQuizSelector(false);
  };

  const handleMarkFlashcardStatus = (status: MemoryStatus) => {
    if (!currentFlashCard) return;
    onSetMemoryStatus?.(currentFlashCard.id, status);
    setLastMarkedNote(
      `"${currentFlashCard.character}" ditandai ${MEMORY_STATUS_META[status].label}`
    );

    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    setIsFlipped(false);

    const nextLen =
      statusFilter === 'all' || statusFilter === status
        ? displayedEntries.length
        : Math.max(0, displayedEntries.length - 1);

    advanceTimerRef.current = window.setTimeout(() => {
      if (statusFilter === 'all' || statusFilter === status) {
        if (displayedEntries.length > 1) {
          setFlashIndex((prev) =>
            prev >= displayedEntries.length - 1 ? 0 : prev + 1
          );
        }
      } else {
        setFlashIndex((prev) => (nextLen > 0 ? Math.min(prev, nextLen - 1) : 0));
      }
    }, 180);
  };

  const activeQuizMeta = QUIZ_MODES.find((m) => m.id === activeQuizMode);
  const flashAudioId = currentFlashCard ? `kanji-fc-${currentFlashCard.id}` : '';
  const isFlashPlaying = activeAudioId === flashAudioId;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-300">
            Basic Kanji Book · {volumeMeta.shortLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-3xl">
            Kanji
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-300">
            Flashcard 3D, status hafalan 4 tingkat, animasi urutan coretan, dan 4 mode kuis khusus.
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

          {combinedEntries.length > 0 && (
            <button
              type="button"
              disabled={!activeQuizMode && filteredEntries.length === 0}
              onClick={() => {
                onStopAudio();
                if (activeQuizMode) {
                  setActiveQuizMode(null);
                  setShowQuizSelector(true);
                } else {
                  setShowQuizSelector((prev) => !prev);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-50"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {activeQuizMode
                ? 'Ganti Mode Kuis'
                : showQuizSelector
                  ? 'Tutup Pilihan Kuis'
                  : 'Mode Kuis Kanji'}
            </button>
          )}
        </div>
      </div>

      {/* Top Mastery Status Summary Strip */}
      {combinedEntries.length > 0 && (
        <MemoryStatusSummaryStrip
          counts={statusCounts}
          activeFilter={statusFilter}
          onSelectFilter={(next) => {
            setStatusFilter(next);
            setFlashIndex(0);
            setIsFlipped(false);
            setQuizSeed((s) => s + 1);
          }}
          itemUnitLabel="kanji"
        />
      )}

      {/* Volume Selector + View Mode Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex w-full rounded-2xl bg-[#E5F1FA] p-1 dark:bg-slate-800/80 sm:w-auto"
          role="tablist"
          aria-label="Pilih buku Basic Kanji Book"
        >
          <button
            type="button"
            role="tab"
            aria-selected={volume === 'merah'}
            onClick={() => handleVolumeChange('merah')}
            className={`min-h-[42px] flex-1 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
              volume === 'merah'
                ? 'bg-white text-[#B91C1C] shadow-sm dark:bg-[#131D31] dark:text-rose-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Buku Merah · Bab 1–22
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={volume === 'hijau'}
            onClick={() => handleVolumeChange('hijau')}
            className={`min-h-[42px] flex-1 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
              volume === 'hijau'
                ? 'bg-white text-[#047857] shadow-sm dark:bg-[#131D31] dark:text-emerald-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Buku Hijau · Bab 22–45
          </button>
        </div>

        {combinedEntries.length > 0 && !activeQuizMode && (
          <div
            className="inline-flex w-full rounded-2xl bg-[#E5F1FA] p-1 dark:bg-slate-800/80 sm:w-auto"
            role="tablist"
            aria-label="Mode tampilan kanji"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => {
                onStopAudio();
                setViewMode('list');
              }}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
                viewMode === 'list'
                  ? 'bg-white text-[#0369A1] shadow-sm dark:bg-[#131D31] dark:text-sky-300'
                  : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Daftar & Kanvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'flashcard'}
              onClick={() => {
                onStopAudio();
                setViewMode('flashcard');
                setIsFlipped(false);
              }}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
                viewMode === 'flashcard'
                  ? 'bg-white text-[#0369A1] shadow-sm dark:bg-[#131D31] dark:text-sky-300'
                  : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Flashcard Kanji
            </button>
          </div>
        )}
      </div>

      {/* Multi-Select Chapter Picker */}
      <MultiChapterPicker
        label={`kanji-${volume}`}
        chapters={chapterOptions}
        selectedChapters={selectedChapters}
        onToggleChapter={handleToggleChapter}
        onSelectAll={handleSelectAll}
        onReset={handleReset}
        shuffleEnabled={shuffleEnabled}
        onToggleShuffle={handleToggleShuffle}
        onReshuffle={handleReshuffle}
        accentColor={volume}
        totalSelectedItems={combinedEntries.length}
        itemUnitLabel="kanji"
      />

      {/* Memory Status Filter Bar */}
      {combinedEntries.length > 0 && (
        <MemoryStatusFilterBar
          value={statusFilter}
          onChange={(next) => {
            setStatusFilter(next);
            setFlashIndex(0);
            setIsFlipped(false);
            setQuizSeed((s) => s + 1);
          }}
          counts={statusCounts}
          itemUnitLabel="kanji"
        />
      )}

      {/* 3 Dedicated Quiz Mode Selector */}
      {filteredEntries.length > 0 && showQuizSelector && !activeQuizMode && (
        <section
          aria-label="Pilihan 4 mode kuis kanji"
          className="rounded-3xl border border-[#9ACCF0] bg-[#EAF4FC]/70 p-4 dark:border-sky-500/35 dark:bg-sky-950/35 sm:p-5"
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F2942] dark:text-white">
                Pilih Mode Kuis Kanji · {selectedLabel}
              </h2>
              <p className="text-xs text-[#4F6E8C] dark:text-slate-300">
                Mengikuti pilihan bab, filter status hafalan, dan pengaturan acak ({shuffleEnabled ? 'Acak' : 'Berurutan'}).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {QUIZ_LENGTH_OPTIONS.map((opt) => {
                const active = quizLength === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setQuizLength(opt.value)}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0284C7] text-white'
                        : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#F4F9FD] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {QUIZ_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleStartQuizMode(mode.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-[#CFE5F7] bg-white p-4 text-left transition-all hover:border-[#0284C7] hover:shadow-md dark:border-slate-700 dark:bg-[#131D31] dark:hover:border-sky-400"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-sky-300">
                        {mode.badge}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4FC] text-[#0369A1] transition-colors group-hover:bg-[#0284C7] group-hover:text-white dark:bg-sky-500/20 dark:text-sky-300">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-[#0F2942] dark:text-white">
                      {mode.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4F6E8C] dark:text-slate-300">
                      {mode.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center text-xs font-semibold text-[#0284C7] group-hover:underline dark:text-sky-300">
                    Mulai {mode.badge} →
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty State / Filter Empty / Quiz / Flashcard / List */}
      {combinedEntries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#131D31]">
          <p className="text-base font-bold text-[#0F2942] dark:text-white">
            Belum ada bab yang dipilih
          </p>
          <p className="mt-1.5 text-sm text-[#4F6E8C] dark:text-slate-300">
            Centang minimal satu bab di atas untuk mempelajari Kanji atau memulai 3 mode kuis khusus.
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
            {availableChapterNums[0] !== undefined && (
              <button
                type="button"
                onClick={() => handleToggleChapter(availableChapterNums[0])}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
              >
                Buka Bab {availableChapterNums[0]}
              </button>
            )}
          </div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#131D31]">
          <p className="text-base font-bold text-[#0F2942] dark:text-white">
            Tidak ada kanji dengan status ini
          </p>
          <p className="mt-1.5 text-sm text-[#4F6E8C] dark:text-slate-300">
            Belum ada kanji yang ditandai{' '}
            <strong className="text-[#0F2942] dark:text-white">
              {statusFilter !== 'all' && statusFilter !== 'unmarked'
                ? MEMORY_STATUS_META[statusFilter].label
                : 'sesuai filter'}
            </strong>{' '}
            pada bab yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-[#0284C7] px-5 text-xs font-semibold text-white hover:bg-[#0369A1]"
          >
            Tampilkan Semua Status
          </button>
        </div>
      ) : activeQuizMode && activeQuizMeta ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE5F7] bg-white px-4 py-3 dark:border-slate-700/80 dark:bg-[#131D31]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6E8C] dark:text-slate-300">
              <strong className="text-[#0284C7] dark:text-sky-300">
                {activeQuizMeta.badge}:
              </strong>
              <strong className="text-[#0F2942] dark:text-white">
                {activeQuizMeta.title}
              </strong>
              <span>· {selectedLabel}</span>
              {statusFilter !== 'all' && statusFilter !== 'unmarked' && (
                <span>· {MEMORY_STATUS_META[statusFilter].label}</span>
              )}
              <span>· {shuffleEnabled ? 'Urutan diacak' : 'Urutan bab'}</span>
            </div>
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
                        : 'border border-[#CFE5F7] bg-[#F8FBFE] text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeQuizMode === 'writing' ? (
            <KanjiWritingQuiz
              title={`${activeQuizMeta.badge} · ${activeQuizMeta.title}`}
              subtitle={`${volumeMeta.shortLabel} · ${selectedLabel}`}
              entries={filteredEntries}
              length={quizLength}
              shuffleEnabled={shuffleEnabled}
              seed={quizSeed}
              activeAudioId={activeAudioId}
              onSpeak={onSpeak}
              onStopAudio={onStopAudio}
              onBack={() => setActiveQuizMode(null)}
              onRestart={() => setQuizSeed((s) => s + 1)}
              onQuizComplete={
                onQuizComplete
                  ? (res) =>
                      onQuizComplete({
                        module: 'kanji',
                        label: `Kanji · ${activeQuizMeta.title} (${selectedLabel})`,
                        score: res.score,
                        correctCount: res.correctCount,
                        total: res.total,
                      })
                  : undefined
              }
            />
          ) : (
            <ModuleQuizPanel
              title={`${activeQuizMeta.badge} · ${activeQuizMeta.title}`}
              subtitle={`${volumeMeta.shortLabel} · ${selectedLabel}`}
              questions={quizQuestions}
              showFurigana={showFurigana}
              activeAudioId={activeAudioId}
              onSpeak={onSpeak}
              onStopAudio={onStopAudio}
              onBack={() => setActiveQuizMode(null)}
              onRestart={() => setQuizSeed((s) => s + 1)}
              onQuizComplete={
                onQuizComplete
                  ? (res) =>
                      onQuizComplete({
                        module: 'kanji',
                        label: `Kanji · ${activeQuizMeta.title} (${selectedLabel})`,
                        score: res.score,
                        correctCount: res.correctCount,
                        total: res.total,
                      })
                  : undefined
              }
              defaultHideQuestionFurigana={activeQuizMode === 'meaning_hidden'}
              showLocalFuriganaToggle={activeQuizMode === 'meaning_hidden'}
              backLabel="Kembali ke Kanji"
            />
          )}
        </div>
      ) : viewMode === 'flashcard' && currentFlashCard ? (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6E8C] tabular-nums dark:text-slate-300">
            <span>
              Bab {currentFlashCard.chapter} · Kartu {safeFlashIndex + 1} dari{' '}
              {displayedEntries.length} · {currentFlashCard.strokeCount} goresan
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
              className={`card-flip-inner relative grid h-auto min-h-[320px] w-full cursor-pointer rounded-3xl transform-style-preserve-3d focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0284C7] sm:min-h-[360px] ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT */}
              <div
                className={`backface-hidden col-start-1 row-start-1 flex h-full min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/80 bg-white/65 p-5 shadow-lg shadow-sky-900/5 backdrop-blur-xl sm:min-h-[360px] sm:p-7 dark:border-slate-700/80 dark:bg-[#131D31] dark:shadow-slate-950/60 ${
                  isFlipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-400">
                      Bab {currentFlashCard.chapter} · {volumeMeta.shortLabel}
                    </span>
                    <MemoryStatusBadge status={currentFlashStatus} />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const sp =
                        currentFlashCard.kunyomi[0] ??
                        currentFlashCard.onyomi[0] ??
                        currentFlashCard.character;
                      isFlashPlaying
                        ? onStopAudio()
                        : onSpeak(sp, flashAudioId, 0.85);
                    }}
                    aria-label={`Putar cara baca ${currentFlashCard.character}`}
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                      isFlashPlaying
                        ? 'bg-[#0284C7] text-white'
                        : 'border border-white/80 bg-sky-100/80 text-sky-900 hover:bg-sky-200/80 dark:border-transparent dark:bg-sky-500/20 dark:text-sky-300'
                    }`}
                  >
                    {isFlashPlaying ? (
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {isFlashPlaying ? 'Stop' : 'Dengar'}
                  </button>
                </div>

                <div className="my-auto py-6 text-center">
                  <span
                    className={`font-jp text-6xl font-bold sm:text-8xl ${
                      volume === 'merah'
                        ? 'text-[#991B1B] dark:text-rose-300'
                        : 'text-[#065F46] dark:text-emerald-300'
                    }`}
                  >
                    {currentFlashCard.character}
                  </span>
                  <p className="mt-3 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                    {currentFlashCard.strokeCount} goresan (Kakusuu)
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-center gap-2 border-t border-sky-900/10 pt-3.5 text-center text-xs font-medium text-slate-600 dark:border-slate-700/70 dark:text-slate-400">
                  <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Ketuk kartu untuk melihat arti, cara baca &amp; Jukugo</span>
                </div>
              </div>

              {/* BACK */}
              <div
                className={`backface-hidden rotate-y-180 col-start-1 row-start-1 flex h-full min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/85 bg-gradient-to-br from-sky-100/75 via-white/70 to-blue-50/70 p-5 shadow-lg shadow-sky-900/8 backdrop-blur-xl sm:min-h-[360px] sm:p-7 dark:border-sky-500/40 dark:bg-none dark:bg-[#16223D] dark:shadow-slate-950/70 ${
                  !isFlipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="font-jp text-sm font-bold text-sky-900 dark:text-sky-300">
                      {currentFlashCard.character} · Arti &amp; Bacaan
                    </span>
                    <MemoryStatusBadge status={currentFlashStatus} />
                  </div>
                  <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                    {currentFlashCard.strokeCount} coretan
                  </span>
                </div>

                <div className="my-auto min-w-0 space-y-3 py-4 text-center">
                  <p className="break-words text-xl font-bold text-sky-950 sm:text-2xl dark:text-white">
                    {currentFlashCard.meaning}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/80 bg-white/75 p-3 text-left shadow-sm shadow-sky-900/5 dark:border-slate-700/70 dark:bg-slate-900/75 dark:shadow-none">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Onyomi
                      </p>
                      <p className="font-jp mt-0.5 break-words text-sm font-bold text-slate-800 dark:text-slate-100">
                        {currentFlashCard.onyomi.join('・') || '-'}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Kunyomi
                      </p>
                      <p className="font-jp mt-0.5 break-words text-sm font-bold text-[#0369A1] dark:text-sky-300">
                        {currentFlashCard.kunyomi.join('・') || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-left">
                    {currentFlashCard.compounds.slice(0, 3).map((comp) => (
                      <div
                        key={comp.word}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 overflow-hidden rounded-xl border border-white/75 bg-white/70 px-3 py-2 text-xs dark:border-slate-700/60 dark:bg-slate-900/65"
                      >
                        <span className="font-jp min-w-0 break-words font-bold text-sky-950 dark:text-white">
                          {comp.word}{' '}
                          <span className="font-normal text-[#0369A1] dark:text-sky-300">
                            ({comp.reading})
                          </span>
                        </span>
                        <span className="min-w-0 break-words text-slate-700 dark:text-slate-300">
                          {comp.meaning}
                        </span>
                      </div>
                    ))}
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
              Tandai tingkat penguasaan (otomatis lanjut ke kanji berikutnya):
            </p>
            <MemoryStatusButtons
              currentStatus={currentFlashStatus}
              onSelect={handleMarkFlashcardStatus}
            />
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setIsFlipped(false);
                setFlashIndex((prev) =>
                  prev <= 0 ? displayedEntries.length - 1 : prev - 1
                );
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFlipped(false);
                setFlashIndex((prev) =>
                  prev >= displayedEntries.length - 1 ? 0 : prev + 1
                );
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-[#131D31] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Berikutnya
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#4F6E8C] dark:text-slate-300">
            <span>
              <strong className="font-semibold text-[#0F2942] dark:text-white">
                {selectedLabel}
              </strong>{' '}
              · {displayedEntries.length} karakter kanji
              {shuffleEnabled ? ' · Urutan diacak' : ''}
            </span>
            <span>
              Kategori:{' '}
              <strong
                className={
                  volume === 'merah'
                    ? 'text-[#B91C1C] dark:text-rose-300'
                    : 'text-[#047857] dark:text-emerald-300'
                }
              >
                {volumeMeta.label}
              </strong>
            </span>
          </div>

          {!showQuizSelector && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#CFE5F7] bg-white px-4 py-3 dark:border-slate-700/80 dark:bg-[#131D31]">
              <span className="text-xs font-semibold text-[#4F6E8C] dark:text-slate-400">
                Mulai Kuis:
              </span>
              {QUIZ_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleStartQuizMode(mode.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:border-[#0284C7] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                >
                  <span>{mode.badge}:</span>
                  <span>{mode.title}</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {displayedEntries.map((entry) => {
              const charAudioId = `kanji-char-${entry.id}`;
              const isCharPlaying = activeAudioId === charAudioId;
              const speakText =
                entry.kunyomi[0] ?? entry.onyomi[0] ?? entry.character;
              const entryStatus = getEffectiveMemoryStatus(
                entry.id,
                memoryStatusMap,
                masteredSet
              );

              return (
                <article
                  key={entry.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 dark:border-slate-700/80 dark:bg-[#131D31] sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4">
                      <div
                        className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border font-jp text-5xl font-bold ${
                          volume === 'merah'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
                            : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200'
                        }`}
                      >
                        {entry.character}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                            Bab {entry.chapter} · {entry.strokeCount} goresan
                          </p>
                          <MemoryStatusBadge status={entryStatus} />
                        </div>
                        <h2 className="mt-0.5 break-words text-base font-bold text-sky-950 sm:text-lg dark:text-white">
                          {entry.meaning}
                        </h2>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isCharPlaying
                          ? onStopAudio()
                          : onSpeak(speakText, charAudioId, 0.85)
                      }
                      aria-label={`Dengar cara baca kanji ${entry.character}`}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isCharPlaying
                          ? 'bg-[#0284C7] text-white'
                          : 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8] dark:bg-sky-500/20 dark:text-sky-300'
                      }`}
                    >
                      {isCharPlaying ? (
                        <Square
                          className="h-3.5 w-3.5 fill-current"
                          aria-hidden="true"
                        />
                      ) : (
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* Quick 4-Status Selector on Kanji Card */}
                  <div className="mt-4">
                    <MemoryStatusButtons
                      compact
                      currentStatus={entryStatus}
                      onSelect={(status) => onSetMemoryStatus?.(entry.id, status)}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-[#F4F9FD] p-3.5 dark:bg-slate-800/75">
                    <div>
                      <p className="text-[11px] font-medium text-[#4F6E8C] dark:text-slate-400">
                        Onyomi
                      </p>
                      <p className="font-jp mt-1 text-sm font-semibold text-[#0F2942] dark:text-slate-100">
                        {showFurigana ? entry.onyomi.join('・') : '•••'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#4F6E8C] dark:text-slate-400">
                        Kunyomi
                      </p>
                      <p className="font-jp mt-1 text-sm font-semibold text-[#0284C7] dark:text-sky-300">
                        {showFurigana ? entry.kunyomi.join('・') : '•••'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#EAF4FC] pt-4 dark:border-slate-800">
                    <p className="text-xs font-semibold text-[#4F6E8C] dark:text-slate-400">
                      Contoh Kosakata Gabungan
                    </p>
                    <div className="space-y-2">
                      {entry.compounds.map((comp) => {
                        const cAudioId = `kanji-comp-${entry.id}-${comp.word}`;
                        const cPlaying = activeAudioId === cAudioId;
                        return (
                          <div
                            key={comp.word}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FBFE] px-3 py-2 dark:bg-slate-800/55"
                          >
                            <div className="min-w-0">
                              <p className="font-jp text-base font-bold leading-loose text-[#0F2942] dark:text-slate-100">
                                <RubyText
                                  segments={comp.segments}
                                  showFurigana={showFurigana}
                                />
                              </p>
                              <p className="text-xs text-[#4F6E8C] dark:text-slate-400">
                                {comp.meaning}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                cPlaying
                                  ? onStopAudio()
                                  : onSpeak(comp.reading, cAudioId, 0.9)
                              }
                              aria-label={`Dengar ${comp.word}`}
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                cPlaying
                                  ? 'bg-[#0284C7] text-white'
                                  : 'border border-[#CFE5F7] bg-white text-[#0284C7] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300'
                              }`}
                            >
                              {cPlaying ? (
                                <Square
                                  className="h-3 w-3 fill-current"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Latihan Menulis (Canvas) Toggle */}
                  <div className="mt-4 border-t border-[#EAF4FC] pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenCanvasId((prev) =>
                          prev === entry.id ? null : entry.id
                        )
                      }
                      className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                        openCanvasId === entry.id
                          ? 'bg-[#0284C7] text-white'
                          : 'border border-[#CFE5F7] bg-[#F4F9FD] text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                      {openCanvasId === entry.id
                        ? 'Tutup Latihan Menulis'
                        : 'Latihan Menulis (Canvas)'}
                    </button>

                    {openCanvasId === entry.id && (
                      <div className="mt-3">
                        <KanjiCanvas
                          character={entry.character}
                          strokeCount={entry.strokeCount}
                          accentColor={volume}
                        />
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
