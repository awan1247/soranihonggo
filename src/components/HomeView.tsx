import {
  ArrowRight,
  BookOpenText,
  Languages,
  PenLine,
  Search,
  Signpost,
  Type,
} from 'lucide-react';
import { ALL_KANJI_CHAPTERS, KANJI_VOLUME_META } from '../data/basicKanji';
import { MINNA_CHAPTERS } from '../data/minna';
import type { KanjiVolume, TabId } from '../types';

interface HomeViewProps {
  onSelectMenu: (tab: TabId) => void;
  onOpenKanjiVolume: (volume: KanjiVolume) => void;
  masteredKotobaCount: number;
  selectedChapter: number;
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
      'Tabel Seion, Dakuon, Handakuon, dan Yoon lengkap dengan audio, latihan kanvas menulis, serta mini-kuis.',
    icon: Type,
    iconStyle: 'bg-[#E5F2FC]/90 text-[#0284C7]',
  },
  {
    id: 'partikel',
    title: 'Partikel (Joshi)',
    jp: '助',
    subtitle: 'は・が・を・に・で',
    description:
      'Penjelasan fungsi lengkap 13 partikel penting, perbandingan penggunaan, contoh kalimat, dan kuis partikel.',
    icon: Signpost,
    iconStyle: 'bg-[#E5F2FC]/90 text-[#0284C7]',
  },
  {
    id: 'sakubun',
    title: 'Sakubun',
    jp: '作',
    subtitle: 'Genkouyoushi',
    description:
      'Lembar latihan mengarang bahasa Jepang bergaris dengan contoh dan pemeriksaan serta koreksi otomatis.',
    icon: PenLine,
    iconStyle: 'bg-[#E7F8F0]/90 text-[#047857]',
  },
  {
    id: 'kamus',
    title: 'Kamus',
    jp: '辞',
    subtitle: 'Jisho Offline',
    description:
      'Cari cepat kosakata Jepang, Romaji, atau arti bahasa Indonesia dari seluruh database Bab 1–50.',
    icon: Search,
    iconStyle: 'bg-[#E5F2FC]/90 text-[#0369A1]',
  },
];

