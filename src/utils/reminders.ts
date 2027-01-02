export type ReminderSlotId = 'morning' | 'afternoon' | 'evening';

export interface ReminderSlot {
  enabled: boolean;
  time: string; // 24-hour HH:mm
  label: string;
  message: string;
}

export interface ReminderSettings {
  enabled: boolean;
  slots: Record<ReminderSlotId, ReminderSlot>;
}

export const STORAGE_REMINDERS_KEY = 'soranihongo_reminders_v1';
export const STORAGE_REMINDERS_SENT_KEY = 'soranihongo_reminders_sent_v1';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const REMINDER_SLOT_ORDER: ReminderSlotId[] = [
  'morning',
  'afternoon',
  'evening',
];

export function createDefaultReminderSettings(): ReminderSettings {
  return {
    enabled: false,
    slots: {
      morning: {
        enabled: true,
        time: '07:00',
        label: 'Pengingat Pagi',
        message: 'Ohayou! Waktunya setor hafalan Kotoba pagi ini ☀️',
      },
      afternoon: {
        enabled: true,
        time: '12:30',
        label: 'Pengingat Siang',
        message: 'Konnichiwa! Yuk luangkan 5 menit review Kanji siang ini ☁️',
      },
      evening: {
        enabled: true,
        time: '20:00',
        label: 'Pengingat Malam',
        message: 'Konbanwa! Jangan lupa selesaikan Target Harianmu sebelum tidur 🌙',
      },
    },
  };
}

export function sanitizeReminderSettings(raw: unknown): ReminderSettings {
  const defaults = createDefaultReminderSettings();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as Partial<ReminderSettings>;

  const sanitizeSlot = (id: ReminderSlotId): ReminderSlot => {
    const def = defaults.slots[id];
    const src = parsed.slots?.[id];
    if (!src || typeof src !== 'object') return def;
    const candidate = src as Partial<ReminderSlot>;
    const validTime =
      typeof candidate.time === 'string' && TIME_RE.test(candidate.time)
        ? candidate.time
        : def.time;
    return {
      enabled: typeof candidate.enabled === 'boolean' ? candidate.enabled : def.enabled,
      time: validTime,
      label: def.label,
      message:
        typeof candidate.message === 'string' && candidate.message.trim().length > 0
          ? candidate.message.trim().slice(0, 160)
          : def.message,
    };
  };

  return {
    enabled: Boolean(parsed.enabled),
    slots: {
      morning: sanitizeSlot('morning'),
      afternoon: sanitizeSlot('afternoon'),
      evening: sanitizeSlot('evening'),
    },
  };
}

export function loadReminderSettings(): ReminderSettings {
  try {
    const saved = localStorage.getItem(STORAGE_REMINDERS_KEY);
    return saved
      ? sanitizeReminderSettings(JSON.parse(saved))
      : createDefaultReminderSettings();
  } catch {
    return createDefaultReminderSettings();
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  try {
    localStorage.setItem(STORAGE_REMINDERS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeHHMM(date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function loadSentMap(): Partial<Record<ReminderSlotId, string>> {
  try {
    const raw = localStorage.getItem(STORAGE_REMINDERS_SENT_KEY);
    return raw ? (JSON.parse(raw) as Partial<Record<ReminderSlotId, string>>) : {};
  } catch {
    return {};
  }
}

function saveSentMap(map: Partial<Record<ReminderSlotId, string>>): void {
  try {
    localStorage.setItem(STORAGE_REMINDERS_SENT_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function sendSystemNotification(
  title: string,
  body: string,
  tag: string
): Promise<'sent' | 'denied' | 'unsupported' | 'error'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission !== 'granted') {
    return 'denied';
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag,
          renotify: true,
        } as NotificationOptions);
        return 'sent';
      }
    }

    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag,
    });
    return 'sent';
  } catch {
    return 'error';
  }
}

/**
 * Checks if any enabled reminder slot matches the current local HH:mm.
 * Fires each slot at most once per calendar day.
 */
export async function checkAndTriggerDueReminders(
  settings: ReminderSettings
): Promise<ReminderSlotId | null> {
  if (!settings.enabled) return null;
  if (getNotificationPermission() !== 'granted') return null;

  const now = new Date();
  const today = getTodayKey(now);
  const currentTime = getCurrentTimeHHMM(now);
  const sentMap = loadSentMap();

  for (const id of REMINDER_SLOT_ORDER) {
    const slot = settings.slots[id];
    if (!slot.enabled) continue;
    if (slot.time !== currentTime) continue;
    if (sentMap[id] === today) continue;

    // Mark sent before awaiting to prevent duplicate triggers from overlapping intervals
    sentMap[id] = today;
    saveSentMap(sentMap);

    const status = await sendSystemNotification(
      `Sora · ${slot.label}`,
      slot.message,
      `sora-reminder-${id}-${today}`
    );
    if (status === 'sent') {
      return id;
    }
  }

  return null;
}

export function reminderSettingsEqual(
  a: ReminderSettings,
  b: ReminderSettings
): boolean {
  if (a.enabled !== b.enabled) return false;
  return REMINDER_SLOT_ORDER.every(
    (id) =>
      a.slots[id].enabled === b.slots[id].enabled &&
      a.slots[id].time === b.slots[id].time &&
      a.slots[id].message === b.slots[id].message
  );
}
