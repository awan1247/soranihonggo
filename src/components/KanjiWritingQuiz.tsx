import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { KanjiEntry } from '../types';
import { extractWordParts, isKanjiChar } from '../utils/kanjiVG';
import { StrokeQuizCanvas, type StrokeQuizBoxResult } from './StrokeQuizCanvas';

export interface WritingQuizItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  chapter: number;
  isCompound: boolean;
  explanation: string;
  kanjiCount: number;
}

interface TaggedKanjiForWriting extends KanjiEntry {
  chapter: number;
}

interface KanjiWritingQuizProps {
  title: string;
  subtitle: string;
  entries: TaggedKanjiForWriting[];
  length: number | 'all';
  shuffleEnabled: boolean;
  seed: number;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  onBack: () => void;
  onRestart: () => void;
  onQuizComplete?: (result: {
    score: number;
    correctCount: number;
    total: number;
  }) => void;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildWritingQuizItems(
  entries: TaggedKanjiForWriting[],
  length: number | 'all',
  shuffleEnabled: boolean,
  seed: number
): WritingQuizItem[] {
  const seenWords = new Set<string>();
  const singlePool: WritingQuizItem[] = [];
  const compoundPool: WritingQuizItem[] = [];

  for (const entry of entries) {
    // 1. Single Kanji entry
    if (isKanjiChar(entry.character) && !seenWords.has(entry.character)) {
      seenWords.add(entry.character);
      const reading = entry.kunyomi[0] ?? entry.onyomi[0] ?? entry.character;
      singlePool.push({
        id: `wq-s-${entry.id}`,
        word: entry.character,
        reading,
        meaning: entry.meaning,
        chapter: entry.chapter,
        isCompound: false,
        kanjiCount: 1,
        explanation: `${entry.character} (${entry.meaning}) · Onyomi: ${entry.onyomi.join('・') || '-'} · Kunyomi: ${entry.kunyomi.join('・') || '-'}.`,
      });
    }

    // 2. Compound words (Jukugo 2–4 kanji characters)
    for (const comp of entry.compounds) {
      const cleaned = comp.word.trim();
      const kanjiChars = Array.from(cleaned).filter(isKanjiChar);
      if (kanjiChars.length < 2 || kanjiChars.length > 4) continue;
      if (seenWords.has(cleaned)) continue;
      seenWords.add(cleaned);

      compoundPool.push({
        id: `wq-c-${entry.id}-${cleaned}`,
        word: cleaned,
        reading: comp.reading,
        meaning: comp.meaning,
        chapter: entry.chapter,
        isCompound: true,
        kanjiCount: kanjiChars.length,
        explanation: `${cleaned} (${comp.reading}) berarti "${comp.meaning}".`,
      });
    }
  }

  // Interleave single kanji and Jukugo compounds so both are well represented
  const singles = shuffleEnabled ? seededShuffle(singlePool, seed + 13) : singlePool;
  const compounds = shuffleEnabled ? seededShuffle(compoundPool, seed + 29) : compoundPool;
  const merged: WritingQuizItem[] = [];
  const maxLen = Math.max(singles.length, compounds.length);
  for (let i = 0; i < maxLen; i++) {
    if (singles[i]) merged.push(singles[i]);
    if (compounds[i]) merged.push(compounds[i]);
  }

  const ordered = shuffleEnabled ? seededShuffle(merged, seed + 47) : merged;
  const targetCount =
    length === 'all' ? ordered.length : Math.min(length, ordered.length);
  return ordered.slice(0, targetCount);
}

export function KanjiWritingQuiz({
  title,
  subtitle,
  entries,
  length,
  shuffleEnabled,
  seed,
  activeAudioId,
  onSpeak,
  onStopAudio,
  onBack,
  onRestart,
  onQuizComplete,
}: KanjiWritingQuizProps) {
  const items = useMemo(
    () => buildWritingQuizItems(entries, length, shuffleEnabled, seed),
    [entries, length, shuffleEnabled, seed]
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [activeKanjiIdx, setActiveKanjiIdx] = useState(0);
  const [boxResults, setBoxResults] = useState<Record<number, StrokeQuizBoxResult>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'ok' | 'warn' | 'error';
    text: string;
  } | null>(null);
  const [questionMistakes, setQuestionMistakes] = useState(0);
  const [wordDone, setWordDone] = useState(false);
  const [forceHintToken, setForceHintToken] = useState(0);
  const [resetToken, setResetToken] = useState(0);
  const [replayToken, setReplayToken] = useState(0);

  // Overall quiz scoring
  const [correctWords, setCorrectWords] = useState(0);
  const [history, setHistory] = useState<
    { word: string; reading: string; mistakes: number; passed: boolean }[]
  >([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setCurrentIdx(0);
    setActiveKanjiIdx(0);
    setBoxResults({});
    setFeedbackBanner(null);
    setQuestionMistakes(0);
    setWordDone(false);
    setForceHintToken(0);
    setResetToken(0);
    setReplayToken(0);
    setCorrectWords(0);
    setHistory([]);
    setFinished(false);
  }, [seed, length]);

  const currentItem = items[currentIdx];

  const wordParts = useMemo(
    () => (currentItem ? extractWordParts(currentItem.word) : []),
    [currentItem]
  );

  // Map each kanji character part to its sequential kanji box index (0..N-1)
  const indexedParts = useMemo(() => {
    let kIdx = 0;
    return wordParts.map((part) => {
      if (part.isKanji) {
        const current = kIdx;
        kIdx += 1;
        return { ...part, kanjiIndex: current };
      }
      return { ...part, kanjiIndex: -1 };
    });
  }, [wordParts]);

  const totalKanjiBoxes = useMemo(
    () => indexedParts.filter((p) => p.isKanji).length,
    [indexedParts]
  );

  const boxSizeClass =
    totalKanjiBoxes === 1
      ? 'w-[220px] sm:w-[250px]'
      : totalKanjiBoxes === 2
        ? 'w-[146px] sm:w-[190px]'
        : totalKanjiBoxes === 3
          ? 'w-[100px] sm:w-[150px]'
          : 'w-[78px] sm:w-[126px]';

  const handleBoxComplete = (kIdx: number, result: StrokeQuizBoxResult) => {
    const nextResults = { ...boxResults, [kIdx]: result };
    setBoxResults(nextResults);

    if (kIdx + 1 < totalKanjiBoxes) {
      setActiveKanjiIdx(kIdx + 1);
      setForceHintToken(0);
      setFeedbackBanner({
        tone: 'ok',
        text: `Kotak ${kIdx + 1} selesai! Lanjut tulis kotak ${kIdx + 2}.`,
      });
      return;
    }

    // All Kanji boxes in this word are finished!
    const totalMistakes = Object.values(nextResults).reduce(
      (sum, r) => sum + r.mistakes,
      0
    );
    const passed = totalMistakes <= Math.max(2, totalKanjiBoxes * 2);
    setWordDone(true);
    setFeedbackBanner(null);
    if (passed) {
      setCorrectWords((prev) => prev + 1);
    }
    if (currentItem) {
      setHistory((prev) => [
        ...prev,
        {
          word: currentItem.word,
          reading: currentItem.reading,
          mistakes: totalMistakes,
          passed,
        },
      ]);
      onSpeak(currentItem.reading, `wq-done-${currentItem.id}`, 0.88);
    }
  };

  const handleNext = () => {
    onStopAudio();
    if (currentIdx + 1 >= items.length) {
      setFinished(true);
      const finalScore = Math.round((correctWords / Math.max(1, items.length)) * 100);
      onQuizComplete?.({
        score: finalScore,
        correctCount: correctWords,
        total: items.length,
      });
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setActiveKanjiIdx(0);
    setBoxResults({});
    setFeedbackBanner(null);
    setQuestionMistakes(0);
    setWordDone(false);
    setForceHintToken(0);
    setReplayToken(0);
    setResetToken((r) => r + 1);
  };

  const handleResetWord = () => {
    setActiveKanjiIdx(0);
    setBoxResults({});
    setFeedbackBanner(null);
    setQuestionMistakes(0);
    setWordDone(false);
    setForceHintToken(0);
    setReplayToken(0);
    setResetToken((r) => r + 1);
  };

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#9ACCF0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#131D31]">
        <p className="text-base font-bold text-[#0F2942] dark:text-white">
          Belum ada soal menulis yang tersedia
        </p>
        <p className="mt-1.5 text-sm text-[#4F6E8C] dark:text-slate-300">
          Pilih minimal satu bab yang berisi karakter Kanji untuk memulai Kuis Menulis.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Kanji
        </button>
      </div>
    );
  }

