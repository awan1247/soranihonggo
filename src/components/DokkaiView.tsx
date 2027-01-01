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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7]">
            Minna no Nihongo · Pemahaman Bacaan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl">
            Dokkai
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C]">
            Teks bacaan pendek sesuai tata bahasa bab terkait, kosakata sulit, dan soal latihan.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleFurigana}
          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
            showFurigana
              ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
              : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC]'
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Reading Passage + Difficult Vocabulary */}
          <div className="space-y-5 lg:col-span-7">
            <article className="rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EAF4FC] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#4F6E8C]">
                    {passage.levelNote}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-[#0F2942]">
                    {passage.title}
                  </h2>
                  <p className="font-jp mt-0.5 text-sm font-medium text-[#0284C7]">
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
                      ? 'bg-[#0369A1] text-white'
                      : 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8]'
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
                    className="text-lg leading-[2.3] text-[#0F2942] sm:text-xl sm:leading-[2.35]"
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
            <section className="rounded-3xl border border-[#CFE5F7] bg-white p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-base font-bold text-[#0F2942]">
                  Daftar Kosakata Sulit
                </h3>
                <p className="mt-0.5 text-xs text-[#4F6E8C]">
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
                      className="flex items-center justify-between gap-2 rounded-2xl bg-[#F4F9FD] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="font-jp text-base font-bold text-[#0F2942]">
                            {v.word}
                          </span>
                          {showFurigana && (
                            <span className="font-jp text-xs text-[#0284C7]">
                              {v.reading}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#294B6A]">{v.meaning}</p>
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
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-white text-[#0284C7] hover:bg-[#EAF4FC]'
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
                  className="rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-6"
                >
                  <p className="text-xs font-medium text-[#0284C7] tabular-nums">
                    Pertanyaan {qIdx + 1} dari {passage.questions.length}
                  </p>
                  <h3 className="mt-1.5 text-base font-bold text-[#0F2942]">
                    {q.question}
                  </h3>

                  <div className="mt-4 space-y-2.5">
                    {q.options.map((opt, optIdx) => {
                      const selected = chosen === optIdx;
                      const rightOption = optIdx === q.correctIndex;

                      let styleClass =
                        'border-[#CFE5F7] bg-[#F8FBFE] text-[#0F2942] hover:bg-[#EAF4FC]';
                      if (isAnswered) {
                        if (rightOption) {
                          styleClass = 'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46]';
                        } else if (selected && !rightOption) {
                          styleClass = 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]';
                        } else {
                          styleClass = 'border-[#E5F1FA] bg-white text-[#4F6E8C]';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                            onAnswerQuestion?.(`dokkai-${selectedChapter}-${q.id}`);
                          }}
                          className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${styleClass}`}
                        >
                          <span>
                            <span className="mr-2 font-semibold">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            {opt}
                          </span>
                          {isAnswered && rightOption && (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-[#059669]"
                              aria-hidden="true"
                            />
                          )}
                          {isAnswered && selected && !rightOption && (
                            <XCircle
                              className="h-4 w-4 shrink-0 text-[#DC2626]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`mt-4 rounded-2xl p-3.5 text-xs leading-relaxed ${
                        isCorrect
                          ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                          : 'border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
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
      )}
    </div>
  );
}
