import { useState } from 'react';
import { ClipboardCheck, Eye, EyeOff, Square, Volume2 } from 'lucide-react';
import { PARTIKEL_DATA, PARTIKEL_QUIZ } from '../data/partikelData';
import { ModuleQuizPanel } from './ModuleQuizPanel';
import { RubyText } from './RubyText';

interface PartikelViewProps {
  showFurigana: boolean;
  onToggleFurigana: () => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
}

export function PartikelView({
  showFurigana,
  onToggleFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
}: PartikelViewProps) {
  const [selectedId, setSelectedId] = useState<string>('all');
  const [quizMode, setQuizMode] = useState(false);

  const visibleEntries =
    selectedId === 'all'
      ? PARTIKEL_DATA
      : PARTIKEL_DATA.filter((p) => p.id === selectedId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Panduan Partikel (助詞) · {PARTIKEL_DATA.length} Partikel Dasar
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Partikel (Joshi)
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Fungsi utama, struktur penggunaan, perbandingan partikel yang mirip, serta contoh kalimat ber-audio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFurigana}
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
            Hiragana
          </button>

          <button
            type="button"
            onClick={() => {
              onStopAudio();
              setQuizMode((prev) => !prev);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            {quizMode ? 'Kembali ke Materi' : 'Kuis Partikel'}
          </button>
        </div>
      </div>

      {quizMode ? (
        <ModuleQuizPanel
          title="Kuis Partikel (Joshi)"
          subtitle="Lengkapi partikel yang kosong pada kalimat bahasa Jepang berikut."
          questions={PARTIKEL_QUIZ}
          showFurigana={showFurigana}
          activeAudioId={activeAudioId}
          onSpeak={onSpeak}
          onStopAudio={onStopAudio}
          onBack={() => setQuizMode(false)}
        />
      ) : (
        <>
          {/* Particle Quick Filter Bar */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="Filter partikel"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedId === 'all'}
              onClick={() => setSelectedId('all')}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                selectedId === 'all'
                  ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                  : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              Semua ({PARTIKEL_DATA.length})
            </button>
            {PARTIKEL_DATA.map((p) => {
              const active = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(p.id)}
                  className={`font-jp min-h-[40px] min-w-[44px] shrink-0 whitespace-nowrap rounded-xl px-3 text-sm font-bold transition-colors ${
                    active
                      ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                      : 'border border-[#CFE5F7] bg-white text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {p.particle}
                </button>
              );
            })}
          </div>

          {/* Particle Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {visibleEntries.map((item) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 shadow-sm shadow-[#0284C7]/5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none"
              >
                <div className="flex items-start gap-4">
                  <div className="font-jp flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EAF4FC] text-3xl font-bold text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                    {item.particle}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Dibaca: <strong className="text-sky-950 dark:text-slate-100">{item.romaji}</strong>
                    </p>
                    <h2 className="mt-0.5 break-words text-lg font-bold text-sky-950 dark:text-slate-100">
                      {item.shortRole}
                    </h2>
                  </div>
                </div>

                {/* Formula */}
                <div className="mt-4 overflow-hidden rounded-2xl bg-[#EAF4FC] px-4 py-2.5 dark:bg-sky-950/35">
                  <p className="text-xs font-medium text-[#0369A1] dark:text-sky-400">
                    Struktur / Rumus
                  </p>
                  <p className="mt-0.5 break-words text-sm font-semibold text-sky-950 [overflow-wrap:anywhere] dark:text-slate-100">
                    {item.formula}
                  </p>
                </div>

                {/* Function Detail */}
                <p className="mt-4 break-words text-sm leading-relaxed text-slate-800 dark:text-slate-300">
                  {item.functionDetail}
                </p>

                {/* Comparison Note if present */}
                {item.comparison && (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-[#CFE5F7] bg-[#F4F9FD] px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
                    <p className="break-words text-xs font-bold text-[#0369A1] dark:text-sky-300">
                      {item.comparison.title}
                    </p>
                    <p className="mt-1 break-words text-xs leading-relaxed text-slate-800 dark:text-slate-300">
                      {item.comparison.note}
                    </p>
                  </div>
                )}

                {/* Examples */}
                <div className="mt-5 space-y-2.5 border-t border-[#EAF4FC] pt-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Contoh Kalimat
                  </p>
                  {item.examples.map((ex, idx) => {
                    const audioId = `partikel-${item.id}-${idx}`;
                    const playing = activeAudioId === audioId;
                    return (
                      <div
                        key={audioId}
                        className="flex items-start justify-between gap-3 overflow-hidden rounded-2xl bg-[#F8FBFE] p-3.5 dark:bg-slate-800/70"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="break-words text-base leading-loose text-sky-950 [overflow-wrap:anywhere] sm:text-lg dark:text-slate-100">
                            <RubyText
                              segments={ex.segments}
                              showFurigana={showFurigana}
                            />
                          </p>
                          <p className="break-words text-xs text-slate-600 dark:text-slate-400">
                            {ex.romaji}
                          </p>
                          <p className="break-words text-xs font-medium text-slate-800 sm:text-sm dark:text-slate-300">
                            {ex.meaning}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            playing
                              ? onStopAudio()
                              : onSpeak(ex.ja, audioId, 0.9)
                          }
                          aria-label={`Putar kalimat ${ex.meaning}`}
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            playing
                              ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                              : 'border border-[#CFE5F7] bg-white text-[#0284C7] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-400 dark:hover:bg-slate-700'
                          }`}
                        >
                          {playing ? (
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
            ))}
          </div>
        </>
      )}
    </div>
  );
}
