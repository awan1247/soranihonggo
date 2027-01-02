import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Grid2x2,
  Loader2,
  PenLine,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { MINNA_CHAPTER_LIST, MINNA_CHAPTERS } from '../data/minna';
import type { SakubunCheckResult } from '../types';
import { ChapterPicker } from './ChapterPicker';
import { EmptyChapterState } from './EmptyChapterState';

interface SakubunViewProps {
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
}

export function SakubunView({
  selectedChapter,
  onSelectChapter,
  activeAudioId,
  onSpeak,
  onStopAudio,
}: SakubunViewProps) {
  const chapterData = MINNA_CHAPTERS[selectedChapter];
  const prompt = chapterData?.sakubun;

  const [text, setText] = useState('');
  const [paperMode, setPaperMode] = useState<'lined' | 'grid'>('lined');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SakubunCheckResult | null>(null);

  const chars = Array.from(text);
  const minGridCells = Math.max(40, Math.ceil((chars.length + 1) / 10) * 10);
  const gridCells = Array.from({ length: minGridCells }, (_, i) => chars[i] ?? '');

  const handleCheck = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorMsg('Tuliskan minimal satu kalimat bahasa Jepang terlebih dahulu.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const response = await fetch('/api/sakubun/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: trimmed,
          chapter: selectedChapter,
          theme: prompt?.theme ?? 'Karangan Bahasa Jepang',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Gagal memeriksa karangan. Silakan coba lagi.'
        );
      }

      setResult(data as SakubunCheckResult);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan koneksi saat memeriksa karangan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    onStopAudio();
    setText('');
    setResult(null);
    setErrorMsg(null);
  };

  const correctedAudioId = `sakubun-corrected-${selectedChapter}`;
  const isPlayingCorrected = activeAudioId === correctedAudioId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Lembar Mengarang · Genkouyoushi (原稿用紙)
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Sakubun
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Tulis karangan bahasa Jepang sesuai tema bab, lalu periksa bunpou, partikel, dan ejaan secara otomatis.
          </p>
        </div>

        <ChapterPicker
          label="sakubun"
          chapters={MINNA_CHAPTER_LIST}
          selectedChapter={selectedChapter}
          onSelectChapter={(ch) => {
            onStopAudio();
            onSelectChapter(ch);
            setResult(null);
            setErrorMsg(null);
          }}
        />
      </div>

      {!chapterData || !prompt ? (
        <EmptyChapterState
          bookLabel="Minna no Nihongo"
          chapter={selectedChapter}
          hintFileName={`bab${String(selectedChapter).padStart(2, '0')}.ts`}
          onJumpToSample={() => onSelectChapter(1)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Writing Sheet */}
          <div className="space-y-4 lg:col-span-7">
            {/* Theme card */}
            <div className="overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white p-5 dark:border-slate-700/70 dark:bg-slate-900/80">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
                    Tema Bab {chapterData.chapter}
                  </p>
                  <h2 className="mt-0.5 break-words text-base font-bold text-sky-950 dark:text-slate-100">
                    {prompt.theme}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setText(prompt.sampleWithMistakes);
                    setResult(null);
                    setErrorMsg(null);
                  }}
                  className="inline-flex min-h-[38px] max-w-full items-center rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 py-1.5 text-left text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
                >
                  Isi Contoh (Ada Kesalahan)
                </button>
              </div>
              <p className="mt-2 break-words text-sm leading-relaxed text-slate-800 dark:text-slate-300">
                {prompt.instruction}
              </p>
              <ul className="mt-3 space-y-1 break-words border-t border-[#EAF4FC] pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                {prompt.tips.map((tip) => (
                  <li key={tip}>· {tip}</li>
                ))}
              </ul>
            </div>

            {/* Notebook Editor Card */}
            <div className="overflow-hidden rounded-3xl border border-[#9ACCF0] bg-white shadow-sm shadow-[#0284C7]/5 dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-none">
              {/* Notebook Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE5F7] bg-[#EAF4FC] px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800/80">
                <div className="inline-flex rounded-xl bg-white/80 p-0.5 dark:bg-slate-900/80">
                  <button
                    type="button"
                    onClick={() => setPaperMode('lined')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                      paperMode === 'lined'
                        ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                        : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    Kertas Bergaris
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperMode('grid')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                      paperMode === 'grid'
                        ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                        : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Genkouyoushi
                  </button>
                </div>

                <span className="text-xs font-medium text-[#0369A1] tabular-nums dark:text-sky-300">
                  {chars.length} karakter
                </span>
              </div>

              {/* Paper surface */}
              {paperMode === 'lined' ? (
                <div className="p-3 sm:p-4">
                  <textarea
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="初めまして。わたしは〇〇です。…"
                    rows={6}
                    aria-label="Lembar menulis karangan bahasa Jepang"
                    className="lined-paper font-jp w-full resize-y rounded-xl border border-[#DCECF8] px-4 py-0 text-lg text-[#0F2942] placeholder:text-[#94B3CE] focus:border-[#0284C7] focus:outline-none sm:text-xl dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                  />
                </div>
              ) : (
                <div className="bg-[#F4F9FD] p-4 dark:bg-slate-900/60">
                  <p className="mb-3 text-xs text-[#4F6E8C] dark:text-slate-400">
                    Pratinjau petak Genkouyoushi (原稿用紙) dari karangan Anda:
                  </p>
                  <div className="flex flex-wrap gap-0">
                    {gridCells.map((ch, idx) => (
                      <div
                        key={idx}
                        className="genkouyoushi-cell font-jp text-lg font-medium text-[#0F2942] dark:text-slate-100"
                      >
                        {ch}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCECF8] bg-[#F8FBFE] px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-4 text-xs font-semibold text-[#4F6E8C] hover:bg-[#EAF4FC] hover:text-[#0F2942] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Hapus
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleCheck}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:bg-[#9ACCF0] sm:flex-initial dark:bg-sky-600 dark:hover:bg-sky-500 dark:disabled:bg-slate-700"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Memeriksa...
                    </>
                  ) : (
                    <>
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      Periksa & Koreksi Otomatis
                    </>
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{errorMsg}</p>
              </div>
            )}
          </div>

          {/* Right: Correction Results */}
          <div className="space-y-4 lg:col-span-5">
            {!result && !loading && (
              <div className="rounded-3xl border border-[#CFE5F7] bg-white p-6 text-center dark:border-slate-700/70 dark:bg-slate-900/80">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF4FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                  <FileCheck2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-bold text-[#0F2942] dark:text-slate-100">
                  Hasil Koreksi
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4F6E8C] dark:text-slate-400">
                  Ketik karangan Anda di lembar kertas lalu tekan{' '}
                  <strong className="text-[#0F2942] dark:text-slate-200">
                    Periksa & Koreksi Otomatis
                  </strong>
                  . Bagian yang keliru akan ditandai warna merah beserta saran perbaikannya.
                </p>
              </div>
            )}

            {loading && (
              <div className="rounded-3xl border border-[#CFE5F7] bg-white p-8 text-center dark:border-slate-700/70 dark:bg-slate-900/80">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0284C7] dark:text-sky-400" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[#0F2942] dark:text-slate-100">
                  Sedang memeriksa bunpou, partikel, dan ejaan…
                </p>
                <p className="mt-1 text-xs text-[#4F6E8C] dark:text-slate-400">
                  Mohon tunggu sebentar.
                </p>
              </div>
            )}

            {result && !loading && (
              <div className="animate-feedback-pop space-y-4">
                {/* Score & Summary */}
                <div
                  className={`rounded-3xl border p-5 ${
                    result.hasErrors
                      ? 'border-[#CFE5F7] bg-white dark:border-slate-700/70 dark:bg-slate-900/80'
                      : 'border-[#A7F3D0] bg-[#ECFDF5] dark:border-emerald-500/40 dark:bg-emerald-950/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {result.hasErrors ? (
                        <AlertCircle className="h-5 w-5 text-[#DC2626] dark:text-rose-400" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="h-5 w-5 text-[#059669] dark:text-emerald-400" aria-hidden="true" />
                      )}
                      <span className="text-sm font-bold text-[#0F2942] dark:text-slate-100">
                        {result.hasErrors
                          ? `${result.errors.length} Kesalahan Ditemukan`
                          : 'Karangan Sudah Benar'}
                      </span>
                    </div>
                    <span className="text-2xl font-bold text-[#0284C7] tabular-nums dark:text-sky-400">
                      {result.score}
                      <span className="text-xs font-medium text-[#4F6E8C] dark:text-slate-400">
                        /100
                      </span>
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#294B6A] dark:text-slate-300">
                    {result.summaryId}
                  </p>
                </div>

                {/* Annotated Text with Red Highlights */}
                <div className="rounded-3xl border border-[#CFE5F7] bg-white p-5 dark:border-slate-700/70 dark:bg-slate-900/80">
                  <p className="text-xs font-semibold text-[#4F6E8C] dark:text-slate-400">
                    Tanda Koreksi pada Teks Anda
                  </p>
                  <div className="font-jp mt-3 rounded-2xl bg-[#F8FBFE] p-4 text-lg leading-[2.1] text-[#0F2942] dark:bg-slate-800/70 dark:text-slate-100">
                    {result.segments.map((seg, idx) =>
                      seg.isError ? (
                        <span
                          key={idx}
                          title={
                            seg.suggestion
                              ? `Saran: ${seg.suggestion}`
                              : 'Perlu diperbaiki'
                          }
                          className="mx-0.5 inline-block rounded bg-[#FEF2F2] px-1 text-[#DC2626] underline decoration-[#DC2626] decoration-wavy underline-offset-4 dark:bg-rose-950/60 dark:text-rose-300 dark:decoration-rose-400"
                        >
                          {seg.text}
                        </span>
                      ) : (
                        <span key={idx}>{seg.text}</span>
                      )
                    )}
                  </div>
                </div>

                {/* Corrected Full Text + Audio */}
                <div className="rounded-3xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 dark:border-emerald-500/40 dark:bg-emerald-950/35">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#065F46] dark:text-emerald-300">
                      Kalimat Perbaikan yang Disarankan
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        isPlayingCorrected
                          ? onStopAudio()
                          : onSpeak(result.correctedText, correctedAudioId, 0.9)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5] dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
                    >
                      {isPlayingCorrected ? (
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isPlayingCorrected ? 'Stop' : 'Dengar'}
                    </button>
                  </div>
                  <p className="font-jp mt-2 text-lg leading-loose text-[#064E3B] dark:text-emerald-100">
                    {result.correctedText}
                  </p>
                  <p className="mt-2 border-t border-[#A7F3D0] pt-2 text-xs text-[#065F46] dark:border-emerald-500/30 dark:text-emerald-300">
                    {result.translationId}
                  </p>
                </div>

                {/* Detailed Error Breakdown */}
                {result.errors.length > 0 && (
                  <div className="rounded-3xl border border-[#CFE5F7] bg-white p-5 dark:border-slate-700/70 dark:bg-slate-900/80">
                    <p className="mb-3 text-xs font-semibold text-[#4F6E8C] dark:text-slate-400">
                      Rincian Perbaikan & Penjelasan
                    </p>
                    <div className="divide-y divide-[#EAF4FC] dark:divide-slate-800">
                      {result.errors.map((err, idx) => (
                        <div key={idx} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#DC2626] dark:text-rose-400">
                              {err.category}
                            </span>
                            <span className="font-jp rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[#DC2626] line-through dark:bg-rose-950/60 dark:text-rose-300">
                              {err.original}
                            </span>
                            <ArrowRight
                              className="h-3.5 w-3.5 text-[#4F6E8C] dark:text-slate-500"
                              aria-hidden="true"
                            />
                            <span className="font-jp rounded bg-[#ECFDF5] px-1.5 py-0.5 font-semibold text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300">
                              {err.correction}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[#294B6A] dark:text-slate-300">
                            {err.explanationId}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