  if (finished) {
    const score = Math.round((correctWords / Math.max(1, items.length)) * 100);
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-[#CFE5F7] bg-white p-6 text-center shadow-sm sm:p-8 dark:border-slate-700 dark:bg-[#131D31]">
        <p className="text-xs font-semibold text-[#0284C7] dark:text-sky-300">
          Selesai · {title}
        </p>
        <p className="mt-2 text-5xl font-bold text-[#0F2942] tabular-nums dark:text-white">
          {score}
        </p>
        <p className="mt-2 text-sm text-[#4F6E8C] tabular-nums dark:text-slate-300">
          {correctWords} dari {items.length} soal dinilai Benar
        </p>

        <div className="mt-6 space-y-2 text-left">
          {history.map((item, idx) => (
            <div
              key={`${item.word}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCECF8] bg-[#F8FBFE] px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div className="flex items-center gap-2.5">
                {item.passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                )}
                <span className="font-jp text-base font-bold text-[#0F2942] dark:text-white">
                  {item.word}
                </span>
                <span className="font-jp text-[#0369A1] dark:text-sky-300">
                  ({item.reading})
                </span>
              </div>
              <span
                className={`font-semibold tabular-nums ${
                  item.passed
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {item.passed ? 'Benar' : 'Kurang Tepat'} · {item.mistakes} salah
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Ulangi Kuis Menulis
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-5 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            Kembali ke Kanji
          </button>
        </div>
      </section>
    );
  }

  if (!currentItem) return null;

  const audioId = `wq-audio-${currentItem.id}`;
  const isPlaying = activeAudioId === audioId;
  const wordPassed = questionMistakes <= Math.max(2, totalKanjiBoxes * 2);

  return (
    <section className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm sm:p-7 dark:border-slate-700 dark:bg-[#131D31]">
      {/* Header & Progress Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali
          </button>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4F6E8C] tabular-nums dark:text-slate-300">
            <span>
              Soal {currentIdx + 1} / {items.length}
            </span>
            <span className="text-[#0369A1] dark:text-sky-300">
              Benar: {correctWords}
            </span>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-[#0284C7] transition-all duration-500 dark:bg-sky-400"
            style={{
              width: `${Math.round(
                ((currentIdx + (wordDone ? 1 : 0)) / Math.max(1, items.length)) * 100
              )}%`,
            }}
          />
        </div>
        <p className="text-[11px] text-[#4F6E8C] dark:text-slate-400">{subtitle}</p>
      </div>

      {/* Prompt Card: ONLY Furigana & Meaning (Kanji hidden before completion!) */}
      <div className="rounded-2xl border border-[#DCECF8] bg-gradient-to-br from-[#F0F9FF] to-[#E5F2FC]/80 p-5 text-center dark:border-slate-700 dark:from-slate-800/80 dark:to-slate-900/80">
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#0284C7] dark:text-sky-300">
          <span>
            {currentItem.isCompound
              ? `Kata Gabungan (Jukugo) · ${totalKanjiBoxes} Kanji`
              : 'Kanji Tunggal'}
          </span>
          <span>· Bab {currentItem.chapter}</span>
        </div>

        <p className="font-jp mt-2 break-words text-3xl font-bold tracking-wide text-[#0F2942] sm:text-4xl dark:text-white">
          {currentItem.reading}
        </p>

        <p className="mt-1.5 text-sm font-semibold text-[#294B6A] sm:text-base dark:text-slate-200">
          Arti: <span className="text-[#0369A1] dark:text-sky-300">{currentItem.meaning}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() =>
              isPlaying
                ? onStopAudio()
                : onSpeak(currentItem.reading, audioId, 0.85)
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white bg-white/90 px-3.5 text-xs font-semibold text-[#0284C7] shadow-sm hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
          >
            {isPlaying ? (
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isPlaying ? 'Stop Audio' : 'Dengar Pelafalan'}
          </button>

          {wordDone && (
            <span className="font-jp inline-flex min-h-[38px] items-center rounded-xl bg-emerald-100 px-3.5 text-lg font-bold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
              {currentItem.word}
            </span>
          )}
        </div>
      </div>

      {/* Horizontal Multi-Kanji Canvas Row (1 box per Kanji character) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6E8C] dark:text-slate-400">
          <span>
            {wordDone
              ? 'Semua kotak selesai ditulis!'
              : `Tulis mulai dari kotak kiri (sedang aktif: Kotak ${activeKanjiIdx + 1} dari ${totalKanjiBoxes})`}
          </span>
          <span className="tabular-nums font-semibold">
            Kesalahan:{' '}
            <strong
              className={
                questionMistakes === 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {questionMistakes}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3.5">
          {indexedParts.map((part, i) => {
            if (!part.isKanji) {
              return (
                <span
                  key={`kana-${part.char}-${i}`}
                  className="font-jp mt-5 flex h-12 min-w-[34px] items-center justify-center rounded-xl border border-dashed border-[#9ACCF0] bg-[#F4F9FD] px-2 text-xl font-bold text-[#0F2942] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                >
                  {part.char}
                </span>
              );
            }

            const kIdx = part.kanjiIndex;
            const boxStatus: 'locked' | 'active' | 'done' = wordDone || kIdx < activeKanjiIdx
              ? 'done'
              : kIdx === activeKanjiIdx
                ? 'active'
                : 'locked';

            return (
              <StrokeQuizCanvas
                key={`box-${currentItem.id}-${kIdx}`}
                character={part.char}
                boxIndex={kIdx}
                totalBoxes={totalKanjiBoxes}
                status={boxStatus}
                sizeClass={boxSizeClass}
                forceHint={kIdx === activeKanjiIdx && forceHintToken > 0}
                resetToken={resetToken}
                replayToken={replayToken}
                onStrokeFeedback={(info) => {
                  if (info.ok) {
                    if (info.strokeNumber < info.totalStrokes) {
                      setFeedbackBanner({
                        tone: 'ok',
                        text: `Benar! Goresan ${info.strokeNumber}/${info.totalStrokes} terkunci rapi.`,
                      });
                    }
                  } else {
                    setQuestionMistakes((m) => m + 1);
                    setFeedbackBanner({
                      tone: info.hintShown ? 'warn' : 'error',
                      text: info.hintShown
                        ? 'Salah 2x berturut-turut — ikuti bayangan petunjuk goresan di kotak!'
                        : `Urutan/arah kurang tepat (${info.strokeNumber}/${info.totalStrokes}). Coba lagi ya!`,
                    });
                  }
                }}
                onComplete={(res) => handleBoxComplete(kIdx, res)}
              />
            );
          })}
        </div>
      </div>

      {/* Live Stroke Feedback */}
      {feedbackBanner && !wordDone && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-2.5 text-center text-xs font-semibold ${
            feedbackBanner.tone === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
              : feedbackBanner.tone === 'warn'
                ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/40 dark:bg-sky-950/40 dark:text-sky-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Action Controls */}
      {!wordDone ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setForceHintToken((t) => t + 1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-4 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
          >
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            Petunjuk Goresan
          </button>
          <button
            type="button"
            onClick={handleResetWord}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#4F6E8C] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Ulangi Soal Ini
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-[#CFE5F7] bg-[#F8FBFE] p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {wordPassed ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 text-amber-500" aria-hidden="true" />
              )}
              <span
                className={`text-sm font-bold ${
                  wordPassed
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {wordPassed ? 'Benar!' : 'Kurang Tepat'}
              </span>
            </div>
            <span className="text-xs font-medium text-[#4F6E8C] tabular-nums dark:text-slate-400">
              Total kesalahan: {questionMistakes}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#294B6A] dark:text-slate-300">
            {currentItem.explanation}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setReplayToken((t) => t + 1)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Putar Animasi Urutan
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1]"
            >
              {currentIdx + 1 >= items.length ? 'Lihat Skor Akhir' : 'Soal Berikutnya →'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
