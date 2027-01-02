import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookOpenText,
  Cloud,
  Flame,
  Languages,
  PenLine,
  Search,
  Signpost,
  Sparkles,
  Target,
  Type,
} from 'lucide-react';
import { ALL_KANJI_CHAPTERS, KANJI_VOLUME_META } from '../data/basicKanji';
import { MINNA_CHAPTERS } from '../data/minna';
import type { AssistantPersona, KanjiVolume, TabId } from '../types';
import { sanitizeSafeUrl } from '../utils/cloudSync';
import {
  getEffectiveMemoryStatus,
  type MemoryStatusMap,
} from '../utils/memoryStatus';
import { calculateStreak, type StudyGoalsState } from '../utils/studyGoals';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  onSelectMenu: (tab: TabId) => void;
  onOpenKanjiVolume: (volume: KanjiVolume) => void;
  onOpenAssistant: (persona: AssistantPersona) => void;
  masteredIds: string[];
  memoryStatusMap: MemoryStatusMap;
  completedChapters: number[];
  selectedChapter: number;
  studyGoals: StudyGoalsState;
  user: User | null;
}

function getTimeBasedGreeting(hour: number): { jp: string; idPrefix: string } {
  if (hour >= 4 && hour <= 10) {
    return { jp: 'おはようございます！', idPrefix: 'Selamat pagi' };
  }
  if (hour >= 11 && hour <= 17) {
    return { jp: 'こんにちは！', idPrefix: 'Selamat siang' };
  }
  return { jp: 'こんばんは！', idPrefix: 'Selamat malam' };
}

const TOOL_CARDS: {
  id: TabId;
  title: string;
  jp: string;
  subtitle: string;
  description: string;
  icon: typeof Type;
  iconStyle: string;
}[] = [
  {
    id: 'kana',
    title: 'Hiragana & Katakana',
    jp: 'あ・ア',
    subtitle: 'Huruf Dasar & Kanvas',
    description:
      'Tabel lengkap dengan audio, kanvas menulis, dan mini-kuis huruf.',
    icon: Type,
    iconStyle:
      'bg-[#E5F2FC]/90 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    id: 'partikel',
    title: 'Partikel (Joshi)',
    jp: '助詞',
    subtitle: 'は・が・を・に・で',
    description:
      'Fungsi 13 partikel penting, contoh kalimat, dan kuis interaktif.',
    icon: Signpost,
    iconStyle:
      'bg-[#E5F2FC]/90 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300',
  },
  {
    id: 'sakubun',
    title: 'Sakubun',
    jp: '作文',
    subtitle: 'Genkouyoushi',
    description:
      'Lembar mengarang bergaris dengan pemeriksaan dan koreksi otomatis.',
    icon: PenLine,
    iconStyle:
      'bg-[#E7F8F0]/90 text-[#047857] dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  {
    id: 'kamus',
    title: 'Kamus',
    jp: '辞書',
    subtitle: 'Jisho Offline',
    description:
      'Cari cepat Kanji, Hiragana, Romaji, atau arti dari seluruh buku.',
    icon: Search,
    iconStyle:
      'bg-[#E5F2FC]/90 text-[#0369A1] dark:bg-indigo-500/20 dark:text-indigo-300',
  },
];

