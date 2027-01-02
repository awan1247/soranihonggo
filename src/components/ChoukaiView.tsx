import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import { ChapterPicker } from './ChapterPicker';
import { EmptyChapterState } from './EmptyChapterState';
import { RubyText } from './RubyText';

interface ChoukaiViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  onAnswerQuestion?: (questionKey: string) => void;
}

export function ChoukaiView({
  selectedChapter,
  onSelectChapter,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  onAnswerQuestion,
}: ChoukaiViewProps) {
  const chapterData = MINNA_CHAPTERS[selectedChapter];
  const mondaiList = chapterData?.choukai ?? [];

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [speed, setSpeed] = useState<'normal' | 'slow'>('normal');
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedTranscripts, setRevealedTranscripts] = useState<Record<string, boolean>>({});

  const safeIdx = mondaiList.length > 0 ? Math.min(selectedIdx, mondaiList.length - 1) : 0;
  const item = mondaiList[safeIdx];

  const audioId = item ? `choukai-${item.id}` : '';
  const isPlaying = item ? activeAudioId === audioId : false;
  const playCount = item ? (playCounts[item.id] ?? 0) : 0;
  const chosenOption = item ? selectedAnswers[item.id] : undefined;
  const isAnswered = typeof chosenOption === 'number';
  const isCorrect =
    Boolean(item) && isAnswered && chosenOption === item.question.correctIndex;
  const isTranscriptVisible = item ? Boolean(revealedTranscripts[item.id]) : false;

  const handlePlay = () => {
    if (!item) return;
    if (isPlaying) {
      onStopAudio();
      return;
    }
    setPlayCounts((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
    onSpeak(item.scriptJa, audioId, speed === 'slow' ? 0.62 : 0.95);
  };

  const answeredCount = mondaiList.filter(
    (m) => typeof selectedAnswers[m.id] === 'number'
  ).length;
  const progressPct =
    mondaiList.length > 0
      ? Math.round((answeredCount / mondaiList.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Minna no Nihongo · Latihan Mendengarkan (Mondai)
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Choukai
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Dengarkan audio tanpa melihat transkrip terlebih dahulu, lalu jawab pertanyaannya.
          </p>
        </div>

        <ChapterPicker
          label="choukai"
          chapters={MINNA_CHAPTER_LIST}
          selectedChapter={selectedChapter}
          onSelectChapter={(ch) => {
            onStopAudio();
            setSelectedIdx(0);
            onSelectChapter(ch);
          }}
        />
      </div>

      {!chapterData || !item ? (
        <EmptyChapterState
          bookLabel="Minna no Nihongo"
          chapter={selectedChapter}
          hintFileName={`bab${String(selectedChapter).padStart(2, '0')}.ts`}
          onJumpToSample={() => onSelectChapter(1)}
        />
      ) : (
        <>
          {/* Sticky Top Progress Bar */}
          <div className="sticky top-[68px] z-20 rounded-2xl border border-[#CFE5F7] bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md transition-colors dark:border-slate-700/70 dark:bg-slate-900/90 dark:shadow-none">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
              <span className="text-[#0F2942] dark:text-slate-100">
                Mondai {safeIdx + 1} / {mondaiList.length}
              </span>
              <span className="text-[#0369A1] dark:text-sky-300">
                Terjawab {answeredCount}/{mondaiList.length} ({progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progressPct === 100
                    ? 'bg-[#059669] dark:bg-emerald-400'
                    : 'bg-[#0284C7] dark:bg-sky-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Mondai Selector */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="Pilih Mondai"
          >
            {mondaiList.map((ex, idx) => {
              const active = idx === safeIdx;
              const done = typeof selectedAnswers[ex.id] === 'number';
              return (
                <button
                  key={ex.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    onStopAudio();
                    setSelectedIdx(idx);
                  }}
                  className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                      : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Mondai {idx + 1}
                  {done ? ' · Selesai' : ''}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Audio Stage + Transcript */}
            <div className="space-y-5 lg:col-span-6">
              <div className="rounded-3xl border border-[#CFE5F7] bg-white p-6 text-center shadow-sm shadow-[#0284C7]/5 sm:p-8 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF4FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                  <Headphones className="h-8 w-8" aria-hidden="true" />
                </div>

                <h2 className="mt-4 text-lg font-bold text-[#0F2942] dark:text-slate-100">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
                  {item.context}
                </p>

                {/* Speed Toggle */}
                <div
                  className="mx-auto mt-6 inline-flex rounded-xl bg-[#EAF4FC] p-1 dark:bg-slate-800"
                  role="group"
                  aria-label="Kecepatan audio"
                >
                  <button
                    type="button"
                    onClick={() => setSpeed('normal')}
                    className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors ${
                      speed === 'normal'
                        ? 'bg-white text-[#0F2942] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                        : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    Normal (1x)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpeed('slow')}
                    className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors ${
                      speed === 'slow'
                        ? 'bg-white text-[#0F2942] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                        : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    Lambat (0.6x)
                  </button>
                </div>

                <div className="mt-5 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePlay}
                    className={`inline-flex min-h-[52px] w-full max-w-xs items-center justify-center gap-2.5 rounded-2xl px-6 text-sm font-semibold transition-colors ${
                      isPlaying
                        ? 'bg-[#0369A1] text-white dark:bg-sky-700'
                        : 'bg-[#0284C7] text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                        Hentikan Audio
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                        Putar Audio
                      </>
                    )}
                  </button>

                  <p className="text-xs text-[#4F6E8C] tabular-nums dark:text-slate-400">
                    {isPlaying
                      ? `Sedang memutar · Kecepatan ${speed === 'slow' ? 'Lambat' : 'Normal'}`
                      : playCount > 0
                      ? `Diputar ${playCount} kali`
                      : 'Tekan tombol untuk mendengarkan audio'}
                  </p>
                </div>
              </div>

              {/* Transcript & Meaning Toggle */}
              <div className="rounded-3xl border border-[#CFE5F7] bg-white p-5 dark:border-slate-700/70 dark:bg-slate-900/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedTranscripts((prev) => ({
                        ...prev,
                        [item.id]: !isTranscriptVisible,
                      }))
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-4 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                  >
                    {isTranscriptVisible ? (
                      <>
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        Sembunyikan Transkrip & Arti
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        Lihat Transkrip & Arti
                      </>
                    )}
                  </button>

                  {isTranscriptVisible && (
                    <button
                      type="button"
                      onClick={onToggleFurigana}
                      className="min-h-[40px] rounded-xl px-3 text-xs font-medium text-[#0284C7] hover:bg-[#EAF4FC] dark:text-sky-400 dark:hover:bg-slate-800"
                    >
                      {showFurigana ? 'Sembunyikan Hiragana' : 'Tampilkan Hiragana'}
                    </button>
                  )}
                </div>

                {isTranscriptVisible ? (
                  <div className="mt-4 space-y-2 border-t border-[#EAF4FC] pt-4 dark:border-slate-800">
                    <p className="text-lg leading-loose text-[#0F2942] dark:text-slate-100">
                      <RubyText
                        segments={item.scriptSegments}
                        showFurigana={showFurigana}
                      />
                    </p>
                    <p className="text-xs text-[#4F6E8C] dark:text-slate-400">
                      {item.romaji}
                    </p>
                    <p className="pt-1 text-sm text-[#294B6A] dark:text-slate-300">
                      {item.translationId}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[#4F6E8C] dark:text-slate-400">
                    Transkrip disembunyikan di awal agar Anda dapat melatih pendengaran.
                  </p>
                )}
              </div>
            </div>

            {/* Comprehension Question */}
            <div className="rounded-3xl border border-[#CFE5F7] bg-white p-6 shadow-sm shadow-[#0284C7]/5 lg:col-span-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
              <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
                Kuis Choukai · Pertanyaan Pemahaman Audio
              </p>
              <h3 className="mt-2 text-lg font-bold text-[#0F2942] dark:text-slate-100">
                {item.question.question}
              </h3>

              <div className="mt-5 space-y-3">
                {item.question.options.map((option, idx) => {
                  const selected = chosenOption === idx;
                  const isCorrectOption = idx === item.question.correctIndex;

                  let styleClass =
                    'border-[#CFE5F7] bg-[#F8FBFE] text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800';
                  if (isAnswered) {
                    if (isCorrectOption) {
                      styleClass =
                        'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46] scale-[1.01] dark:border-emerald-500/60 dark:bg-emerald-950/45 dark:text-emerald-200';
                    } else if (selected && !isCorrectOption) {
                      styleClass =
                        'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/60 dark:bg-rose-950/45 dark:text-rose-200';
                    } else {
                      styleClass =
                        'border-[#E5F1FA] bg-white text-[#4F6E8C] opacity-70 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => {
                        if (isAnswered) return;
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [item.id]: idx,
                        }));
                        onAnswerQuestion?.(`choukai-${item.id}`);
                      }}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all duration-300 disabled:cursor-default ${styleClass}`}
                    >
                      <span>
                        <span className="mr-2 font-semibold">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {option}
                      </span>
                      {isAnswered && isCorrectOption && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0 text-[#059669] dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      )}
                      {isAnswered && selected && !isCorrectOption && (
                        <XCircle
                          className="h-5 w-5 shrink-0 text-[#DC2626] dark:text-rose-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`animate-feedback-pop mt-5 rounded-2xl p-4 text-sm ${
                    isCorrect
                      ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200'
                  }`}
                >
                  <p className="font-semibold">
                    {isCorrect ? 'Jawaban Benar!' : 'Belum Tepat'}
                  </p>
                  <p className="mt-1 leading-relaxed">
                    {item.question.explanation}
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
