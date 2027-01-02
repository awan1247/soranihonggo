import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  createDefaultStudyGoals,
  normalizeStudyGoals,
  type StudyGoalsState,
} from './studyGoals';
import {
  mergeMemoryStatusMaps,
  sanitizeMemoryStatusMap,
  type MemoryStatusMap,
} from './memoryStatus';
import {
  createDefaultReminderSettings,
  reminderSettingsEqual,
  sanitizeReminderSettings,
  type ReminderSettings,
} from './reminders';

export interface QuizScoreRecord {
  id: string;
  module: 'kotoba' | 'bunpou' | 'kanji';
  label: string;
  score: number;
  correctCount: number;
  total: number;
  chapter?: number;
  completedAt: string;
}

export interface LocalProgressSnapshot {
  masteredIds: string[];
  memoryStatusMap: MemoryStatusMap;
  completedChapters: number[];
  quizScores: QuizScoreRecord[];
  studyGoals: StudyGoalsState;
  reminderSettings?: ReminderSettings;
  selectedMinnaChapter: number;
  showFurigana: boolean;
  updatedAtMs: number;
}

export const STORAGE_COMPLETED_CHAPTERS_KEY = 'soranihongo_completed_chapters_v1';
export const STORAGE_QUIZ_SCORES_KEY = 'soranihongo_quiz_scores_v1';
export const STORAGE_LAST_UPDATED_KEY = 'soranihongo_last_updated_ms_v1';

const MAX_MASTERED = 3000;
const MAX_QUIZ_SCORES = 50;
const MAX_ACTIVE_DAYS = 180;
const MAX_COUNTED_TODAY = 500;

export function sanitizeSafeUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeMasteredIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0 && item.length <= 80) {
      unique.add(item);
      if (unique.size >= MAX_MASTERED) break;
    }
  }
  return Array.from(unique);
}

