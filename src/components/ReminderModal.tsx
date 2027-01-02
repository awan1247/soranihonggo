import { useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  CloudSun,
  Moon,
  Send,
  Sunrise,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  REMINDER_SLOT_ORDER,
  getNotificationPermission,
  requestNotificationPermission,
  sendSystemNotification,
  type ReminderSettings,
  type ReminderSlotId,
} from '../utils/reminders';

interface ReminderModalProps {
  open: boolean;
  onClose: () => void;
  settings: ReminderSettings;
  onChange: (next: ReminderSettings) => void;
  isSyncedToCloud: boolean;
}

const SLOT_VISUALS: Record<
  ReminderSlotId,
  { icon: typeof Sunrise; iconClass: string; badge: string }
> = {
  morning: {
    icon: Sunrise,
    iconClass:
      'bg-amber-100/90 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    badge: 'Pagi',
  },
  afternoon: {
    icon: CloudSun,
    iconClass:
      'bg-sky-100/90 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    badge: 'Siang',
  },
  evening: {
    icon: Moon,
    iconClass:
      'bg-indigo-100/90 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
    badge: 'Malam',
  },
};

export function ReminderModal({
  open,
  onClose,
  settings,
  onChange,
  isSyncedToCloud,
}: ReminderModalProps) {
  const [permission, setPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  if (!open) return null;

  const handleToggleMaster = async () => {
    setFeedback(null);
    if (settings.enabled) {
      onChange({ ...settings, enabled: false });
      return;
    }

    const currentPerm = getNotificationPermission();
    setPermission(currentPerm);

    if (currentPerm === 'unsupported') {
      setFeedback({
        tone: 'warn',
        text: 'Browser atau WebView ini belum mendukung notifikasi sistem.',
      });
      return;
    }

    if (currentPerm === 'default') {
      const nextPerm = await requestNotificationPermission();
      setPermission(nextPerm);
      if (nextPerm !== 'granted') {
        setFeedback({
          tone: 'warn',
          text: 'Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser/HP agar pengingat bisa muncul.',
        });
        return;
      }
    } else if (currentPerm === 'denied') {
      setFeedback({
        tone: 'warn',
        text: 'Izin notifikasi diblokir. Buka pengaturan situs di browser/HP lalu ubah ke Izinkan.',
      });
      return;
    }

    onChange({ ...settings, enabled: true });
    setFeedback({
      tone: 'ok',
      text: 'Pengingat Belajar diaktifkan. Notifikasi akan muncul otomatis 1x per jadwal setiap hari.',
    });
  };

  const handleToggleSlot = (id: ReminderSlotId) => {
    const slot = settings.slots[id];
    onChange({
      ...settings,
      slots: {
        ...settings.slots,
        [id]: { ...slot, enabled: !slot.enabled },
      },
    });
  };

  const handleChangeSlotTime = (id: ReminderSlotId, time: string) => {
    if (!time) return;
    const slot = settings.slots[id];
    onChange({
      ...settings,
      slots: {
        ...settings.slots,
        [id]: { ...slot, time },
      },
    });
  };

  const handleTestNotification = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      let currentPerm = getNotificationPermission();
      if (currentPerm === 'default') {
        currentPerm = await requestNotificationPermission();
      }
      setPermission(currentPerm);

      if (currentPerm === 'unsupported') {
        setFeedback({
          tone: 'warn',
          text: 'Perangkat/WebView ini belum mendukung notifikasi browser.',
        });
        return;
      }
      if (currentPerm !== 'granted') {
        setFeedback({
          tone: 'warn',
          text: 'Izin notifikasi belum diberikan. Silakan izinkan notifikasi terlebih dahulu.',
        });
        return;
      }

      const result = await sendSystemNotification(
        'Sora · Tes Pengingat Belajar',
        'Ohayou! Notifikasi dan ikon aplikasi Sora sudah aktif di perangkatmu ☀️',
        `sora-test-${Date.now()}`
      );
      if (result === 'sent') {
        setFeedback({
          tone: 'ok',
          text: 'Notifikasi tes berhasil dikirim! Periksa bilah notifikasi perangkatmu.',
        });
      } else {
        setFeedback({
          tone: 'warn',
          text: 'Notifikasi belum dapat ditampilkan di browser ini.',
        });
      }
    } finally {
      setTesting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-sky-950/35 p-3 backdrop-blur-sm sm:items-center sm:p-4 dark:bg-slate-950/65"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/85 bg-white/85 p-5 shadow-2xl shadow-sky-900/15 backdrop-blur-xl sm:p-6 dark:border-slate-700 dark:bg-[#0F172A]/95 dark:shadow-slate-950/70"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300">
              {settings.enabled ? (
                <Bell className="h-5 w-5" aria-hidden="true" />
              ) : (
                <BellOff className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2
                id="reminder-modal-title"
                className="text-base font-bold text-sky-950 dark:text-white"
              >
                Pengingat Belajar Harian
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {isSyncedToCloud
                  ? 'Tersimpan lokal & tersinkron ke Google'
                  : 'Tersimpan lokal di perangkat ini'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan pengingat"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-sky-50 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Master Toggle */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-white/80 bg-sky-50/75 p-4 shadow-sm shadow-sky-900/5 dark:border-slate-700/80 dark:bg-slate-800/65 dark:shadow-none">
          <div className="min-w-0">
            <p className="text-sm font-bold text-sky-950 dark:text-white">
              Aktifkan Pengingat Belajar
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {permission === 'granted'
                ? 'Izin notifikasi sudah aktif.'
                : permission === 'denied'
                ? 'Izin notifikasi diblokir browser.'
                : permission === 'unsupported'
                ? 'Notifikasi tidak didukung di WebView ini.'
                : 'Akan meminta izin notifikasi browser.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Aktifkan Pengingat Belajar"
            onClick={() => void handleToggleMaster()}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${
              settings.enabled
                ? 'bg-[#0284C7] dark:bg-sky-500'
                : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                settings.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Inline Feedback */}
        {feedback && (
          <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${
              feedback.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200'
            }`}
          >
            {feedback.tone === 'ok' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <TriangleAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 3 Schedule Slots */}
        <div className="mt-4 space-y-3">
          {REMINDER_SLOT_ORDER.map((id) => {
            const slot = settings.slots[id];
            const visual = SLOT_VISUALS[id];
            const Icon = visual.icon;
            const dimmed = !settings.enabled || !slot.enabled;

            return (
              <div
                key={id}
                className={`rounded-2xl border p-3.5 transition-all ${
                  dimmed
                    ? 'border-slate-200/80 bg-white/50 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                    : 'border-white/90 bg-white/80 shadow-sm shadow-sky-900/5 dark:border-slate-700 dark:bg-slate-800/75 dark:shadow-none'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${visual.iconClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-sky-950 dark:text-white">
                        {slot.label}
                      </p>
                      <p className="text-[11px] font-medium text-slate-600 tabular-nums dark:text-slate-400">
                        Jadwal {visual.badge}: {slot.time}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <input
                      type="time"
                      value={slot.time}
                      aria-label={`Jam ${slot.label}`}
                      onChange={(e) => handleChangeSlotTime(id, e.target.value)}
                      className="h-9 rounded-xl border border-sky-200 bg-white px-2 text-xs font-semibold text-sky-950 tabular-nums focus:border-[#0284C7] focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      role="switch"
                      aria-checked={slot.enabled}
                      aria-label={`Aktifkan ${slot.label}`}
                      onClick={() => handleToggleSlot(id)}
                      className={`relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${
                        slot.enabled
                          ? 'bg-[#0284C7] dark:bg-sky-500'
                          : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                          slot.enabled ? 'translate-x-5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 break-words rounded-xl bg-sky-50/70 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                  “{slot.message}”
                </p>
              </div>
            );
          })}
        </div>

        {/* Test Notification Button */}
        <div className="mt-5 space-y-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTestNotification()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0284C7] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0369A1] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>
              {testing ? 'Mengirim Tes...' : 'Tes Notifikasi Sekarang'}
            </span>
          </button>
          <p className="text-center text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Pengingat muncul otomatis saat waktu cocok &amp; hanya 1x per jadwal
            setiap harinya ketika aplikasi atau tab PWA aktif di latar belakang.
          </p>
        </div>
      </div>
    </div>
  );
}
