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
          <p className="text-xs font-medium text-[#0284C7]">
            Minna no Nihongo · Percakapan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl">
            Kaiwa
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C]">
            Dialog percakapan per bab lengkap dengan terjemahan dan audio per baris.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleFurigana}
            className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
              showFurigana
                ? 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
                : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC]'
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
                  ? 'bg-[#0369A1] text-white'
                  : 'border border-[#CFE5F7] bg-white text-[#0369A1] hover:bg-[#EAF4FC]'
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
        <div className="rounded-3xl border border-[#CFE5F7] bg-white p-4 shadow-sm shadow-[#0284C7]/5 sm:p-6">
          <div className="mb-5 border-b border-[#EAF4FC] pb-4">
            <p className="text-xs font-medium text-[#4F6E8C]">
              Bab {chapterData.chapter} · {chapterData.title}
            </p>
            <h2 className="font-jp mt-1 text-lg font-bold text-[#0F2942]">
              {kaiwa.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#4F6E8C]">{kaiwa.context}</p>
          </div>

          <div className="space-y-4">
            {kaiwa.lines.map((line) => {
              const isRight = line.speaker === 'C';
              const isMiddle = line.speaker === 'B';
              const audioId = `kaiwa-${line.id}`;
              const isPlaying = activeAudioId === audioId;

              const avatarBg =
                line.speaker === 'A'
                  ? 'bg-[#E5F1FA] text-[#0369A1]'
                  : line.speaker === 'B'
                  ? 'bg-[#CFE5F7] text-[#0F2942]'
                  : 'bg-[#0284C7] text-white';

              const bubbleBg =
                line.speaker === 'C'
                  ? 'rounded-br-md bg-[#EAF4FC] text-[#0F2942]'
                  : isMiddle
                  ? 'rounded-bl-md bg-[#F2F8FD] border border-[#CFE5F7] text-[#0F2942]'
                  : 'rounded-bl-md border border-[#DCECF8] bg-white text-[#0F2942]';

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
                    className={`max-w-[82%] rounded-2xl px-4 py-3 transition-shadow sm:max-w-[72%] ${bubbleBg} ${
                      isPlaying ? 'ring-2 ring-[#0284C7]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-semibold text-[#0369A1]">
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
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-white text-[#0284C7] border border-[#CFE5F7] hover:bg-[#EAF4FC]'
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

                    <p className="mt-1.5 text-lg leading-loose text-[#0F2942]">
                      <RubyText
                        segments={line.segments}
                        showFurigana={showFurigana}
                      />
                    </p>
                    <p className="mt-0.5 text-xs text-[#4F6E8C]">{line.romaji}</p>
                    <p className="mt-2 border-t border-[#CFE5F7]/70 pt-2 text-sm text-[#294B6A]">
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
