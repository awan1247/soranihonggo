import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import { ChapterPicker } from './ChapterPicker';
import { EmptyChapterState } from './EmptyChapterState';
import { RubyText } from './RubyText';

interface DokkaiViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  onAnswerQuestion?: (questionKey: string) => void;
}

export function DokkaiView({
  selectedChapter,
  onSelectChapter,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  onAnswerQuestion,
}: DokkaiViewProps) {
  const chapterData = MINNA_CHAPTERS[selectedChapter];
  const passage = chapterData?.dokkai;
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const audioId = passage ? `dokkai-full-${selectedChapter}` : '';
  const isPlaying = Boolean(passage) && activeAudioId === audioId;

  const totalQuestions = passage?.questions.length ?? 0;
  const answeredCount = passage
    ? passage.questions.filter((q) => typeof answers[q.id] === 'number').length
    : 0;
  const progressPct =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Minna no Nihongo · Pemahaman Bacaan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Dokkai
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Teks bacaan pendek sesuai tata bahasa bab terkait, kosakata sulit, dan soal latihan.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleFurigana}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
            showFurigana
              ? 'bg-[#0284C7] text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500'
              : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800'
          }`}
        >
          {showFurigana ? (
            <>
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              Sembunyikan Hiragana
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" aria-hidden="true" />
              Tampilkan Hiragana
            </>
          )}
        </button>
      </div>

      {/* Chapter Picker */}
      <ChapterPicker
        label="dokkai"
        chapters={MINNA_CHAPTER_LIST}
        selectedChapter={selectedChapter}
        onSelectChapter={(ch) => {
          onStopAudio();
          onSelectChapter(ch);
        }}
      />

      {!chapterData || !passage ? (
        <EmptyChapterState
          bookLabel="Minna no Nihongo"
          chapter={selectedChapter}
          hintFileName={`bab${String(selectedChapter).padStart(2, '0')}.ts`}
          onJumpToSample={() => onSelectChapter(1)}
        />
      ) : (
        <div className="space-y-4">
          {totalQuestions > 0 && (
            <div className="sticky top-[68px] z-20 rounded-2xl border border-[#CFE5F7] bg-white/95 px-4 py-3 shadow-sm backdrop-blur-md transition-colors dark:border-slate-700/70 dark:bg-slate-900/90 dark:shadow-none">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold tabular-nums">
                <span className="text-[#0F2942] dark:text-slate-100">
                  Pemahaman Bacaan · {totalQuestions} Soal
                </span>
                <span className="text-[#0369A1] dark:text-sky-300">
                  Terjawab {answeredCount}/{totalQuestions} ({progressPct}%)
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
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Reading Passage + Difficult Vocabulary */}
            <div className="space-y-5 lg:col-span-7">
              <article className="overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-7 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAF4FC] pb-4 dark:border-slate-800">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {passage.levelNote}
                    </p>
                    <h2 className="mt-1 break-words text-xl font-bold text-sky-950 dark:text-slate-100">
                      {passage.title}
                    </h2>
                    <p className="font-jp mt-0.5 break-words text-sm font-medium text-[#0284C7] [overflow-wrap:anywhere] dark:text-sky-400">
                      {passage.titleJa}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      isPlaying
                        ? onStopAudio()
                        : onSpeak(passage.fullAudioText, audioId, 0.88)
                    }
                    className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                      isPlaying
                        ? 'bg-[#0369A1] text-white dark:bg-sky-600'
                        : 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8] dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/50'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Hentikan
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        Bacakan Teks
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-5 space-y-5">
                  {passage.paragraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className="break-words text-base leading-[2.3] text-sky-950 [overflow-wrap:anywhere] sm:text-xl sm:leading-[2.35] dark:text-slate-100"
                    >
                      <RubyText
                        segments={para.segments}
                        showFurigana={showFurigana}
                      />
                    </p>
                  ))}
                </div>
              </article>

              {/* Difficult Vocabulary List */}
              <section className="overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80">
                <div className="mb-4">
                  <h3 className="text-base font-bold text-[#0F2942] dark:text-slate-100">
                    Daftar Kosakata Sulit
                  </h3>
                  <p className="mt-0.5 text-xs text-[#4F6E8C] dark:text-slate-400">
                    Ketuk ikon speaker untuk mendengarkan pelafalan.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {passage.vocabulary.map((v) => {
                    const vAudioId = `dokkai-vocab-${selectedChapter}-${v.word}`;
                    const vPlaying = activeAudioId === vAudioId;
                    return (
                      <div
                        key={v.word}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4F9FD] px-3.5 py-2.5 dark:bg-slate-800/70"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <span className="font-jp text-base font-bold text-[#0F2942] dark:text-slate-100">
                              {v.word}
                            </span>
                            {showFurigana && (
                              <span className="font-jp text-xs text-[#0284C7] dark:text-sky-400">
                                {v.reading}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#294B6A] dark:text-slate-300">
                            {v.meaning}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            vPlaying
                              ? onStopAudio()
                              : onSpeak(v.reading || v.word, vAudioId)
                          }
                          aria-label={`Dengar kosakata ${v.word}`}
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            vPlaying
                              ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                              : 'bg-white text-[#0284C7] hover:bg-[#EAF4FC] dark:bg-slate-900 dark:text-sky-400 dark:hover:bg-slate-700'
                          }`}
                        >
                          {vPlaying ? (
                            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Comprehension Questions */}
            <div className="space-y-4 lg:col-span-5">
              {passage.questions.map((q, qIdx) => {
                const chosen = answers[q.id];
                const isAnswered = typeof chosen === 'number';
                const isCorrect = isAnswered && chosen === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none"
                  >
                    <p className="text-xs font-medium text-[#0284C7] tabular-nums dark:text-sky-400">
                      Pertanyaan {qIdx + 1} dari {passage.questions.length}
                    </p>
                    <h3 className="mt-1.5 text-base font-bold text-[#0F2942] dark:text-slate-100">
                      {q.question}
                    </h3>

                    <div className="mt-4 space-y-2.5">
                      {q.options.map((opt, optIdx) => {
                        const selected = chosen === optIdx;
                        const rightOption = optIdx === q.correctIndex;

                        let styleClass =
                          'border-[#CFE5F7] bg-[#F8FBFE] text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800';
                        if (isAnswered) {
                          if (rightOption) {
                            styleClass =
                              'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46] scale-[1.01] dark:border-emerald-500/60 dark:bg-emerald-950/45 dark:text-emerald-200';
                          } else if (selected && !rightOption) {
                            styleClass =
                              'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/60 dark:bg-rose-950/45 dark:text-rose-200';
                          } else {
                            styleClass =
                              'border-[#E5F1FA] bg-white text-[#4F6E8C] opacity-70 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500';
                          }
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => {
                              if (isAnswered) return;
                              setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                              onAnswerQuestion?.(`dokkai-${selectedChapter}-${q.id}`);
                            }}
                            className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-all duration-300 disabled:cursor-default ${styleClass}`}
                          >
                            <span>
                              <span className="mr-2 font-semibold">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              {opt}
                            </span>
                            {isAnswered && rightOption && (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-[#059669] dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            )}
                            {isAnswered && selected && !rightOption && (
                              <XCircle
                                className="h-4 w-4 shrink-0 text-[#DC2626] dark:text-rose-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`animate-feedback-pop mt-4 rounded-2xl p-3.5 text-xs leading-relaxed ${
                          isCorrect
                            ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : 'border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200'
                        }`}
                      >
                        <p className="font-semibold">
                          {isCorrect ? 'Benar!' : 'Belum Tepat'}
                        </p>
                        <p className="mt-1">{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