export function sanitizeCompletedChapters(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<number>();
  for (const item of raw) {
    const num = Number(item);
    if (Number.isInteger(num) && num >= 1 && num <= 50) {
      unique.add(num);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function sanitizeQuizScores(raw: unknown): QuizScoreRecord[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: QuizScoreRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<QuizScoreRecord>;
    const moduleVal =
      rec.module === 'kotoba' || rec.module === 'bunpou' || rec.module === 'kanji'
        ? rec.module
        : null;
    if (!moduleVal || typeof rec.id !== 'string' || rec.id.length > 100) continue;
    const total = Math.max(1, Math.min(500, Math.round(Number(rec.total) || 1)));
    const correctCount = Math.max(
      0,
      Math.min(total, Math.round(Number(rec.correctCount) || 0))
    );
    const score = Math.max(0, Math.min(100, Math.round(Number(rec.score) || 0)));
    const chapterNum =
      typeof rec.chapter === 'number' &&
      Number.isInteger(rec.chapter) &&
      rec.chapter >= 1 &&
      rec.chapter <= 50
        ? rec.chapter
        : undefined;
    cleaned.push({
      id: rec.id,
      module: moduleVal,
      label:
        typeof rec.label === 'string'
          ? rec.label.slice(0, 80)
          : `Kuis ${moduleVal}`,
      score,
      correctCount,
      total,
      ...(chapterNum !== undefined ? { chapter: chapterNum } : {}),
      completedAt:
        typeof rec.completedAt === 'string'
          ? rec.completedAt.slice(0, 40)
          : new Date().toISOString(),
    });
    if (cleaned.length >= MAX_QUIZ_SCORES) break;
  }
  return cleaned.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
}

export function sanitizeStudyGoals(raw: unknown): StudyGoalsState {
  const defaults = createDefaultStudyGoals();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as Partial<StudyGoalsState>;
  const clampTarget = (val: unknown, fallback: number, max: number) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(max, Math.round(n));
  };
  const merged: StudyGoalsState = {
    activePeriod: parsed.activePeriod === 'weekly' ? 'weekly' : 'daily',
    dailyTargets: {
      kotoba: clampTarget(parsed.dailyTargets?.kotoba, defaults.dailyTargets.kotoba, 100),
      quiz: clampTarget(parsed.dailyTargets?.quiz, defaults.dailyTargets.quiz, 30),
      practice: clampTarget(
        parsed.dailyTargets?.practice,
        defaults.dailyTargets.practice,
        30
      ),
    },
    weeklyTargets: {
      kotoba: clampTarget(
        parsed.weeklyTargets?.kotoba,
        defaults.weeklyTargets.kotoba,
        500
      ),
      quiz: clampTarget(parsed.weeklyTargets?.quiz, defaults.weeklyTargets.quiz, 150),
      practice: clampTarget(
        parsed.weeklyTargets?.practice,
        defaults.weeklyTargets.practice,
        150
      ),
    },
    dailyKey:
      typeof parsed.dailyKey === 'string' ? parsed.dailyKey.slice(0, 16) : defaults.dailyKey,
    dailyCounts: {
      kotoba: Math.max(0, Math.round(Number(parsed.dailyCounts?.kotoba) || 0)),
      quiz: Math.max(0, Math.round(Number(parsed.dailyCounts?.quiz) || 0)),
      practice: Math.max(0, Math.round(Number(parsed.dailyCounts?.practice) || 0)),
    },
    weeklyKey:
      typeof parsed.weeklyKey === 'string'
        ? parsed.weeklyKey.slice(0, 16)
        : defaults.weeklyKey,
    weeklyCounts: {
      kotoba: Math.max(0, Math.round(Number(parsed.weeklyCounts?.kotoba) || 0)),
      quiz: Math.max(0, Math.round(Number(parsed.weeklyCounts?.quiz) || 0)),
      practice: Math.max(0, Math.round(Number(parsed.weeklyCounts?.practice) || 0)),
    },
    activeDays: Array.isArray(parsed.activeDays)
      ? parsed.activeDays
          .filter((d): d is string => typeof d === 'string' && d.length <= 16)
          .slice(-MAX_ACTIVE_DAYS)
      : [],
    countedPracticeToday: Array.isArray(parsed.countedPracticeToday)
      ? parsed.countedPracticeToday
          .filter((x): x is string => typeof x === 'string' && x.length <= 80)
          .slice(-MAX_COUNTED_TODAY)
      : [],
    countedKotobaToday: Array.isArray(parsed.countedKotobaToday)
      ? parsed.countedKotobaToday
          .filter((x): x is string => typeof x === 'string' && x.length <= 80)
          .slice(-MAX_COUNTED_TODAY)
      : [],
  };
  return normalizeStudyGoals(merged);
}

export function loadCompletedChapters(): number[] {
  try {
    const saved = localStorage.getItem(STORAGE_COMPLETED_CHAPTERS_KEY);
    return saved ? sanitizeCompletedChapters(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

export function saveCompletedChapters(chapters: number[]): void {
  try {
    localStorage.setItem(STORAGE_COMPLETED_CHAPTERS_KEY, JSON.stringify(chapters));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQuizScores(): QuizScoreRecord[] {
  try {
    const saved = localStorage.getItem(STORAGE_QUIZ_SCORES_KEY);
    return saved ? sanitizeQuizScores(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

export function saveQuizScores(scores: QuizScoreRecord[]): void {
  try {
    localStorage.setItem(STORAGE_QUIZ_SCORES_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastUpdatedMs(): number {
  try {
    const saved = localStorage.getItem(STORAGE_LAST_UPDATED_KEY);
    const num = saved ? Number(saved) : 0;
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function saveLastUpdatedMs(ms: number): void {
  try {
    localStorage.setItem(STORAGE_LAST_UPDATED_KEY, String(ms));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeStudyGoals(
  localRaw: StudyGoalsState,
  cloudRaw: StudyGoalsState,
  preferCloud: boolean
): StudyGoalsState {
  const local = normalizeStudyGoals(localRaw);
  const cloud = normalizeStudyGoals(cloudRaw);
  const activeDays = Array.from(
    new Set([...cloud.activeDays, ...local.activeDays])
  )
    .sort()
    .slice(-MAX_ACTIVE_DAYS);

  const countedKotobaToday = Array.from(
    new Set([...cloud.countedKotobaToday, ...local.countedKotobaToday])
  ).slice(-MAX_COUNTED_TODAY);
  const countedPracticeToday = Array.from(
    new Set([...cloud.countedPracticeToday, ...local.countedPracticeToday])
  ).slice(-MAX_COUNTED_TODAY);

  const sameDay = local.dailyKey === cloud.dailyKey;
  const sameWeek = local.weeklyKey === cloud.weeklyKey;

  return {
    activePeriod: preferCloud ? cloud.activePeriod : local.activePeriod,
    dailyTargets: preferCloud ? cloud.dailyTargets : local.dailyTargets,
    weeklyTargets: preferCloud ? cloud.weeklyTargets : local.weeklyTargets,
    dailyKey: local.dailyKey,
    dailyCounts: {
      kotoba: Math.max(local.dailyCounts.kotoba, sameDay ? cloud.dailyCounts.kotoba : 0),
      quiz: Math.max(local.dailyCounts.quiz, sameDay ? cloud.dailyCounts.quiz : 0),
      practice: Math.max(
        local.dailyCounts.practice,
        sameDay ? cloud.dailyCounts.practice : 0
      ),
    },
    weeklyKey: local.weeklyKey,
    weeklyCounts: {
      kotoba: Math.max(
        local.weeklyCounts.kotoba,
        sameWeek ? cloud.weeklyCounts.kotoba : 0
      ),
      quiz: Math.max(local.weeklyCounts.quiz, sameWeek ? cloud.weeklyCounts.quiz : 0),
      practice: Math.max(
        local.weeklyCounts.practice,
        sameWeek ? cloud.weeklyCounts.practice : 0
      ),
    },
    activeDays,
    countedKotobaToday,
    countedPracticeToday,
  };
}

export function mergeLocalAndCloud(
  local: LocalProgressSnapshot,
  cloud: LocalProgressSnapshot
): { merged: LocalProgressSnapshot; shouldPushToCloud: boolean } {
  const preferCloud = cloud.updatedAtMs >= local.updatedAtMs;
  const masteredIds = Array.from(
    new Set([...cloud.masteredIds, ...local.masteredIds])
  ).slice(0, MAX_MASTERED);
  const completedChapters = Array.from(
    new Set([...cloud.completedChapters, ...local.completedChapters])
  ).sort((a, b) => a - b);

  const scoreMap = new Map<string, QuizScoreRecord>();
  for (const s of [...cloud.quizScores, ...local.quizScores]) {
    const existing = scoreMap.get(s.id);
    if (!existing || s.completedAt > existing.completedAt) {
      scoreMap.set(s.id, s);
    }
  }
  const quizScores = Array.from(scoreMap.values())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, MAX_QUIZ_SCORES);

  const memoryStatusMap = mergeMemoryStatusMaps(
    local.memoryStatusMap,
    cloud.memoryStatusMap,
    preferCloud
  );

  // Keep masteredIds consistent with any 'mastered' entries in memoryStatusMap
  const combinedMastered = new Set(masteredIds);
  for (const [id, st] of Object.entries(memoryStatusMap)) {
    if (st === 'mastered') combinedMastered.add(id);
  }
  const syncedMasteredIds = Array.from(combinedMastered).slice(0, MAX_MASTERED);

  const studyGoals = mergeStudyGoals(local.studyGoals, cloud.studyGoals, preferCloud);
  const localReminder = local.reminderSettings ?? createDefaultReminderSettings();
  const cloudReminder = cloud.reminderSettings;
  const mergedReminder =
    cloudReminder && preferCloud ? cloudReminder : localReminder;

  const merged: LocalProgressSnapshot = {
    masteredIds: syncedMasteredIds,
    memoryStatusMap,
    completedChapters,
    quizScores,
    studyGoals,
    reminderSettings: mergedReminder,
    selectedMinnaChapter: preferCloud
      ? cloud.selectedMinnaChapter
      : local.selectedMinnaChapter,
    showFurigana: preferCloud ? cloud.showFurigana : local.showFurigana,
    updatedAtMs: Math.max(local.updatedAtMs, cloud.updatedAtMs, Date.now()),
  };

  const cloudMasteredSet = new Set(cloud.masteredIds);
  const cloudChapterSet = new Set(cloud.completedChapters);
  const cloudScoreSet = new Set(cloud.quizScores.map((s) => s.id));
  const cloudHasAllMemory = Object.entries(local.memoryStatusMap).every(
    ([id, st]) => cloud.memoryStatusMap[id] === st
  );
  const cloudHasReminder =
    cloudReminder !== undefined &&
    reminderSettingsEqual(localReminder, cloudReminder);
  const cloudHasAll =
    local.masteredIds.every((id) => cloudMasteredSet.has(id)) &&
    cloudHasAllMemory &&
    cloudHasReminder &&
    local.completedChapters.every((ch) => cloudChapterSet.has(ch)) &&
    local.quizScores.every((s) => cloudScoreSet.has(s.id)) &&
    local.studyGoals.dailyCounts.kotoba <= cloud.studyGoals.dailyCounts.kotoba &&
    local.studyGoals.dailyCounts.quiz <= cloud.studyGoals.dailyCounts.quiz &&
    local.studyGoals.dailyCounts.practice <= cloud.studyGoals.dailyCounts.practice &&
    local.studyGoals.weeklyCounts.kotoba <= cloud.studyGoals.weeklyCounts.kotoba &&
    local.studyGoals.weeklyCounts.quiz <= cloud.studyGoals.weeklyCounts.quiz &&
    local.studyGoals.weeklyCounts.practice <= cloud.studyGoals.weeklyCounts.practice &&
    local.updatedAtMs <= cloud.updatedAtMs;

  return { merged, shouldPushToCloud: !cloudHasAll };
}

export async function fetchCloudProgress(
  uid: string
): Promise<LocalProgressSnapshot | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawChapter = Number(data.selectedMinnaChapter);
    const selectedMinnaChapter =
      Number.isInteger(rawChapter) && rawChapter >= 1 && rawChapter <= 50
        ? rawChapter
        : 1;
    const rawUpdatedAtMs = Number(data.updatedAtMs);
    return {
      masteredIds: sanitizeMasteredIds(data.masteredIds),
      memoryStatusMap: sanitizeMemoryStatusMap(data.memoryStatusMap),
      completedChapters: sanitizeCompletedChapters(data.completedChapters),
      quizScores: sanitizeQuizScores(data.quizScores),
      studyGoals: sanitizeStudyGoals(data.studyGoals),
      reminderSettings: data.reminderSettings
        ? sanitizeReminderSettings(data.reminderSettings)
        : undefined,
      selectedMinnaChapter,
      showFurigana: typeof data.showFurigana === 'boolean' ? data.showFurigana : true,
      updatedAtMs:
        Number.isFinite(rawUpdatedAtMs) && rawUpdatedAtMs > 0 ? rawUpdatedAtMs : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  user: User,
  snapshot: LocalProgressSnapshot
): Promise<void> {
  const path = `users/${user.uid}`;
  const payload = {
    uid: user.uid,
    displayName: (user.displayName ?? '').slice(0, 80),
    email: (user.email ?? '').slice(0, 120),
    photoURL: sanitizeSafeUrl(user.photoURL) ?? '',
    masteredIds: sanitizeMasteredIds(snapshot.masteredIds),
    memoryStatusMap: sanitizeMemoryStatusMap(snapshot.memoryStatusMap),
    completedChapters: sanitizeCompletedChapters(snapshot.completedChapters),
    quizScores: sanitizeQuizScores(snapshot.quizScores),
    studyGoals: sanitizeStudyGoals(snapshot.studyGoals),
    reminderSettings: sanitizeReminderSettings(snapshot.reminderSettings),
    selectedMinnaChapter:
      Number.isInteger(snapshot.selectedMinnaChapter) &&
      snapshot.selectedMinnaChapter >= 1 &&
      snapshot.selectedMinnaChapter <= 50
        ? snapshot.selectedMinnaChapter
        : 1,
    showFurigana: Boolean(snapshot.showFurigana),
    updatedAtMs: snapshot.updatedAtMs,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid), payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function getFriendlyFirebaseError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Jendela login Google ditutup sebelum selesai.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Pop-up login diblokir oleh browser. Izinkan pop-up untuk masuk.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'Domain ini belum diizinkan di Firebase Console (Authentication → Settings → Authorized domains).';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method).';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Gagal terhubung ke jaringan. Periksa koneksi internet Anda.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Akses Firestore ditolak. Pastikan aturan keamanan (Firestore Rules) sudah mengizinkan pengguna menulis data miliknya sendiri.';
  }
  if (raw.includes('quota') || raw.includes('Quota exceeded')) {
    return 'Kuota harian Firestore sementara penuh. Progres tetap tersimpan lokal.';
  }
  return 'Sinkronisasi belum berhasil saat ini. Progres Anda tetap aman di perangkat ini.';
}
