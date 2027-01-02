import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  PenTool,
  RotateCcw,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  HIRAGANA_DATA,
  KATAKANA_DATA,
  flattenKanaGroup,
  type KanaChar,
  type KanaGroup,
  type KanaScript,
} from '../data/kanaData';
import { KanaCanvas } from './KanaCanvas';

interface KanaViewProps {
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
}

const GROUPS: { id: KanaGroup; label: string }[] = [
  { id: 'seion', label: 'Seion (Dasar)' },
  { id: 'dakuon', label: 'Dakuon' },
  { id: 'handakuon', label: 'Handakuon' },
  { id: 'yoon', label: 'Yoon' },
];

interface KanaQuizItem {
  target: KanaChar;
  options: KanaChar[];
}

function buildMiniQuiz(script: KanaScript, group: KanaGroup, count = 5): KanaQuizItem[] {
  const pool = flattenKanaGroup(script, group);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, pool.length));

  return selected.map((target) => {
    const distractors = pool
      .filter((c) => c.romaji !== target.romaji)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  });
}

export function KanaView({ activeAudioId, onSpeak }: KanaViewProps) {
  const [script, setScript] = useState<KanaScript>('hiragana');
  const [group, setGroup] = useState<KanaGroup>('seion');
  const [mode, setMode] = useState<'table' | 'quiz'>('table');
  const [selectedKana, setSelectedKana] = useState<KanaChar | null>(null);
  const [quizItems, setQuizItems] = useState<KanaQuizItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedRomaji, setSelectedRomaji] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const rows = useMemo(() => {
    const source = script === 'hiragana' ? HIRAGANA_DATA : KATAKANA_DATA;
    return source[group];
  }, [script, group]);

  const flatChars = useMemo(
    () => flattenKanaGroup(script, group),
    [script, group]
  );

  // Close detail modal on Escape key
  useEffect(() => {
    if (!selectedKana) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedKana(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedKana]);

  const handleOpenKana = (cell: KanaChar) => {
    setSelectedKana(cell);
    onSpeak(cell.char, `kana-${script}-${cell.char}`, 0.85);
  };

  const selectedIndex = selectedKana
    ? flatChars.findIndex((c) => c.char === selectedKana.char)
    : -1;

  const handleStepKana = (dir: -1 | 1) => {
    if (flatChars.length === 0 || selectedIndex === -1) return;
    const nextIdx =
      (selectedIndex + dir + flatChars.length) % flatChars.length;
    const nextChar = flatChars[nextIdx];
    setSelectedKana(nextChar);
    onSpeak(nextChar.char, `kana-${script}-${nextChar.char}`, 0.85);
  };

  const startQuiz = () => {
    setSelectedKana(null);
    const items = buildMiniQuiz(script, group, 5);
    setQuizItems(items);
    setQuizIdx(0);
    setSelectedRomaji(null);
    setScore(0);
    setFinished(false);
    setMode('quiz');
  };

  const currentQuiz = quizItems[quizIdx];

  const handleChooseOption = (romaji: string) => {
    if (selectedRomaji !== null || !currentQuiz) return;
    setSelectedRomaji(romaji);
    if (romaji === currentQuiz.target.romaji) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIdx + 1 >= quizItems.length) {
      setFinished(true);
    } else {
      setQuizIdx((prev) => prev + 1);
      setSelectedRomaji(null);
    }
  };

  const scriptLabel = script === 'hiragana' ? 'Hiragana' : 'Katakana';
  const groupLabel = GROUPS.find((g) => g.id === group)?.label ?? '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
            Huruf Dasar Bahasa Jepang · Audio & Latihan Menulis
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
            Hiragana & Katakana
          </h1>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Ketuk huruf apa saja untuk mendengar pelafalan dan membuka kanvas latihan menulis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (mode === 'quiz' ? setMode('table') : startQuiz())}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          {mode === 'quiz' ? 'Kembali ke Tabel' : 'Mini-Kuis Tebak Huruf'}
        </button>
      </div>

      {/* Script & Group Selectors */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex w-full rounded-2xl bg-[#E5F1FA] p-1 sm:w-auto dark:bg-slate-800"
          role="tablist"
          aria-label="Pilih aksara"
        >
          <button
            type="button"
            role="tab"
            aria-selected={script === 'hiragana'}
            onClick={() => {
              setScript('hiragana');
              setSelectedKana(null);
              if (mode === 'quiz') {
                const items = buildMiniQuiz('hiragana', group, 5);
                setQuizItems(items);
                setQuizIdx(0);
                setSelectedRomaji(null);
                setScore(0);
                setFinished(false);
              }
            }}
            className={`min-h-[40px] flex-1 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
              script === 'hiragana'
                ? 'bg-white text-[#0F2942] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Hiragana (あ)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={script === 'katakana'}
            onClick={() => {
              setScript('katakana');
              setSelectedKana(null);
              if (mode === 'quiz') {
                const items = buildMiniQuiz('katakana', group, 5);
                setQuizItems(items);
                setQuizIdx(0);
                setSelectedRomaji(null);
                setScore(0);
                setFinished(false);
              }
            }}
            className={`min-h-[40px] flex-1 whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors sm:flex-initial ${
              script === 'katakana'
                ? 'bg-white text-[#0F2942] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Katakana (ア)
          </button>
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="tablist"
          aria-label="Kelompok huruf"
        >
          {GROUPS.map((g) => {
            const active = group === g.id;
            return (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setGroup(g.id);
                  setSelectedKana(null);
                  if (mode === 'quiz') {
                    const items = buildMiniQuiz(script, g.id, 5);
                    setQuizItems(items);
                    setQuizIdx(0);
                    setSelectedRomaji(null);
                    setScore(0);
                    setFinished(false);
                  }
                }}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                    : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Kana Table */}
      {mode === 'table' && (
        <div className="rounded-3xl border border-[#CFE5F7] bg-white p-4 shadow-sm shadow-[#0284C7]/5 sm:p-6 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6E8C] dark:text-slate-400">
            <span className="font-semibold text-[#0F2942] dark:text-slate-100">
              {scriptLabel} · {groupLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#0284C7] dark:text-sky-400">
              <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
              Klik huruf untuk audio & latihan menulis
            </span>
          </div>

          <div className="space-y-3">
            {rows.map((row) => {
              const cols = group === 'yoon' ? 'grid-cols-3' : 'grid-cols-5';
              return (
                <div
                  key={row.rowLabel}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[72px_1fr] sm:items-center sm:gap-3"
                >
                  <span className="text-xs font-medium text-[#4F6E8C] dark:text-slate-400">
                    {row.rowLabel}
                  </span>
                  <div className={`grid ${cols} gap-2`}>
                    {row.chars.map((cell, idx) => {
                      if (!cell) {
                        return (
                          <div
                            key={`${row.rowLabel}-empty-${idx}`}
                            className="h-[68px] rounded-2xl bg-[#F4F9FD]/60 dark:bg-slate-800/35"
                            aria-hidden="true"
                          />
                        );
                      }
                      const audioId = `kana-${script}-${cell.char}`;
                      const isPlaying = activeAudioId === audioId;
                      const isSelected = selectedKana?.char === cell.char;
                      return (
                        <button
                          key={cell.char}
                          type="button"
                          onClick={() => handleOpenKana(cell)}
                          className={`group flex h-[68px] flex-col items-center justify-center rounded-2xl border transition-all focus-visible:outline-2 focus-visible:outline-[#0284C7] sm:h-[76px] ${
                            isPlaying || isSelected
                              ? 'border-[#0284C7] bg-[#0284C7] text-white shadow-sm dark:border-sky-500 dark:bg-sky-600'
                              : 'border-[#DCECF8] bg-[#F8FBFE] text-[#0F2942] hover:border-[#9ACCF0] hover:bg-[#EAF4FC] dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:border-sky-500/60 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="font-jp text-2xl font-bold leading-none sm:text-3xl">
                            {cell.char}
                          </span>
                          <span
                            className={`mt-1 text-[11px] font-medium ${
                              isPlaying || isSelected
                                ? 'text-[#E5F1FA]'
                                : 'text-[#4F6E8C] dark:text-slate-400'
                            }`}
                          >
                            {cell.romaji}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode 2: Mini-Kuis Tebak Huruf */}
      {mode === 'quiz' && (
        <div className="mx-auto max-w-2xl rounded-3xl border border-[#CFE5F7] bg-white p-6 shadow-sm shadow-[#0284C7]/5 sm:p-8 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
          {finished ? (
            <div className="text-center">
              <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
                Selesai · Mini-Kuis {scriptLabel}
              </p>
              <p className="mt-2 text-5xl font-bold text-[#0F2942] tabular-nums dark:text-slate-100">
                {Math.round((score / quizItems.length) * 100)}
              </p>
              <p className="mt-2 text-sm text-[#4F6E8C] tabular-nums dark:text-slate-400">
                {score} dari {quizItems.length} tebakan benar
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Main Lagi
                </button>
                <button
                  type="button"
                  onClick={() => setMode('table')}
                  className="inline-flex min-h-[46px] items-center rounded-xl border border-[#CFE5F7] bg-white px-5 text-sm font-medium text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Lihat Tabel
                </button>
              </div>
            </div>
          ) : (
            currentQuiz && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#4F6E8C] tabular-nums dark:text-slate-300">
                    <span>
                      Soal {quizIdx + 1} dari {quizItems.length}
                    </span>
                    <span className="text-[#0369A1] dark:text-sky-300">
                      Benar: {score}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#0284C7] transition-all duration-500 dark:bg-sky-400"
                      style={{
                        width: `${Math.round(
                          ((quizIdx + (selectedRomaji !== null ? 1 : 0)) /
                            Math.max(1, quizItems.length)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#EAF4FC] py-8 text-center dark:bg-slate-800/70">
                  <p className="font-jp text-7xl font-bold text-[#0F2942] dark:text-slate-100">
                    {currentQuiz.target.char}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeak(
                        currentQuiz.target.char,
                        `kana-quiz-${currentQuiz.target.char}`,
                        0.82
                      )
                    }
                    className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-[#0284C7] hover:bg-[#F4F9FD] dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Dengar Suara
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {currentQuiz.options.map((opt) => {
                    const isPicked = selectedRomaji === opt.romaji;
                    const isRight = opt.romaji === currentQuiz.target.romaji;
                    const answered = selectedRomaji !== null;

                    let styleClass =
                      'border-[#CFE5F7] bg-[#F8FBFE] text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800';
                    if (answered) {
                      if (isRight) {
                        styleClass =
                          'border-[#6EE7B7] bg-[#ECFDF5] text-[#065F46] scale-[1.02] dark:border-emerald-500/60 dark:bg-emerald-950/45 dark:text-emerald-200';
                      } else if (isPicked) {
                        styleClass =
                          'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-rose-500/60 dark:bg-rose-950/45 dark:text-rose-200';
                      } else {
                        styleClass =
                          'border-[#E5F1FA] bg-white text-[#4F6E8C] opacity-65 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt.romaji}
                        type="button"
                        disabled={answered}
                        onClick={() => handleChooseOption(opt.romaji)}
                        className={`flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border px-4 text-base font-bold transition-all duration-300 disabled:cursor-default ${styleClass}`}
                      >
                        <span>{opt.romaji}</span>
                        {answered && isRight && (
                          <CheckCircle2
                            className="h-4 w-4 text-[#059669] dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                        {answered && isPicked && !isRight && (
                          <XCircle
                            className="h-4 w-4 text-[#DC2626] dark:text-rose-400"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedRomaji !== null && (
                  <button
                    type="button"
                    onClick={handleNextQuiz}
                    className="animate-feedback-pop w-full min-h-[48px] rounded-xl bg-[#0284C7] text-sm font-semibold text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
                  >
                    {quizIdx + 1 >= quizItems.length
                      ? 'Lihat Skor'
                      : 'Soal Berikutnya'}
                  </button>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* Detail & Writing Canvas Modal */}
      {selectedKana && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kana-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2942]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 dark:bg-slate-950/75"
          onClick={() => setSelectedKana(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#CFE5F7] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6 dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
                  {scriptLabel} · {groupLabel}
                </p>
                <h2
                  id="kana-modal-title"
                  className="mt-0.5 flex items-baseline gap-3"
                >
                  <span className="font-jp text-4xl font-bold text-[#0F2942] dark:text-slate-100">
                    {selectedKana.char}
                  </span>
                  <span className="text-lg font-bold text-[#0369A1] dark:text-sky-300">
                    {selectedKana.romaji}
                  </span>
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedKana(null)}
                aria-label="Tutup jendela huruf"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#CFE5F7] bg-[#F8FBFE] text-[#4F6E8C] transition-colors hover:bg-[#EAF4FC] hover:text-[#0F2942] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Audio Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSpeak(
                    selectedKana.char,
                    `kana-modal-${selectedKana.char}`,
                    0.85
                  )
                }
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
                  activeAudioId === `kana-modal-${selectedKana.char}`
                    ? 'bg-[#0369A1] text-white dark:bg-sky-700'
                    : 'bg-[#0284C7] text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500'
                }`}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Putar Audio (Normal)
              </button>
              <button
                type="button"
                onClick={() =>
                  onSpeak(
                    selectedKana.char,
                    `kana-modal-slow-${selectedKana.char}`,
                    0.6
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3.5 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Lambat
              </button>
            </div>

            {/* Interactive Canvas */}
            <div className="mt-4">
              <KanaCanvas
                character={selectedKana.char}
                scriptLabel={scriptLabel}
              />
            </div>

            {/* Prev / Next Navigation */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleStepKana(-1)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3.5 text-xs font-semibold text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Huruf Sebelumnya
              </button>
              <span className="text-[11px] font-medium text-[#4F6E8C] tabular-nums dark:text-slate-400">
                {selectedIndex + 1} / {flatChars.length}
              </span>
              <button
                type="button"
                onClick={() => handleStepKana(1)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3.5 text-xs font-semibold text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Huruf Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
