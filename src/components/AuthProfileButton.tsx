import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  CloudOff,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { sanitizeSafeUrl, type QuizScoreRecord } from '../utils/cloudSync';

export type SyncStatus = 'guest' | 'syncing' | 'synced' | 'error';

interface AuthProfileButtonProps {
  user: User | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  masteredCount: number;
  completedChaptersCount: number;
  quizScores: QuizScoreRecord[];
  isDark: boolean;
  onToggleTheme: () => void;
  remindersEnabled: boolean;
  onOpenReminders: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onManualSync: () => Promise<void>;
  onDismissError: () => void;
  compactOnNonHome?: boolean;
}

function GoogleIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function getInitials(name: string | null | undefined): string {
  if (!name) return 'S';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AuthProfileButton({
  user,
  authReady,
  syncStatus,
  syncError,
  lastSyncedAt,
  masteredCount,
  completedChaptersCount,
  quizScores,
  isDark,
  onToggleTheme,
  remindersEnabled,
  onOpenReminders,
  onSignIn,
  onSignOut,
  onManualSync,
  onDismissError,
  compactOnNonHome = false,
}: AuthProfileButtonProps) {
  const [open, setOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const safePhoto = sanitizeSafeUrl(user?.photoURL);

  useEffect(() => {
    setImgFailed(false);
  }, [safePhoto]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleLoginClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogoutClick = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut();
      setOpen(false);
    } finally {
      setSigningOut(false);
    }
  };

  if (!authReady) {
    return (
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#CFE5F7] bg-white/80 text-[#0284C7] dark:border-slate-700 dark:bg-slate-800/80 dark:text-sky-300"
        aria-label="Memeriksa status akun"
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  const settingsSection = (
    <div className="space-y-2 border-t border-[#EAF4FC] px-3.5 py-3 dark:border-slate-700/70">
      <p className="px-0.5 text-[11px] font-semibold text-[#4F6E8C] dark:text-slate-400">
        Pengaturan Aplikasi
      </p>

      {/* Mode Siang / Mode Malam (Liquid Glass) */}
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        onClick={onToggleTheme}
        className="flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl border border-[#DCECF8] bg-[#F4F9FD]/90 px-3 py-2 text-left transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/80 dark:hover:bg-slate-700/80"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-amber-300">
            {isDark ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold text-[#0F2942] dark:text-slate-100">
              {isDark ? 'Mode Malam' : 'Mode Siang (Liquid Glass)'}
            </span>
            <span className="block truncate text-[10px] text-[#4F6E8C] dark:text-slate-400">
              {isDark ? 'Ketuk untuk beralih ke siang' : 'Ketuk untuk beralih ke malam'}
            </span>
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
            isDark ? 'bg-sky-500' : 'bg-[#CBD5E1]'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              isDark ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Pengingat Belajar (Pagi, Siang, Malam) */}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpenReminders();
        }}
        className="flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl border border-[#DCECF8] bg-[#F4F9FD]/90 px-3 py-2 text-left transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/80 dark:hover:bg-slate-700/80"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-sky-300">
            <Bell className="h-4 w-4" aria-hidden="true" />
            {remindersEnabled && (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
              />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold text-[#0F2942] dark:text-slate-100">
              Pengingat Belajar
            </span>
            <span className="block truncate text-[10px] text-[#4F6E8C] dark:text-slate-400">
              Pagi, Siang &amp; Malam · {remindersEnabled ? 'Aktif' : 'Nonaktif'}
            </span>
          </span>
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-[#4F6E8C] dark:text-slate-400"
          aria-hidden="true"
        />
      </button>
    </div>
  );

  if (!user) {
    return (
      <div ref={containerRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          title="Profil, Mode Siang/Malam, Pengingat Belajar & Login Google"
          className="inline-flex min-h-[36px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#CFE5F7] bg-white/95 px-2.5 text-xs font-semibold text-[#0F2942] shadow-sm transition-colors hover:border-[#9ACCF0] hover:bg-[#F4F9FD] focus-visible:outline-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700 sm:px-3"
        >
          <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E5F1FA] text-[#0369A1] dark:bg-sky-500/20 dark:text-sky-300">
            <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {remindersEnabled && (
              <span
                aria-hidden="true"
                className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800"
              />
            )}
          </span>
          <span className={compactOnNonHome ? 'hidden sm:inline' : 'inline'}>
            Tamu
          </span>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white/95 shadow-xl shadow-[#0284C7]/10 backdrop-blur-xl dark:border-slate-700 dark:bg-[#131D31]/95 dark:shadow-slate-950/70"
          >
            <div className="flex items-center gap-3 bg-[#F8FBFE]/80 p-4 dark:bg-slate-900/60">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E5F1FA] text-[#0369A1] dark:bg-sky-500/20 dark:text-sky-300">
                <UserIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#0F2942] dark:text-white">
                  Mode Tamu (Lokal)
                </p>
                <p className="text-[11px] text-[#4F6E8C] dark:text-slate-400">
                  Masuk dengan Google untuk sinkronisasi cloud
                </p>
              </div>
            </div>

            {settingsSection}

            {syncError && (
              <div
                role="alert"
                className="mx-3.5 mb-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[11px] leading-relaxed text-[#991B1B] dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300"
              >
                <p>{syncError}</p>
                <button
                  type="button"
                  onClick={onDismissError}
                  className="mt-1 font-semibold text-[#0369A1] hover:underline dark:text-sky-300"
                >
                  Tutup
                </button>
              </div>
            )}

            <div className="border-t border-[#EAF4FC] bg-[#F8FBFE]/80 p-3.5 dark:border-slate-700/70 dark:bg-slate-900/60">
              <button
                type="button"
                onClick={handleLoginClick}
                disabled={signingIn}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#0F2942] shadow-sm transition-colors hover:bg-[#EAF4FC] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {signingIn ? (
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin text-[#0284C7] dark:text-sky-300"
                    aria-hidden="true"
                  />
                ) : (
                  <GoogleIcon />
                )}
                <span>{signingIn ? 'Memuat...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const displayName = user.displayName || 'Pengguna SoraNihongo';
  const shortName = displayName.split(/\s+/)[0];
  const recentScores = quizScores.slice(0, 3);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex min-h-[36px] max-w-[190px] items-center gap-2 rounded-lg border border-[#CFE5F7] bg-white/95 py-1 pl-1 pr-2.5 text-xs font-semibold text-[#0F2942] shadow-sm transition-colors hover:border-[#9ACCF0] hover:bg-[#F4F9FD] focus-visible:outline-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700"
      >
        {safePhoto && !imgFailed ? (
          <img
            src={safePhoto}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-7 w-7 shrink-0 rounded-md object-cover"
          />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#E5F1FA] text-[11px] font-bold text-[#0369A1] dark:bg-sky-500/20 dark:text-sky-300">
            {getInitials(displayName)}
          </span>
        )}
        <span
          className={`truncate ${
            compactOnNonHome ? 'hidden sm:inline' : 'inline'
          }`}
        >
          {shortName}
        </span>
        {syncStatus === 'syncing' ? (
          <Loader2
            className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0284C7] dark:text-sky-300"
            aria-label="Sedang menyinkronkan"
          />
        ) : syncStatus === 'error' ? (
          <CloudOff
            className="h-3.5 w-3.5 shrink-0 text-[#DC2626] dark:text-red-400"
            aria-label="Sinkronisasi gagal"
          />
        ) : (
          <CheckCircle2
            className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-emerald-400"
            aria-label="Tersinkron ke cloud"
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-[#CFE5F7] bg-white/95 shadow-xl shadow-[#0284C7]/10 backdrop-blur-xl dark:border-slate-700 dark:bg-[#131D31]/95 dark:shadow-slate-950/70"
        >
          {/* User Identity */}
          <div className="flex items-center gap-3 border-b border-[#EAF4FC] bg-[#F8FBFE] p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
            {safePhoto && !imgFailed ? (
              <img
                src={safePhoto}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-11 w-11 shrink-0 rounded-2xl border border-[#CFE5F7] object-cover"
              />
            ) : (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E5F1FA] text-sm font-bold text-[#0369A1] dark:bg-sky-500/20 dark:text-sky-300">
                <UserIcon className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#0F2942] dark:text-white">
                {displayName}
              </p>
              {user.email && (
                <p className="truncate text-[11px] text-[#4F6E8C] dark:text-slate-400">
                  {user.email}
                </p>
              )}
              <p
                className={`mt-0.5 text-[11px] font-medium ${
                  syncStatus === 'error'
                    ? 'text-[#DC2626] dark:text-red-400'
                    : syncStatus === 'syncing'
                      ? 'text-[#0284C7] dark:text-sky-300'
                      : 'text-[#047857] dark:text-emerald-400'
                }`}
              >
                {syncStatus === 'syncing'
                  ? 'Menyinkronkan ke Cloud...'
                  : syncStatus === 'error'
                    ? 'Sinkronisasi tertunda (tersimpan lokal)'
                    : lastSyncedAt
                      ? `Tersinkron · ${lastSyncedAt}`
                      : 'Terhubung ke Cloud'}
              </p>
            </div>
          </div>

          {/* Sync Error Notice */}
          {syncError && (
            <div className="mx-3.5 mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[11px] leading-relaxed text-[#991B1B] dark:border-red-500/35 dark:bg-red-500/12 dark:text-red-300">
              {syncError}
            </div>
          )}

          {/* Progress Summary */}
          <div className="grid grid-cols-3 gap-2 p-3.5">
            <div className="rounded-2xl bg-[#F4F9FD] px-2.5 py-2 text-center dark:bg-slate-800/75">
              <p className="text-base font-bold text-[#0284C7] tabular-nums dark:text-sky-300">
                {masteredCount}
              </p>
              <p className="text-[10px] font-medium text-[#4F6E8C] dark:text-slate-400">
                Kotoba
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F9FD] px-2.5 py-2 text-center dark:bg-slate-800/75">
              <p className="text-base font-bold text-[#0F2942] tabular-nums dark:text-slate-100">
                {completedChaptersCount}
              </p>
              <p className="text-[10px] font-medium text-[#4F6E8C] dark:text-slate-400">
                Bab Selesai
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4F9FD] px-2.5 py-2 text-center dark:bg-slate-800/75">
              <p className="text-base font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                {quizScores.length}
              </p>
              <p className="text-[10px] font-medium text-[#4F6E8C] dark:text-slate-400">
                Skor Kuis
              </p>
            </div>
          </div>

          {/* Recent Quiz Scores */}
          {recentScores.length > 0 && (
            <div className="border-t border-[#EAF4FC] px-4 py-3 dark:border-slate-700/70">
              <p className="mb-2 text-[11px] font-semibold text-[#4F6E8C] dark:text-slate-400">
                Riwayat Kuis Terakhir
              </p>
              <ul className="space-y-1.5">
                {recentScores.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-[#294B6A] dark:text-slate-300">{s.label}</span>
                    <span className="shrink-0 font-bold text-[#0369A1] tabular-nums dark:text-sky-300">
                      {s.score} ({s.correctCount}/{s.total})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {settingsSection}

          {/* Actions */}
          <div className="flex flex-col gap-2 border-t border-[#EAF4FC] bg-[#F8FBFE]/80 p-3.5 dark:border-slate-700/70 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={() => void onManualSync()}
              disabled={syncStatus === 'syncing'}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              Sinkronkan Sekarang
            </button>
            <button
              type="button"
              onClick={handleLogoutClick}
              disabled={signingOut}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
