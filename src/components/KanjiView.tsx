import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCheck,
  ClipboardCheck,
  Eye,
  EyeOff,
  Languages,
  PenTool,
  Square,
  Volume2,
} from 'lucide-react';
import {
  KANJI_CHAPTERS_BY_VOLUME,
  KANJI_VOLUME_META,
  getKanjiChapterList,
} from '../data/basicKanji';
import type { KanjiEntry, KanjiVolume, ModuleQuizQuestion } from '../types';
import { KanjiCanvas } from './KanjiCanvas';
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
  onQuizComplete?: (result: {
    module: 'kanji';
    label: string;
    score: number;
    correctCount: number;
    total: number;
    chapter?: number;
  }) => void;
}

type KanjiQuizMode = 'reading' | 'character' | 'meaning_hidden';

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
  mode: KanjiQuizMode,
  count: number | 'all',
  shuffleEnabled: boolean,
  seed: number
): ModuleQuizQuestion[] {
  if (entries.length === 0) return [];

  if (mode === 'reading') {
    const ordered = shuffleEnabled ? seededShuffle(entries, seed) : entries;
    const targetCount =
      count === 'all' ? ordered.length : Math.min(count, ordered.length);
    const picked = ordered.slice(0, targetCount);

    return picked.map((target, idx) => {
      const { options, correctIndex } = pickUniqueOptions(
        target,
        entries,
        (o) => `${o.onyomi[0] ?? '-'} / ${o.kunyomi[0] ?? '-'}`,
        seed + idx * 19 + 5
      );
      return {
        id: `kr-${target.id}-${seed}-${idx}`,
        prompt: 'Manakah cara baca Onyomi / Kunyomi yang benar untuk kanji berikut?',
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
        entries,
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
  const pool: MeaningPoolItem[] = [];
  for (const entry of entries) {
    const primaryReading = entry.kunyomi[0] ?? entry.onyomi[0] ?? '';
    pool.push({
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
      pool.push({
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

  const orderedPool = shuffleEnabled ? seededShuffle(pool, seed) : pool;
  const targetCount =
    count === 'all' ? orderedPool.length : Math.min(count, orderedPool.length);
  const picked = orderedPool.slice(0, targetCount);

  return picked.map((target, idx) => {
    const { options, correctIndex } = pickUniqueOptions(
      target,
      pool,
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
    description: 'Lihat karakter Kanji lalu pilih pasangan Onyomi / Kunyomi yang benar.',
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
  const [showQuizSelector, setShowQuizSelector] = useState(false);
  const [activeQuizMode, setActiveQuizMode] = useState<KanjiQuizMode | null>(
    null
  );
  const [quizLength, setQuizLength] = useState<number | 'all'>(10);
  const [quizSeed, setQuizSeed] = useState(1);
  const [openCanvasId, setOpenCanvasId] = useState<string | null>(null);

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

  const displayedEntries = useMemo(
    () =>
      shuffleEnabled
        ? seededShuffle(combinedEntries, shuffleSeed)
        : combinedEntries,
    [combinedEntries, shuffleEnabled, shuffleSeed]
  );

  const quizQuestions = useMemo(() => {
    if (!activeQuizMode || combinedEntries.length === 0) return [];
    return buildKanjiQuizByMode(
      combinedEntries,
      activeQuizMode,
      quizLength,
      shuffleEnabled,
      quizSeed
    );
  }, [activeQuizMode, combinedEntries, quizLength, shuffleEnabled, quizSeed]);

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
    setQuizSeed((s) => s + 1);
  };

  const handleSelectAll = () => {
    onStopAudio();
    setSelectedByVolume((prev) => ({
      ...prev,
      [volume]: availableChapterNums,
    }));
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
  };

  const handleToggleShuffle = () => {
    onStopAudio();
    setShuffleEnabled((prev) => {
      const next = !prev;
      if (next) setShuffleSeed((s) => s + 1);
      return next;
    });
    setQuizSeed((s) => s + 1);
  };

  const handleReshuffle = () => {
    onStopAudio();
    setShuffleSeed((s) => s + 1);
    setQuizSeed((s) => s + 1);
  };

  const handleStartQuizMode = (mode: KanjiQuizMode) => {
    if (combinedEntries.length === 0) return;
    onStopAudio();
    setQuizSeed((s) => s + 1);
    setActiveQuizMode(mode);
    setShowQuizSelector(false);
  };

  const activeQuizMeta = QUIZ_MODES.find((m) => m.id === activeQuizMode);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7]">
            Basic Kanji Book · {volumeMeta.shortLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl">
            Kanji
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C]">
            Buku Merah (Bab 1–22) dan Buku Hijau (Bab 22–45) dengan pilihan multi-bab dan 3 mode kuis khusus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFurigana}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              showFurigana
                ? 'border border-[#CFE5F7] bg-[#E5F1FA] text-[#0369A1]'
                : 'border border-[#CFE5F7] bg-white text-[#4F6E8C]'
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
              onClick={() => {
                onStopAudio();
                if (activeQuizMode) {
                  setActiveQuizMode(null);
                  setShowQuizSelector(true);
                } else {
                  setShowQuizSelector((prev) => !prev);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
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

      {/* Volume Selector */}
      <div
        className="inline-flex w-full rounded-2xl bg-[#E5F1FA] p-1 sm:w-auto"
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
              ? 'bg-white text-[#B91C1C] shadow-sm'
              : 'text-[#4F6E8C] hover:text-[#0F2942]'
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
              ? 'bg-white text-[#047857] shadow-sm'
              : 'text-[#4F6E8C] hover:text-[#0F2942]'
          }`}
        >
          Buku Hijau · Bab 22–45
        </button>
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

      {/* 3 Dedicated Quiz Mode Selector */}
      {combinedEntries.length > 0 && showQuizSelector && !activeQuizMode && (
        <section
          aria-label="Pilihan 3 mode kuis kanji"
          className="rounded-3xl border border-[#9ACCF0] bg-[#EAF4FC]/70 p-4 sm:p-5"
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F2942]">
                Pilih Mode Kuis Kanji · {selectedLabel}
              </h2>
              <p className="text-xs text-[#4F6E8C]">
                Semua mode mengikuti pilihan bab dan pengaturan Acak Urutan Kartu ({shuffleEnabled ? 'Acak' : 'Berurutan'}).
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
                        : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#F4F9FD]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {QUIZ_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleStartQuizMode(mode.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-[#CFE5F7] bg-white p-4 text-left transition-all hover:border-[#0284C7] hover:shadow-md hover:shadow-[#0284C7]/10"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#0284C7]">
                        {mode.badge}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF4FC] text-[#0369A1] group-hover:bg-[#0284C7] group-hover:text-white transition-colors">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-[#0F2942]">
                      {mode.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4F6E8C]">
                      {mode.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center text-xs font-semibold text-[#0284C7] group-hover:underline">
                    Mulai {mode.badge} →
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Empty State / Quiz Mode / Kanji Cards */}
      {combinedEntries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center">
          {availableChapterNums.length === 0 ? (
            <>
              <p className="text-base font-bold text-[#0F2942]">
                {volumeMeta.label} segera ditambahkan
              </p>
              <p className="mt-1.5 text-sm text-[#4F6E8C]">
                Slot Bab {volumeMeta.startChapter}–{volumeMeta.endChapter} sudah disiapkan. Saat ini materi lengkap tersedia di Buku Merah (Bab 1 & Bab 2).
              </p>
              <button
                type="button"
                onClick={() => handleVolumeChange('merah')}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-xs font-semibold text-white hover:bg-[#0369A1]"
              >
                Buka Buku Merah
              </button>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-[#0F2942]">
                Belum ada bab yang dipilih
              </p>
              <p className="mt-1.5 text-sm text-[#4F6E8C]">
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
                <button
                  type="button"
                  onClick={() => handleToggleChapter(availableChapterNums[0])}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC]"
                >
                  Buka Bab {availableChapterNums[0]}
                </button>
              </div>
            </>
          )}
        </div>
      ) : activeQuizMode && activeQuizMeta ? (
        <div className="space-y-4">
          {/* Active Quiz Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CFE5F7] bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6E8C]">
              <strong className="text-[#0284C7]">{activeQuizMeta.badge}:</strong>
              <strong className="text-[#0F2942]">{activeQuizMeta.title}</strong>
              <span>· {selectedLabel}</span>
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
                        : 'border border-[#CFE5F7] bg-[#F8FBFE] text-[#294B6A] hover:bg-[#EAF4FC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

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
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#4F6E8C]">
            <span>
              <strong className="font-semibold text-[#0F2942]">
                {selectedLabel}
              </strong>{' '}
              · {displayedEntries.length} karakter kanji
              {shuffleEnabled ? ' · Urutan diacak' : ''}
            </span>
            <span>
              Kategori:{' '}
              <strong
                className={
                  volume === 'merah' ? 'text-[#B91C1C]' : 'text-[#047857]'
                }
              >
                {volumeMeta.label}
              </strong>
            </span>
          </div>

          {/* Inline quick launch cards for 3 quiz modes */}
          {!showQuizSelector && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#CFE5F7] bg-white px-4 py-3">
              <span className="text-xs font-semibold text-[#4F6E8C]">
                Mulai Kuis:
              </span>
              {QUIZ_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleStartQuizMode(mode.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:border-[#0284C7] hover:bg-[#EAF4FC]"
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

              return (
                <article
                  key={entry.id}
                  className="flex flex-col rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border font-jp text-5xl font-bold ${
                          volume === 'merah'
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                            : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                        }`}
                      >
                        {entry.character}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#4F6E8C] tabular-nums">
                          Bab {entry.chapter} · {entry.strokeCount} goresan
                        </p>
                        <h2 className="mt-0.5 text-lg font-bold text-[#0F2942]">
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
                          : 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8]'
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

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#F4F9FD] p-3.5">
                    <div>
                      <p className="text-[11px] font-medium text-[#4F6E8C]">
                        Onyomi
                      </p>
                      <p className="font-jp mt-1 text-sm font-semibold text-[#0F2942]">
                        {showFurigana ? entry.onyomi.join('・') : '•••'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#4F6E8C]">
                        Kunyomi
                      </p>
                      <p className="font-jp mt-1 text-sm font-semibold text-[#0284C7]">
                        {showFurigana ? entry.kunyomi.join('・') : '•••'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#EAF4FC] pt-4">
                    <p className="text-xs font-semibold text-[#4F6E8C]">
                      Contoh Kosakata Gabungan
                    </p>
                    <div className="space-y-2">
                      {entry.compounds.map((comp) => {
                        const cAudioId = `kanji-comp-${entry.id}-${comp.word}`;
                        const cPlaying = activeAudioId === cAudioId;
                        return (
                          <div
                            key={comp.word}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#F8FBFE] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="text-base font-bold leading-loose text-[#0F2942]">
                                <RubyText
                                  segments={comp.segments}
                                  showFurigana={showFurigana}
                                />
                              </p>
                              <p className="text-xs text-[#4F6E8C]">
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
                                  : 'border border-[#CFE5F7] bg-white text-[#0284C7] hover:bg-[#EAF4FC]'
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
                  <div className="mt-4 border-t border-[#EAF4FC] pt-4">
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
                          : 'border border-[#CFE5F7] bg-[#F4F9FD] text-[#0369A1] hover:bg-[#EAF4FC]'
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
