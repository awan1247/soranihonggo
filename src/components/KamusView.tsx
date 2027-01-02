import { useMemo, useState } from 'react';
import { Search, Square, Volume2, X } from 'lucide-react';
import {
  buildOfflineDictionary,
  type DictionarySourceType,
} from '../data/dictionaryData';

interface KamusViewProps {
  showFurigana: boolean;
  activeAudioId: string | null;
  onSpeak: (text: string, id: string, rate?: number) => void;
  onStopAudio: () => void;
}

type FilterType = 'all' | DictionarySourceType;

const FILTERS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'minna', label: 'Minna no Nihongo' },
  { id: 'kanji', label: 'Basic Kanji Book' },
  { id: 'umum', label: 'Kosakata Umum' },
];

export function KamusView({
  showFurigana,
  activeAudioId,
  onSpeak,
  onStopAudio,
}: KamusViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');

  const allEntries = useMemo(() => buildOfflineDictionary(), []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allEntries.filter((item) => {
      if (filter !== 'all' && item.sourceType !== filter) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.reading.toLowerCase().includes(q) ||
        item.romaji.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        (item.extraNote?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allEntries, filter, query]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-medium text-[#0284C7] dark:text-sky-400">
          Jisho Offline · Minna no Nihongo + Basic Kanji Book + 50 Kata Umum
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2942] sm:text-3xl dark:text-slate-100">
          Kamus
        </h1>
        <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
          Cari instan menggunakan Kanji, Hiragana, Romaji, atau arti bahasa Indonesia.
        </p>
      </div>

      {/* Search Box */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0284C7] dark:text-sky-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kanji, hiragana, romaji, atau arti (mis. 銀行員, taberu, gunung)…"
          aria-label="Cari di kamus Jepang"
          autoComplete="off"
          className="min-h-[52px] w-full rounded-2xl border border-[#CFE5F7] bg-white pl-12 pr-12 text-sm text-[#0F2942] shadow-sm shadow-[#0284C7]/5 placeholder:text-[#7B9BB8] focus:border-[#0284C7] focus:outline-none sm:text-base dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-100 dark:shadow-none dark:placeholder:text-slate-500 dark:focus:border-sky-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Hapus pencarian"
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#4F6E8C] hover:bg-[#EAF4FC] dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Source Filters & Count */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="tablist"
          aria-label="Filter sumber kamus"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                    : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#4F6E8C] tabular-nums dark:text-slate-400">
          Menampilkan <strong className="text-[#0F2942] dark:text-slate-100">{results.length}</strong> dari{' '}
          {allEntries.length} entri
        </p>
      </div>

      {/* Results List */}
      {results.length === 0 ? (
        <div className="rounded-3xl border border-[#CFE5F7] bg-white p-10 text-center dark:border-slate-700/70 dark:bg-slate-900/80">
          <p className="text-base font-bold text-[#0F2942] dark:text-slate-100">
            Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-[#4F6E8C] dark:text-slate-400">
            Coba kata kunci lain dalam Kanji, Hiragana, Romaji, atau bahasa Indonesia.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-4 inline-flex min-h-[42px] items-center rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            Reset Pencarian
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {results.map((item) => {
            const audioId = `kamus-${item.id}`;
            const playing = activeAudioId === audioId;
            const speakText =
              item.sourceType === 'kanji'
                ? item.reading.split('・')[0] || item.word
                : item.reading || item.word;

            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#CFE5F7] bg-white p-4 shadow-sm shadow-[#0284C7]/5 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-jp text-xl font-bold text-[#0F2942] dark:text-slate-100">
                      {item.word}
                    </span>
                    {showFurigana && item.reading !== item.word && (
                      <span className="font-jp text-xs font-medium text-[#0284C7] dark:text-sky-400">
                        {item.reading}
                      </span>
                    )}
                    {item.romaji && (
                      <span className="text-xs text-[#4F6E8C] dark:text-slate-400">
                        {item.romaji}
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-[#294B6A] dark:text-slate-200">
                    {item.meaning}
                  </p>

                  <p className="text-xs text-[#4F6E8C] dark:text-slate-400">
                    {item.sourceLabel}
                    {item.extraNote && item.sourceType !== 'kanji'
                      ? ` · ${item.extraNote}`
                      : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    playing
                      ? onStopAudio()
                      : onSpeak(speakText, audioId, 0.9)
                  }
                  aria-label={`Dengar pelafalan ${item.word}`}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    playing
                      ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                      : 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8] dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/50'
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
      )}
    </div>
  );
}