export function HomeView({
  onSelectMenu,
  onOpenKanjiVolume,
  masteredKotobaCount,
  selectedChapter,
}: HomeViewProps) {
  const minnaCount = Object.keys(MINNA_CHAPTERS).length;
  const kanjiValues = ALL_KANJI_CHAPTERS;
  const merahCount = kanjiValues.filter((c) => c.volume === 'merah').length;
  const hijauCount = kanjiValues.filter((c) => c.volume === 'hijau').length;

  return (
    <div className="relative z-10 space-y-8">
      {/* Glassmorphism Hero Card */}
      <section className="rounded-3xl border border-white/80 bg-white/65 p-6 shadow-lg shadow-[#0284C7]/5 backdrop-blur-md sm:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0284C7]">
              Minna no Nihongo ({minnaCount} bab lengkap) · Basic Kanji Book ({kanjiValues.length} bab aktif)
            </p>
            <h1
              className="mt-2 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Belajar bahasa Jepang dengan tenang, terarah, dan bertahap.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#395B7B] sm:text-base">
              Pilih buku kurikulum utama di bawah untuk mulai belajar per bab, atau gunakan alat bantu huruf dasar, partikel, menulis karangan, dan kamus offline kapan saja.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-6 border-t border-[#CFE5F7]/70 pt-4 text-sm md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div>
              <p className="text-xs text-[#4F6E8C]">Bab Terakhir</p>
              <p className="mt-0.5 text-xl font-bold text-[#0F2942] tabular-nums">
                Bab {selectedChapter}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4F6E8C]">Kotoba Hafal</p>
              <p className="mt-0.5 text-xl font-bold text-[#0284C7] tabular-nums">
                {masteredKotobaCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bagian 1 — Kurikulum Buku (Kartu Utama Besar) */}
      <section aria-labelledby="kurikulum-buku-heading">
        <div className="mb-4 flex items-baseline justify-between px-1">
          <h2
            id="kurikulum-buku-heading"
            className="text-base font-bold text-[#0F2942]"
          >
            Kurikulum Buku
          </h2>
          <span className="text-xs font-medium text-[#395B7B]">
            2 buku utama
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Buku 1: Minna no Nihongo */}
          <article className="group flex flex-col justify-between rounded-3xl border border-white/85 bg-white/75 p-6 shadow-md shadow-[#0284C7]/5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/90 hover:shadow-lg hover:shadow-[#0284C7]/10 sm:p-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#E5F2FC] text-[#0284C7]">
                  <BookOpenText className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="font-jp text-lg font-bold tracking-wider text-[#0369A1]">
                  みんなの日本語
                </span>
              </div>

              <p className="mt-5 text-xs font-medium text-[#0284C7] tabular-nums">
                Bab 1–{minnaCount} lengkap · {minnaCount} bab tersedia
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0F2942] sm:text-2xl">
                Minna no Nihongo
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#395B7B]">
                Kurikulum utama terstruktur per bab dengan navigasi cepat untuk materi{' '}
                <strong className="font-semibold text-[#0F2942]">
                  Kotoba, Bunpou, Kaiwa, Choukai, dan Dokkai
                </strong>
                . Dilengkapi mode Multi-Select Bab untuk Flashcard dan Kuis gabungan.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCECF8]/80 pt-5">
              <span className="text-xs font-medium text-[#4F6E8C] tabular-nums">
                5 materi per bab · Multi-Select Bab
              </span>
              <button
                type="button"
                onClick={() => onSelectMenu('minna')}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
              >
                Buka Daftar Bab
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </div>
          </article>

          {/* Buku 2: Basic Kanji Book */}
          <article className="group flex flex-col justify-between rounded-3xl border border-white/85 bg-white/75 p-6 shadow-md shadow-[#0284C7]/5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/90 hover:shadow-lg hover:shadow-[#0284C7]/10 sm:p-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#FEECEF] text-[#BE123C]">
                  <Languages className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="font-jp text-lg font-bold tracking-wider text-[#991B1B]">
                  基本漢字
                </span>
              </div>

              <p className="mt-5 text-xs font-medium text-[#BE123C] tabular-nums">
                Vol. 1 Merah ({merahCount} bab aktif) · Vol. 2 Hijau ({hijauCount} bab aktif)
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0F2942] sm:text-2xl">
                Basic Kanji Book
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#395B7B]">
                Belajar Kanji bertahap dari{' '}
                <strong className="font-semibold text-[#0F2942]">
                  {KANJI_VOLUME_META.merah.label}
                </strong>{' '}
                dan{' '}
                <strong className="font-semibold text-[#0F2942]">
                  {KANJI_VOLUME_META.hijau.label}
                </strong>
                . Dilengkapi Multi-Select Bab, Latihan Menulis (Canvas), serta 3 Mode Kuis Kanji.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#DCECF8]/80 pt-5">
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
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] sm:text-sm"
              >
                Vol. 2 (Hijau)
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Bagian 2 — Materi Dasar & Alat Bantu (Kartu Menu Sekunder) */}
      <section aria-labelledby="materi-dasar-heading">
        <div className="mb-4 flex items-baseline justify-between px-1">
          <h2
            id="materi-dasar-heading"
            className="text-base font-bold text-[#0F2942]"
          >
            Materi Dasar & Alat Bantu
          </h2>
          <span className="text-xs font-medium text-[#395B7B] tabular-nums">
            4 alat belajar
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectMenu(card.id)}
                className="group flex flex-col justify-between rounded-3xl border border-white/85 bg-white/65 p-5 text-left shadow-md shadow-[#0284C7]/5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/85 hover:shadow-lg hover:shadow-[#0284C7]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.iconStyle}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-jp flex h-10 min-w-10 items-center justify-center rounded-xl bg-white/75 px-2 text-base font-bold text-[#0369A1]">
                      {card.jp}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-medium text-[#0284C7]">
                    {card.subtitle}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-[#0F2942]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#395B7B]">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] transition-transform group-hover:translate-x-0.5">
                  <span>Buka</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
