import { useState } from 'react';
import { ClipboardCheck, Eye, EyeOff, Square, Volume2 } from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import { ChapterPicker } from './ChapterPicker';
import { EmptyChapterState } from './EmptyChapterState';
import { ModuleQuizPanel } from './ModuleQuizPanel';
import { RubyText } from './RubyText';

interface BunpouViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
  onQuizComplete?: (result: {
    module: 'bunpou';
    label: string;
    score: number;
    correctCount: number;
    total: number;
    chapter?: number;
  }) => void;
}

export function BunpouView({
  selectedChapter,
  onSelectChapter,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
  onQuizComplete,
}: BunpouViewProps) {
  const chapterData = MINNA_CHAPTERS[selectedChapter];
  const [cardOverrides, setCardOverrides] = useState<Record<string, boolean>>({});
  const [quizMode, setQuizMode] = useState(false);

  const getCardFurigana = (id: string) => {
    if (Object.prototype.hasOwnProperty.call(cardOverrides, id)) {
      return cardOverrides[id];
    }
    return showFurigana;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Minna no Nihongo · Tata Bahasa
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Bunpou
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Daftar pola kalimat per bab lengkap dengan penjelasan, contoh audio, dan kuis partikel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCardOverrides({});
              onToggleFurigana();
            }}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              showFurigana
                ? 'border border-[#CFE5F7] bg-[#E5F1FA] text-[#0369A1] dark:border-sky-500/40 dark:bg-sky-950/50 dark:text-sky-300'
                : 'border border-[#CFE5F7] bg-white text-[#4F6E8C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
            }`}
          >
            {showFurigana ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
            Furigana
          </button>

          {chapterData && (
            <button
              type="button"
              onClick={() => {
                onStopAudio();
                setQuizMode((prev) => !prev);
              }}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {quizMode ? 'Kembali ke Materi' : 'Kuis Bunpou'}
            </button>
          )}
        </div>
      </div>

      {/* Chapter Picker */}
      <ChapterPicker
        label="bunpou"
        chapters={MINNA_CHAPTER_LIST}
        selectedChapter={selectedChapter}
        onSelectChapter={(ch) => {
          onStopAudio();
          setCardOverrides({});
          setQuizMode(false);
          onSelectChapter(ch);
        }}
      />

      {!chapterData ? (
        <EmptyChapterState
          bookLabel="Minna no Nihongo"
          chapter={selectedChapter}
          hintFileName={`bab${String(selectedChapter).padStart(2, '0')}.ts`}
          onJumpToSample={() => onSelectChapter(1)}
        />
      ) : quizMode ? (
        <ModuleQuizPanel
          title={`Kuis Bunpou · Bab ${chapterData.chapter}`}
          subtitle="Soal melengkapi partikel dan pola kalimat Minna no Nihongo bab ini."
          questions={chapterData.bunpouQuiz}
          showFurigana={showFurigana}
          activeAudioId={activeAudioId}
          onSpeak={onSpeak}
          onStopAudio={onStopAudio}
          onBack={() => setQuizMode(false)}
          onQuizComplete={
            onQuizComplete
              ? (res) =>
                  onQuizComplete({
                    module: 'bunpou',
                    label: `Bunpou · Bab ${chapterData.chapter}`,
                    score: res.score,
                    correctCount: res.correctCount,
                    total: res.total,
                    chapter: chapterData.chapter,
                  })
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {chapterData.bunpou.map((item, idx) => {
            const visible = getCardFurigana(item.id);
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#4F6E8C] tabular-nums dark:text-slate-400">
                      Bab {chapterData.chapter} · Pola {String(idx + 1).padStart(2, '0')}
                    </p>
                    <h2 className="font-jp mt-1 break-words text-xl font-bold leading-snug text-sky-950 [overflow-wrap:anywhere] sm:text-2xl dark:text-slate-100">
                      {item.pattern}
                    </h2>
                    <p className="mt-1 break-words text-sm font-medium text-[#0284C7] dark:text-sky-400">
                      {item.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCardOverrides((prev) => ({
                        ...prev,
                        [item.id]: !visible,
                      }))
                    }
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-medium text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                  >
                    {visible ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Hiragana
                  </button>
                </div>

                <div className="mt-4 overflow-hidden rounded-2xl bg-[#EAF4FC] px-4 py-2.5 dark:bg-sky-950/35">
                  <p className="text-xs font-medium text-[#0369A1] dark:text-sky-400">
                    Rumus
                  </p>
                  <p className="mt-0.5 break-words text-sm font-semibold text-sky-950 [overflow-wrap:anywhere] dark:text-slate-100">
                    {item.formula}
                  </p>
                </div>

                <p className="mt-4 break-words text-sm leading-relaxed text-slate-800 dark:text-slate-300">
                  {item.explanation}
                </p>

                <div className="mt-5 space-y-3 border-t border-[#EAF4FC] pt-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-[#4F6E8C] dark:text-slate-400">
                    Contoh Kalimat
                  </p>
                  {item.examples.map((ex, exIdx) => {
                    const audioId = `bunpou-${item.id}-${exIdx}`;
                    const isPlaying = activeAudioId === audioId;
                    return (
                      <div
                        key={audioId}
                        className="flex items-start justify-between gap-3 overflow-hidden rounded-2xl bg-[#F4F9FD] p-3.5 dark:bg-slate-800/70"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="break-words text-base leading-loose text-sky-950 [overflow-wrap:anywhere] sm:text-lg dark:text-slate-100">
                            <RubyText
                              segments={ex.segments}
                              showFurigana={visible}
                            />
                          </p>
                          <p className="break-words text-xs text-slate-600 dark:text-slate-400">
                            {ex.romaji}
                          </p>
                          <p className="break-words text-sm font-medium text-slate-800 dark:text-slate-300">
                            {ex.meaning}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            isPlaying
                              ? onStopAudio()
                              : onSpeak(ex.ja, audioId, 0.9)
                          }
                          aria-label={`Putar contoh kalimat ${ex.meaning}`}
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isPlaying
                              ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                              : 'border border-[#CFE5F7] bg-white text-[#0284C7] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isPlaying ? (
                            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
