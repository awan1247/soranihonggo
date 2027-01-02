import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ChapterOption {
  chapter: number;
  title: string;
  available: boolean;
}

interface ChapterPickerProps {
  label: string;
  chapters: ChapterOption[];
  selectedChapter: number;
  onSelectChapter: (chapter: number) => void;
}

export function ChapterPicker({
  label,
  chapters,
  selectedChapter,
  onSelectChapter,
}: ChapterPickerProps) {
  const minCh = chapters[0]?.chapter ?? 1;
  const maxCh = chapters[chapters.length - 1]?.chapter ?? minCh;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`chapter-select-${label}`}>
        Pilih bab {label}
      </label>
      <div className="flex items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white p-1 dark:border-slate-700 dark:bg-slate-900/85">
        <button
          type="button"
          disabled={selectedChapter <= minCh}
          onClick={() => onSelectChapter(Math.max(minCh, selectedChapter - 1))}
          aria-label="Bab sebelumnya"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#0369A1] transition-colors hover:bg-[#EAF4FC] disabled:opacity-35 disabled:hover:bg-transparent dark:text-sky-300 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <select
          id={`chapter-select-${label}`}
          value={selectedChapter}
          onChange={(e) => onSelectChapter(Number(e.target.value))}
          className="min-h-[36px] max-w-[230px] cursor-pointer truncate rounded-lg bg-transparent px-1.5 text-xs font-semibold text-[#0F2942] focus:outline-none sm:max-w-[280px] sm:text-sm dark:text-slate-100 dark:[&>option]:bg-slate-900 dark:[&>option]:text-slate-100"
        >
          {chapters.map((ch) => (
            <option key={ch.chapter} value={ch.chapter}>
              Bab {ch.chapter} — {ch.available ? ch.title : 'Belum diisi'}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={selectedChapter >= maxCh}
          onClick={() => onSelectChapter(Math.min(maxCh, selectedChapter + 1))}
          aria-label="Bab berikutnya"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#0369A1] transition-colors hover:bg-[#EAF4FC] disabled:opacity-35 disabled:hover:bg-transparent dark:text-sky-300 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