export function HomeView({
  onSelectMenu,
  onOpenKanjiVolume,
  onOpenAssistant,
  masteredIds,
  memoryStatusMap,
  completedChapters,
  selectedChapter,
  studyGoals,
  user,
}: HomeViewProps) {
  const minnaCount = Object.keys(MINNA_CHAPTERS).length;
  const kanjiValues = ALL_KANJI_CHAPTERS;
  const merahCount = kanjiValues.filter((c) => c.volume === 'merah').length;
  const hijauCount = kanjiValues.filter((c) => c.volume === 'hijau').length;

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  // Compute progress percentages for both curriculum books
  const { totalKanjiEntries, masteredKanjiCount, minnaChapterPct, kanjiPct } =
    useMemo(() => {
      let totalK = 0;
      let masteredK = 0;
      for (const ch of kanjiValues) {
        for (const entry of ch.entries) {
          totalK += 1;
          if (
            getEffectiveMemoryStatus(entry.id, memoryStatusMap, masteredSet) ===
            'mastered'
          ) {
            masteredK += 1;
          }
        }
      }
      const minnaPct =
        minnaCount > 0
          ? Math.min(100, Math.round((completedChapters.length / minnaCount) * 100))
          : 0;
      const kPct =
        totalK > 0 ? Math.min(100, Math.round((masteredK / totalK) * 100)) : 0;
      return {
        totalKanjiEntries: totalK,
        masteredKanjiCount: masteredK,
        minnaChapterPct: minnaPct,
        kanjiPct: kPct,
      };
    }, [kanjiValues, memoryStatusMap, masteredSet, completedChapters.length, minnaCount]);

  // Count mastered kotoba across Minna chapters
  const masteredKotobaCount = useMemo(() => {
    let count = 0;
    for (const ch of Object.values(MINNA_CHAPTERS)) {
      for (const item of ch.kotoba) {
        if (
          getEffectiveMemoryStatus(item.id, memoryStatusMap, masteredSet) ===
          'mastered'
        ) {
          count += 1;
        }
      }
    }
    return count;
  }, [memoryStatusMap, masteredSet]);

  // Daily goal summary
  const dailyTargets = studyGoals.dailyTargets;
  const dailyCounts = studyGoals.dailyCounts;
  const dailyPct = useMemo(() => {
    const keys: (keyof typeof dailyTargets)[] = ['kotoba', 'quiz', 'practice'];
    const sum = keys.reduce((acc, k) => {
      const ratio = dailyTargets[k] > 0 ? Math.min(1, dailyCounts[k] / dailyTargets[k]) : 1;
      return acc + ratio;
    }, 0);
    return Math.round((sum / keys.length) * 100);
  }, [dailyCounts, dailyTargets]);

  const streak = useMemo(
    () => calculateStreak(studyGoals.activeDays),
    [studyGoals.activeDays]
  );

  const [currentHour, setCurrentHour] = useState<number>(() =>
    new Date().getHours()
  );

  useEffect(() => {
    const syncHour = () => {
      const next = new Date().getHours();
      setCurrentHour((prev) => (prev === next ? prev : next));
    };
    const intervalId = window.setInterval(syncHour, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncHour();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const safePhoto = sanitizeSafeUrl(user?.photoURL);
  const firstName = user?.displayName
    ? user.displayName.split(/\s+/)[0]
    : null;
  const { jp: jpGreeting, idPrefix } = getTimeBasedGreeting(currentHour);
  const greetingLine = firstName
    ? `${jpGreeting} ${idPrefix}, ${firstName}.`
    : `${jpGreeting} ${idPrefix}.`;

  return (
    <div className="relative z-10 space-y-6 sm:space-y-7">
      {/* Section (a): Compact Hero Card with Profile, Japanese Greeting & Daily Goal Summary */}
      <section
        aria-label="Ringkasan profil dan target harian"
        className="glass-card rounded-3xl p-5 sm:p-7"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          {/* Greeting + Identity */}
          <div className="space-y-2.5 lg:col-span-7">
            <div className="flex items-center gap-3">
              {user && safePhoto && (
                <img
                  src={safePhoto}
                  alt={user.displayName || 'Foto profil'}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-2xl border border-white/80 object-cover shadow-sm dark:border-slate-600"
                />
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#0284C7] dark:text-sky-300">
                  {user
                    ? `Tersinkron ke Google · ${minnaCount} bab Minna · ${kanjiValues.length} bab Kanji`
                    : `Mode Tamu (Lokal) · ${minnaCount} bab Minna · ${kanjiValues.length} bab Kanji`}
                </p>
                <h1
                  className="mt-0.5 text-xl font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-2xl md:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  <span className="font-jp">{jpGreeting}</span>{' '}
                  <span className="font-sans">
                    {firstName ? `${idPrefix}, ${firstName}.` : `${idPrefix}.`}
                  </span>
                </h1>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#395B7B] dark:text-slate-300 sm:text-sm">
              <span className="font-jp font-medium text-[#0369A1] dark:text-sky-300">
                毎日少しずつ、がんばりましょう。
              </span>{' '}
              Sedikit demi sedikit setiap hari agar hafalan semakin kuat.
            </p>
          </div>

          {/* Compact Daily Goal Summary */}
          <div className="rounded-2xl border border-[#DCECF8]/80 bg-white/65 p-4 backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/55 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E5F2FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0F2942] dark:text-slate-100">
                    Target Harian
                  </p>
                  <p className="text-[11px] text-[#4F6E8C] tabular-nums dark:text-slate-400">
                    Bab terakhir: Bab {selectedChapter} · Kotoba hafal:{' '}
                    {masteredKotobaCount}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {streak > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#C2410C] tabular-nums dark:text-amber-300">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {streak}h
                  </span>
                )}
                <span className="text-base font-bold text-[#0284C7] tabular-nums dark:text-sky-300">
                  {dailyPct}%
                </span>
              </div>
            </div>

            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-700"
              aria-hidden="true"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  dailyPct >= 100
                    ? 'bg-emerald-500'
                    : 'bg-[#0284C7] dark:bg-sky-400'
                }`}
                style={{ width: `${dailyPct}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[#395B7B] tabular-nums dark:text-slate-300">
              <span>
                Kotoba{' '}
                <strong className="text-[#0F2942] dark:text-white">
                  {Math.min(dailyCounts.kotoba, dailyTargets.kotoba)}/{dailyTargets.kotoba}
                </strong>
              </span>
              <span>
                Kuis{' '}
                <strong className="text-[#0F2942] dark:text-white">
                  {Math.min(dailyCounts.quiz, dailyTargets.quiz)}/{dailyTargets.quiz}
                </strong>
              </span>
              <span>
                Latihan{' '}
                <strong className="text-[#0F2942] dark:text-white">
                  {Math.min(dailyCounts.practice, dailyTargets.practice)}/{dailyTargets.practice}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onSelectMenu('minna')}
                className="font-semibold text-[#0284C7] hover:underline dark:text-sky-300"
              >
                Atur
              </button>
            </div>
          </div>
        </div>
        <span className="sr-only">{greetingLine}</span>
      </section>

      {/* Section (b): 2 Symmetric Large Book Cards with Chapter Progress Bars */}
      <section aria-labelledby="kurikulum-buku-heading">
        <div className="mb-3.5 flex items-baseline justify-between px-1">
          <h2
            id="kurikulum-buku-heading"
            className="text-base font-bold text-[#0F2942] dark:text-slate-100"
          >
            Kurikulum Buku
          </h2>
          <span className="text-xs font-medium text-[#395B7B] dark:text-slate-300">
            2 buku utama
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          {/* Buku 1: Minna no Nihongo */}
          <article className="glass-card-strong group flex flex-col justify-between rounded-3xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:p-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F2FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
                  <BookOpenText className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="font-jp text-lg font-bold tracking-wider text-[#0369A1] dark:text-sky-300">
                  みんなの日本語
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-[#0284C7] tabular-nums dark:text-sky-300">
                Bab 1–{minnaCount} lengkap · {completedChapters.length}/{minnaCount} bab selesai
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-2xl">
                Minna no Nihongo
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#395B7B] dark:text-slate-300">
                Materi lengkap{' '}
                <strong className="font-semibold text-[#0F2942] dark:text-slate-100">
                  Kotoba, Bunpou, Kaiwa, Choukai, dan Dokkai
                </strong>{' '}
                dengan flashcard 4 status hafalan, filter multi-bab, dan kuis gabungan.
              </p>

              {/* Progress Bar */}
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-[#4F6E8C] dark:text-slate-400">
                    Progres bab selesai
                  </span>
                  <span className="font-bold text-[#0284C7] dark:text-sky-300">
                    {minnaChapterPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-700/80">
                  <div
                    className="h-full rounded-full bg-[#0284C7] transition-all duration-500 dark:bg-sky-400"
                    style={{ width: `${minnaChapterPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCECF8]/80 pt-4 dark:border-slate-700/70">
              <span className="text-xs font-medium text-[#4F6E8C] tabular-nums dark:text-slate-400">
                {masteredKotobaCount} kotoba sudah hafal
              </span>
              <button
                type="button"
                onClick={() => onSelectMenu('minna')}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
              >
                Buka Daftar Bab
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </article>

          {/* Buku 2: Basic Kanji Book */}
          <article className="glass-card-strong group flex flex-col justify-between rounded-3xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:p-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEECEF] text-[#BE123C] dark:bg-rose-500/20 dark:text-rose-300">
                  <Languages className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="font-jp text-lg font-bold tracking-wider text-[#991B1B] dark:text-rose-300">
                  基本漢字
                </span>
              </div>

              <p className="mt-4 text-xs font-medium text-[#BE123C] tabular-nums dark:text-rose-300">
                Vol. 1 Merah ({merahCount} bab) · Vol. 2 Hijau ({hijauCount} bab)
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0F2942] dark:text-white sm:text-2xl">
                Basic Kanji Book
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#395B7B] dark:text-slate-300">
                <strong className="font-semibold text-[#0F2942] dark:text-slate-100">
                  {KANJI_VOLUME_META.merah.label}
                </strong>{' '}
                &{' '}
                <strong className="font-semibold text-[#0F2942] dark:text-slate-100">
                  {KANJI_VOLUME_META.hijau.label}
                </strong>{' '}
                dengan flashcard 3D, status hafalan, kanvas menulis, serta 3 mode kuis Kanji.
              </p>

              {/* Progress Bar */}
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-[#4F6E8C] dark:text-slate-400">
                    Progres kanji hafal ({masteredKanjiCount}/{totalKanjiEntries})
                  </span>
                  <span className="font-bold text-[#BE123C] dark:text-rose-300">
                    {kanjiPct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCECF8] dark:bg-slate-700/80">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#BE123C] to-[#059669] transition-all duration-500"
                    style={{ width: `${kanjiPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#DCECF8]/80 pt-4 dark:border-slate-700/70">
              <button
                type="button"
                onClick={() => onOpenKanjiVolume('merah')}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#BE123C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9F1239] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] sm:text-sm"
              >
                Vol. 1 (Merah)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onOpenKanjiVolume('hijau')}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 sm:text-sm"
              >
                Vol. 2 (Hijau)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Section (c): Uniform 2x2 Grid for Kana, Partikel, Sakubun, and Kamus */}
      <section aria-labelledby="materi-dasar-heading">
        <div className="mb-3.5 flex items-baseline justify-between px-1">
          <h2
            id="materi-dasar-heading"
            className="text-base font-bold text-[#0F2942] dark:text-slate-100"
          >
            Materi Dasar & Alat Bantu
          </h2>
          <span className="text-xs font-medium text-[#395B7B] tabular-nums dark:text-slate-300">
            4 alat belajar
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
          {TOOL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectMenu(card.id)}
                className="glass-card group flex flex-col justify-between rounded-3xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] sm:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-11 sm:w-11 ${card.iconStyle}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-jp rounded-xl bg-white/75 px-2 py-1 text-sm font-bold text-[#0369A1] dark:bg-slate-800/80 dark:text-sky-300 sm:text-base">
                      {card.jp}
                    </span>
                  </div>

                  <p className="mt-3.5 text-[11px] font-medium text-[#0284C7] dark:text-sky-300 sm:text-xs">
                    {card.subtitle}
                  </p>
                  <h3 className="mt-0.5 text-sm font-bold leading-snug text-[#0F2942] dark:text-white sm:text-base">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 hidden text-xs leading-relaxed text-[#395B7B] dark:text-slate-300 sm:block">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] transition-transform group-hover:translate-x-0.5 dark:text-sky-300">
                  <span>Buka</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Dual-Persona AI Assistant: Sora & Kumo-sensei */}
      <section aria-labelledby="asisten-ai-heading">
        <div className="mb-3.5 flex items-baseline justify-between px-1">
          <h2
            id="asisten-ai-heading"
            className="text-base font-bold text-[#0F2942] dark:text-slate-100"
          >
            Sora &amp; Kumo-sensei (Asisten AI)
          </h2>
          <span className="text-xs font-medium text-[#0284C7] dark:text-sky-300">
            Suara Natural Gemini
          </span>
        </div>

        <div className="glass-card-strong overflow-hidden rounded-3xl p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Sora Card */}
            <button
              type="button"
              onClick={() => onOpenAssistant('sora')}
              className="group flex items-start gap-3.5 overflow-hidden rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-500/90 to-blue-600/85 p-4 text-left text-white shadow-md shadow-sky-900/10 transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:border-sky-400/50"
            >
              <span className="font-jp flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25 text-2xl font-bold text-white shadow-sm">
                空
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-sky-100" aria-hidden="true" />
                  <h3 className="text-base font-bold leading-tight">Sora (空)</h3>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-sky-50">
                  Sahabat belajar cewek yang ceria &amp; santai untuk latihan ngobrol Kaiwa natural.
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-white">
                  Ngobrol · Suara Aoede
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>

            {/* Kumo-sensei Card */}
            <button
              type="button"
              onClick={() => onOpenAssistant('kumo')}
              className="group flex items-start gap-3.5 overflow-hidden rounded-2xl border border-white/90 bg-white/80 p-4 text-left text-sky-950 shadow-md shadow-sky-900/5 transition-all hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:border-slate-600/80 dark:bg-slate-800/85 dark:text-white dark:hover:bg-slate-800"
            >
              <span className="font-jp flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-2xl font-bold text-sky-950 shadow-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white">
                雲
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Cloud className="h-3.5 w-3.5 text-[#0284C7] dark:text-sky-300" aria-hidden="true" />
                  <h3 className="text-base font-bold leading-tight">
                    Kumo-sensei (雲先生)
                  </h3>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  Guru laki-laki yang sabar untuk membedah Bunpou, partikel, dan koreksi Sakubun.
                </p>
                <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-sky-300">
                  Belajar · Suara Charon
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Smart PWA Install Card (only shown when opened in browser & not yet installed) */}
      <PWAInstallButton variant="card" />
    </div>
  );
}
