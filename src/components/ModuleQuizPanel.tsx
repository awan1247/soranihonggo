import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RotateCcw,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { ModuleQuizQuestion } from '../types';
import { RubyText } from './RubyText';

interface ModuleQuizPanelProps {
  title: string;
  subtitle: string;
  questions: ModuleQuizQuestion[];
  showFurigana: boolean;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  onBack: () => void;
  defaultHideQuestionFurigana?: boolean;
  showLocalFuriganaToggle?: boolean;
  onRestart?: () => void;
  onQuizComplete?: (result: {
    score: number;
    correctCount: number;
    total: number;
  }) => void;
  backLabel?: string;
}

export function ModuleQuizPanel({
  title,
  subtitle,
  questions,
  showFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  onBack,
  defaultHideQuestionFurigana = false,
  showLocalFuriganaToggle = false,
  onRestart,
  onQuizComplete,
  backLabel = 'Kembali Belajar',
}: ModuleQuizPanelProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [localShowFurigana, setLocalShowFurigana] = useState(
    !defaultHideQuestionFurigana && showFurigana
  );

  const firstQuestionId = questions[0]?.id ?? '';
  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setSubmitted(false);
    setLocalShowFurigana(defaultHideQuestionFurigana ? false : showFurigana);
  }, [firstQuestionId, defaultHideQuestionFurigana]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (defaultHideQuestionFurigana) {
      setLocalShowFurigana(false);
    }
  }, [currentIdx, defaultHideQuestionFurigana]);

  const effectiveShowFurigana = showLocalFuriganaToggle
    ? localShowFurigana
    : showFurigana;

  const total = questions.length;
  const currentQ = questions[Math.min(currentIdx, Math.max(0, total - 1))];
  const answeredCount = questions.filter(
    (q) => typeof answers[q.id] === 'number'
  ).length;
  const correctCount = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  const handleRestart = () => {
    onStopAudio();
    setAnswers({});
    setCurrentIdx(0);
    setSubmitted(false);
    if (defaultHideQuestionFurigana) {
      setLocalShowFurigana(false);
    }
    onRestart?.();
  };

  if (!currentQ) {
    return (
      <div className="rounded-3xl border border-[#CFE5F7] bg-white p-8 text-center dark:border-slate-700/80 dark:bg-[#131D31]">
        <p className="text-sm text-[#4F6E8C] dark:text-slate-300">
          Belum ada soal untuk bagian ini.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white hover:bg-[#0369A1]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-[#CFE5F7] bg-white p-6 text-center shadow-sm shadow-[#0284C7]/5 dark:border-slate-700/80 dark:bg-[#131D31] sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-medium text-[#0284C7] dark:text-sky-300">
            {title}
          </p>
          <p className="mt-1 text-5xl font-bold text-[#0F2942] tabular-nums dark:text-white">
            {score}
          </p>
          <p className="mt-2 text-sm text-[#4F6E8C] tabular-nums dark:text-slate-300">
            {correctCount} dari {total} jawaban benar
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Ulangi Kuis
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-5 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {backLabel}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const right = picked === q.correctIndex;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#CFE5F7] bg-white p-5 dark:border-slate-700/80 dark:bg-[#131D31]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#4F6E8C] tabular-nums dark:text-slate-400">
                    Soal {idx + 1}
                    {q.chapterLabel ? ` · ${q.chapterLabel}` : ''}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      right
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {right ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Benar
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Salah
                      </>
                    )}
                  </span>
                </div>

                <p className="mt-1.5 text-sm font-semibold text-[#0F2942] dark:text-slate-100">
                  {q.prompt}
                </p>

                {(q.japaneseSegments || q.japaneseText) && (
                  <p className="font-jp mt-2 text-lg font-bold leading-loose text-[#0369A1] dark:text-sky-300">
                    {q.japaneseSegments ? (
                      <RubyText segments={q.japaneseSegments} showFurigana={true} />
                    ) : (
                      q.japaneseText
                    )}
                  </p>
                )}

                <p className="mt-2 text-xs text-[#4F6E8C] dark:text-slate-300">
                  Jawaban Anda:{' '}
                  <strong
                    className={
                      right
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }
                  >
                    {typeof picked === 'number' ? q.options[picked] : '-'}
                  </strong>
                  {!right && (
                    <>
                      {' '}
                      · Jawaban benar:{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {q.options[q.correctIndex]}
                      </strong>
                    </>
                  )}
                </p>

                <p className="mt-2.5 rounded-xl bg-[#F4F9FD] px-3.5 py-2.5 text-xs leading-relaxed text-[#294B6A] dark:bg-slate-800/80 dark:text-slate-300">
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const audioId = `modquiz-${currentQ.id}`;
  const isPlaying = activeAudioId === audioId;
  const chosen = answers[currentQ.id];
  const isAnswered = typeof chosen === 'number';
  const isCurrentCorrect = isAnswered && chosen === currentQ.correctIndex;
  const progressPct = Math.round(((currentIdx + 1) / total) * 100);
  const answeredPct = Math.round((answeredCount / total) * 100);
  const allAnswered = answeredCount === total;
  const showAudioBtn =
    Boolean(currentQ.audioText) &&
    (!currentQ.hideAudioBeforeReveal || effectiveShowFurigana || isAnswered);

  return (
    <div className="space-y-5">
      {/* Pinned top progress bar */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-[#DCECF8] bg-[#F4F9FD]/92 px-4 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1220]/92 sm:-mx-6 sm:rounded-2xl sm:border sm:px-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4F6E8C] tabular-nums dark:text-slate-300">
          <span className="truncate font-semibold text-[#0F2942] dark:text-slate-100">
            Soal {currentIdx + 1}/{total}
            {currentQ.chapterLabel ? ` · ${currentQ.chapterLabel}` : ''}
          </span>
          <span className="shrink-0">
            Terjawab <strong className="text-[#0284C7] dark:text-sky-300">{answeredCount}/{total}</strong> ({answeredPct}%)
          </span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              allAnswered ? 'bg-emerald-500' : 'bg-[#0284C7] dark:bg-sky-400'
            }`}
            style={{ width: `${Math.max(progressPct, answeredPct)}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F2942] dark:text-white">
            {title}
          </h2>
          <p className="text-xs text-[#4F6E8C] dark:text-slate-400">
            {subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3.5 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {backLabel}
        </button>
      </div>

      {/* Question card */}
      <div className="rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 transition-colors dark:border-slate-700/80 dark:bg-[#131D31] sm:p-7">
        <p className="text-base font-bold text-[#0F2942] dark:text-white">
          {currentQ.prompt}
        </p>

        {(currentQ.japaneseSegments ||
          currentQ.japaneseText ||
          currentQ.audioText) && (
          <div
            className={`mt-4 rounded-2xl bg-[#EAF4FC] px-4 py-5 dark:bg-slate-800/80 ${
              currentQ.displayLarge
                ? 'flex flex-col items-center justify-center gap-3 text-center'
                : 'flex flex-wrap items-center justify-between gap-3'
            }`}
          >
            {showLocalFuriganaToggle && (
              <button
                type="button"
                onClick={() => setLocalShowFurigana((prev) => !prev)}
                aria-pressed={localShowFurigana}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[11px] font-semibold transition-colors ${
                  localShowFurigana
                    ? 'bg-[#0284C7] text-white'
                    : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#F4F9FD] dark:border-slate-600 dark:bg-slate-900 dark:text-sky-300'
                }`}
              >
                {localShowFurigana ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {localShowFurigana
                  ? 'Sembunyikan Furigana'
                  : 'Tampilkan Furigana'}
              </button>
            )}

            <div
              className={`font-jp font-bold text-[#0F2942] dark:text-white ${
                currentQ.displayLarge
                  ? (currentQ.japaneseText?.length ?? 0) <= 2
                    ? 'text-5xl leading-relaxed tracking-wide sm:text-6xl'
                    : 'text-3xl leading-loose tracking-wide sm:text-5xl'
                  : 'text-2xl leading-loose sm:text-3xl'
              }`}
            >
              {currentQ.japaneseSegments ? (
                <RubyText
                  segments={currentQ.japaneseSegments}
                  showFurigana={effectiveShowFurigana || isAnswered}
                />
              ) : (
                currentQ.japaneseText
              )}
            </div>

            {(effectiveShowFurigana || isAnswered) && currentQ.furiganaHint && (
              <p className="font-jp text-xs font-medium text-[#0369A1] dark:text-sky-300">
                {currentQ.furiganaHint}
              </p>
            )}

            {showAudioBtn && currentQ.audioText && (
              <button
                type="button"
                onClick={() =>
                  isPlaying
                    ? onStopAudio()
                    : onSpeak(currentQ.audioText!, audioId, 0.9)
                }
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                  isPlaying
                    ? 'bg-[#0369A1] text-white'
                    : 'bg-white text-[#0284C7] hover:bg-[#F4F9FD] dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-700'
                }`}
              >
                {isPlaying ? (
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
                {isPlaying ? 'Stop' : 'Dengar'}
              </button>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentQ.options.map((opt, idx) => {
            const selected = chosen === idx;
            const isCorrectOption = idx === currentQ.correctIndex;

            let optionStyle =
              'border-[#CFE5F7] bg-[#F8FBFE] text-[#0F2942] hover:border-[#9ACCF0] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800';
            let badgeStyle =
              'border border-[#CFE5F7] bg-white text-[#0369A1] dark:border-slate-600 dark:bg-slate-900 dark:text-sky-300';

            if (isAnswered) {
              if (isCorrectOption) {
                optionStyle =
                  'border-emerald-400 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-300/70 dark:border-emerald-500/70 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30';
                badgeStyle = 'bg-emerald-600 text-white';
              } else if (selected && !isCorrectOption) {
                optionStyle =
                  'border-rose-400 bg-rose-50 text-rose-900 ring-1 ring-rose-300/70 dark:border-rose-500/70 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/30';
                badgeStyle = 'bg-rose-600 text-white';
              } else {
                optionStyle =
                  'border-[#E5F1FA] bg-white/70 text-[#6B87A3] dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500';
                badgeStyle =
                  'border border-[#DCECF8] bg-white text-[#6B87A3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500';
              }
            }

            return (
              <button
                key={`${currentQ.id}-${idx}`}
                type="button"
                disabled={isAnswered}
                onClick={() => {
                  if (isAnswered) return;
                  setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }));
                }}
                className={`flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all duration-300 ${optionStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors duration-300 ${badgeStyle}`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="font-jp">{opt}</span>
                </div>
                {isAnswered && isCorrectOption && (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                )}
                {isAnswered && selected && !isCorrectOption && (
                  <XCircle
                    className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Soft instant feedback panel */}
        {isAnswered && (
          <div
            role="status"
            className={`animate-feedback-pop mt-5 rounded-2xl border p-4 text-sm transition-colors duration-300 ${
              isCurrentCorrect
                ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/12 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/12 dark:text-rose-200'
            }`}
          >
            <p className="font-bold">
              {isCurrentCorrect ? 'Jawaban Benar!' : 'Belum Tepat'}
            </p>
            <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
              {currentQ.explanation}
            </p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
          className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Sebelumnya
        </button>

        {currentIdx < total - 1 ? (
          <button
            type="button"
            onClick={() =>
              setCurrentIdx((prev) => Math.min(total - 1, prev + 1))
            }
            className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1]"
          >
            Berikutnya
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={() => {
              onStopAudio();
              setSubmitted(true);
              onQuizComplete?.({ score, correctCount, total });
            }}
            className="inline-flex min-h-[46px] items-center rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1] disabled:opacity-50"
          >
            {allAnswered
              ? 'Selesai & Lihat Skor'
              : `Jawab Semua (${answeredCount}/${total})`}
          </button>
        )}
      </div>
    </div>
  );
}
