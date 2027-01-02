import { BookOpen } from 'lucide-react';

interface EmptyChapterStateProps {
  bookLabel: string;
  chapter: number;
  hintFileName: string;
  onJumpToSample?: () => void;
  sampleLabel?: string;
}

export function EmptyChapterState({
  bookLabel,
  chapter,
  hintFileName,
  onJumpToSample,
  sampleLabel = 'Kembali ke Bab 1',
}: EmptyChapterStateProps) {
  return (
    <div className="rounded-3xl border border-[#CFE5F7] bg-white p-8 text-center shadow-sm shadow-[#0284C7]/5 sm:p-12 dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-none">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
        <BookOpen className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-[#0F2942] dark:text-slate-100">
        {bookLabel} · Bab {chapter} belum diisi
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4F6E8C] dark:text-slate-400">
        Saat ini aplikasi menampilkan <strong className="text-[#0F2942] dark:text-slate-200">Bab 1</strong> sebagai prototipe lengkap. Untuk menambahkan Bab {chapter}, buat file data baru (misalnya{' '}
        <code className="rounded bg-[#EAF4FC] px-1.5 py-0.5 text-xs font-semibold text-[#0369A1] dark:bg-sky-950/60 dark:text-sky-300">
          {hintFileName}
        </code>
        ) lalu daftarkan di file indeks bab.
      </p>
      {onJumpToSample && (
        <button
          type="button"
          onClick={onJumpToSample}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-600 dark:hover:bg-sky-500"
        >
          {sampleLabel}
        </button>
      )}
    </div>
  );
}
