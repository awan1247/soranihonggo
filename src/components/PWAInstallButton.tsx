import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export function PWAInstallButton({
  variant = 'header',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, installApp } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Completely hide when already running as an installed app (standalone mode)
  // or when the browser neither exposes beforeinstallprompt nor is Safari iOS
  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await installApp();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <section
          aria-label="Pasang aplikasi Sora"
          className="glass-card rounded-3xl p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <img
                src="/icon-192.png"
                alt="Ikon Sora"
                className="h-12 w-12 shrink-0 rounded-2xl border border-white/80 object-cover shadow-sm dark:border-slate-700"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Smartphone
                    className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-sky-300"
                    aria-hidden="true"
                  />
                  <h2 className="truncate text-sm font-bold text-[#0F2942] dark:text-white sm:text-base">
                    Unduh &amp; Pasang Aplikasi Sora
                  </h2>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#395B7B] dark:text-slate-300">
                  Buka seluruh materi buku, flashcard, dan kanvas menulis 100%
                  offline langsung dari layar utama HP.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClick}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0284C7] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0369A1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 sm:w-auto"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh &amp; Pasang Aplikasi Sora</span>
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Unduh & Pasang Aplikasi Sora"
          title="Unduh & Pasang Aplikasi Sora"
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#CFE5F7] bg-white/80 px-2.5 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] focus-visible:outline-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/85 dark:text-sky-300 dark:hover:bg-slate-700"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Pasang</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F2942]/45 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-[#DCECF8] bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3.5 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/apple-touch-icon.png"
                  alt="Ikon Sora"
                  className="h-11 w-11 rounded-2xl shadow-sm"
                />
                <div>
                  <h3
                    id="ios-install-title"
                    className="text-sm font-bold text-[#0F2942] dark:text-white"
                  >
                    Pasang Aplikasi Sora
                  </h3>
                  <p className="text-xs text-[#4F6E8C] dark:text-slate-400">
                    Panduan Safari iOS
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan pasang"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4F6E8C] hover:bg-[#F4F9FD] dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="rounded-2xl border border-[#DCECF8] bg-[#F4F9FD] p-3.5 text-xs leading-relaxed text-[#0F2942] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
              Ketuk ikon{' '}
              <strong className="inline-flex items-center gap-1 font-semibold text-[#0369A1] dark:text-sky-300">
                Bagikan (Share)
                <Share className="inline h-3.5 w-3.5" aria-hidden="true" />
              </strong>{' '}
              di bawah layar Safari, lalu pilih{' '}
              <strong className="font-semibold text-[#0369A1] dark:text-sky-300">
                Tambah ke Layar Utama (Add to Home Screen)
              </strong>
              .
            </p>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#0284C7] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
