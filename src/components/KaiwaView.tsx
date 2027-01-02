import { Eye, EyeOff, Play, Square, Volume2 } from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import { ChapterPicker } from './ChapterPicker';
import { EmptyChapterState } from './EmptyChapterState';
import { RubyText } from './RubyText';

interface KaiwaViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number, pitch?: number) => void;
  onSpeakSequence: (
    items: { text: string; id: string; pitch?: number; rate?: number }[]
  ) => void;
  onStopAudio: () => void;
}

export function KaiwaView({
  selectedChapter,
  onSelectChapter,
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onSpeakSequence,
  onStopAudio,
}: KaiwaViewProps) {
  const chapterData = MINNA_CHAPTERS[selectedChapter];
  const kaiwa = chapterData?.kaiwa;

  const isPlayingAll = Boolean(
    kaiwa?.lines.some((line) => activeAudioId === `kaiwa-${line.id}`)
  );

  const handlePlayAll = () => {
    if (!kaiwa) return;
    if (isPlayingAll) {
      onStopAudio();
      return;
    }
    onSpeakSequence(
      kaiwa.lines.map((line) => ({
        text: line.ja,
        id: `kaiwa-${line.id}`,
        pitch: line.pitch ?? (line.speaker === 'A' ? 1.08 : 0.94),
        rate: 0.92,
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Minna no Nihongo · Percakapan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Kaiwa
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Dialog percakapan per bab lengkap dengan terjemahan dan audio per baris.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFurigana}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              showFurigana
                ? 'bg-[#0284C7] text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500'
                : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800'
            }`}
          >
            {showFurigana ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
            Furigana
          </button>

          {kaiwa && (
            <button
              type="button"
              onClick={handlePlayAll}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                isPlayingAll
                  ? 'bg-[#0369A1] text-white dark:bg-sky-600'
                  : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800'
              }`}
            >
              {isPlayingAll ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Hentikan
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  Putar Semua
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Chapter Picker */}
      <ChapterPicker
        label="kaiwa"
        chapters={MINNA_CHAPTER_LIST}
        selectedChapter={selectedChapter}
        onSelectChapter={(ch) => {
          onStopAudio();
          onSelectChapter(ch);
        }}
      />

      {!chapterData || !kaiwa ? (
        <EmptyChapterState
          bookLabel="Minna no Nihongo"
          chapter={selectedChapter}
          hintFileName={`bab${String(selectedChapter).padStart(2, '0')}.ts`}
          onJumpToSample={() => onSelectChapter(1)}
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-4 shadow-sm shadow-[#0284C7]/5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
          <div className="mb-5 border-b border-[#EAF4FC] pb-4 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Bab {chapterData.chapter} · {chapterData.title}
            </p>
            <h2 className="font-jp mt-1 break-words text-lg font-bold text-sky-950 [overflow-wrap:anywhere] dark:text-slate-100">
              {kaiwa.title}
            </h2>
            <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-400">
              {kaiwa.context}
            </p>
          </div>

          <div className="space-y-4">
            {kaiwa.lines.map((line) => {
              const isRight = line.speaker === 'C';
              const isMiddle = line.speaker === 'B';
              const audioId = `kaiwa-${line.id}`;
              const isPlaying = activeAudioId === audioId;

              const avatarBg =
                line.speaker === 'A'
                  ? 'bg-[#E5F1FA] text-[#0369A1] dark:bg-sky-500/20 dark:text-sky-300'
                  : line.speaker === 'B'
                  ? 'bg-[#CFE5F7] text-[#0F2942] dark:bg-indigo-500/25 dark:text-indigo-200'
                  : 'bg-[#0284C7] text-white dark:bg-sky-600';

              const bubbleBg =
                line.speaker === 'C'
                  ? 'rounded-br-md bg-[#EAF4FC] text-[#0F2942] dark:bg-sky-950/45 dark:text-slate-100'
                  : isMiddle
                  ? 'rounded-bl-md bg-[#F2F8FD] border border-[#CFE5F7] text-[#0F2942] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100'
                  : 'rounded-bl-md border border-[#DCECF8] bg-white text-[#0F2942] dark:border-slate-700/80 dark:bg-slate-800/50 dark:text-slate-100';

              return (
                <div
                  key={line.id}
                  className={`flex items-end gap-2.5 sm:gap-3 ${
                    isRight ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarBg}`}
                  >
                    {line.speakerName.slice(0, 1)}
                  </div>

                  <div
                    className={`min-w-0 max-w-[82%] overflow-hidden break-words rounded-2xl px-4 py-3 [overflow-wrap:anywhere] transition-shadow sm:max-w-[72%] ${bubbleBg} ${
                      isPlaying ? 'ring-2 ring-[#0284C7] dark:ring-sky-400' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="min-w-0 break-words text-xs font-semibold text-[#0369A1] dark:text-sky-300">
                        {line.speakerName}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isPlaying
                            ? onStopAudio()
                            : onSpeak(
                                line.ja,
                                audioId,
                                0.92,
                                line.pitch ?? 1.0
                              )
                        }
                        aria-label={`Putar dialog ${line.speakerName}`}
                        className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                          isPlaying
                            ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                            : 'bg-white text-[#0284C7] border border-[#CFE5F7] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isPlaying ? (
                          <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">
                          {isPlaying ? 'Stop' : 'Putar'}
                        </span>
                      </button>
                    </div>

                    <p className="mt-1.5 text-lg leading-loose text-[#0F2942] dark:text-slate-100">
                      <RubyText
                        segments={line.segments}
                        showFurigana={showFurigana}
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-[#4F6E8C] dark:text-slate-400">
                      {line.romaji}
                    </p>
                    <p className="mt-2 border-t border-[#CFE5F7]/70 pt-2 text-sm text-[#294B6A] dark:border-slate-700/70 dark:text-slate-300">
                      {line.meaning}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
