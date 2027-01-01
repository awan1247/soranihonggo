export type GoalPeriod = 'daily' | 'weekly';

export interface GoalTargets {
  kotoba: number;
  quiz: number;
  practice: number;
}

export interface GoalCounts {
  kotoba: number;
  quiz: number;
  practice: number;
}

export interface StudyGoalsState {
  activePeriod: GoalPeriod;
  dailyTargets: GoalTargets;
  weeklyTargets: GoalTargets;
  dailyKey: string;
  dailyCounts: GoalCounts;
  weeklyKey: string;
  weeklyCounts: GoalCounts;
  /** Dates (YYYY-MM-DD) when the user completed at least one daily activity */
  activeDays: string[];
  /** Question/item IDs already counted today so repeated taps do not double count */
  countedPracticeToday: string[];
  countedKotobaToday: string[];
}

export const STORAGE_STUDY_GOALS_KEY = 'soranihongo_study_goals_v1';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = copy.getDay() || 7;
  copy.setDate(copy.getDate() + 4 - dayNum);
  const yearStart = new Date(copy.getFullYear(), 0, 1);
  const weekNo = Math.ceil(
    ((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${copy.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function createDefaultStudyGoals(now: Date = new Date()): StudyGoalsState {
  return {
    activePeriod: 'daily',
    dailyTargets: { kotoba: 10, quiz: 2, practice: 4 },
    weeklyTargets: { kotoba: 50, quiz: 10, practice: 20 },
    dailyKey: getLocalDateKey(now),
    dailyCounts: { kotoba: 0, quiz: 0, practice: 0 },
    weeklyKey: getIsoWeekKey(now),
    weeklyCounts: { kotoba: 0, quiz: 0, practice: 0 },
    activeDays: [],
    countedPracticeToday: [],
    countedKotobaToday: [],
  };
}

export function normalizeStudyGoals(
  raw: StudyGoalsState,
  now: Date = new Date()
): StudyGoalsState {
  const today = getLocalDateKey(now);
  const week = getIsoWeekKey(now);
  let next = raw;

  if (raw.dailyKey !== today) {
    next = {
      ...next,
      dailyKey: today,
      dailyCounts: { kotoba: 0, quiz: 0, practice: 0 },
      countedPracticeToday: [],
      countedKotobaToday: [],
    };
  }

  if (next.weeklyKey !== week) {
    next = {
      ...next,
      weeklyKey: week,
      weeklyCounts: { kotoba: 0, quiz: 0, practice: 0 },
    };
  }

  return next;
}

export function loadStudyGoals(): StudyGoalsState {
  try {
    const saved = localStorage.getItem(STORAGE_STUDY_GOALS_KEY);
    if (!saved) return createDefaultStudyGoals();
    const parsed = JSON.parse(saved) as Partial<StudyGoalsState>;
    const defaults = createDefaultStudyGoals();
    const merged: StudyGoalsState = {
      activePeriod: parsed.activePeriod === 'weekly' ? 'weekly' : 'daily',
      dailyTargets: {
        kotoba: Number(parsed.dailyTargets?.kotoba) || defaults.dailyTargets.kotoba,
        quiz: Number(parsed.dailyTargets?.quiz) || defaults.dailyTargets.quiz,
        practice:
          Number(parsed.dailyTargets?.practice) || defaults.dailyTargets.practice,
      },
      weeklyTargets: {
        kotoba:
          Number(parsed.weeklyTargets?.kotoba) || defaults.weeklyTargets.kotoba,
        quiz: Number(parsed.weeklyTargets?.quiz) || defaults.weeklyTargets.quiz,
        practice:
          Number(parsed.weeklyTargets?.practice) ||
          defaults.weeklyTargets.practice,
      },
      dailyKey: typeof parsed.dailyKey === 'string' ? parsed.dailyKey : defaults.dailyKey,
      dailyCounts: {
        kotoba: Math.max(0, Number(parsed.dailyCounts?.kotoba) || 0),
        quiz: Math.max(0, Number(parsed.dailyCounts?.quiz) || 0),
        practice: Math.max(0, Number(parsed.dailyCounts?.practice) || 0),
      },
      weeklyKey:
        typeof parsed.weeklyKey === 'string' ? parsed.weeklyKey : defaults.weeklyKey,
      weeklyCounts: {
        kotoba: Math.max(0, Number(parsed.weeklyCounts?.kotoba) || 0),
        quiz: Math.max(0, Number(parsed.weeklyCounts?.quiz) || 0),
        practice: Math.max(0, Number(parsed.weeklyCounts?.practice) || 0),
      },
      activeDays: Array.isArray(parsed.activeDays)
        ? parsed.activeDays.filter((x): x is string => typeof x === 'string')
        : [],
      countedPracticeToday: Array.isArray(parsed.countedPracticeToday)
        ? parsed.countedPracticeToday.filter((x): x is string => typeof x === 'string')
        : [],
      countedKotobaToday: Array.isArray(parsed.countedKotobaToday)
        ? parsed.countedKotobaToday.filter((x): x is string => typeof x === 'string')
        : [],
    };
    return normalizeStudyGoals(merged);
  } catch {
    return createDefaultStudyGoals();
  }
}

export function saveStudyGoals(state: StudyGoalsState): void {
  try {
    localStorage.setItem(STORAGE_STUDY_GOALS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function withActiveToday(activeDays: string[], today: string): string[] {
  if (activeDays.includes(today)) return activeDays;
  return [...activeDays, today].slice(-90);
}

export function recordKotobaMastered(
  prev: StudyGoalsState,
  itemId: string
): StudyGoalsState {
  const base = normalizeStudyGoals(prev);
  if (base.countedKotobaToday.includes(itemId)) return base;
  return {
    ...base,
    dailyCounts: { ...base.dailyCounts, kotoba: base.dailyCounts.kotoba + 1 },
    weeklyCounts: { ...base.weeklyCounts, kotoba: base.weeklyCounts.kotoba + 1 },
    activeDays: withActiveToday(base.activeDays, base.dailyKey),
    countedKotobaToday: [...base.countedKotobaToday, itemId],
  };
}

export function recordQuizCompleted(prev: StudyGoalsState): StudyGoalsState {
  const base = normalizeStudyGoals(prev);
  return {
    ...base,
    dailyCounts: { ...base.dailyCounts, quiz: base.dailyCounts.quiz + 1 },
    weeklyCounts: { ...base.weeklyCounts, quiz: base.weeklyCounts.quiz + 1 },
    activeDays: withActiveToday(base.activeDays, base.dailyKey),
  };
}

export function recordPracticeAnswered(
  prev: StudyGoalsState,
  questionKey: string
): StudyGoalsState {
  const base = normalizeStudyGoals(prev);
  if (base.countedPracticeToday.includes(questionKey)) return base;
  return {
    ...base,
    dailyCounts: { ...base.dailyCounts, practice: base.dailyCounts.practice + 1 },
    weeklyCounts: {
      ...base.weeklyCounts,
      practice: base.weeklyCounts.practice + 1,
    },
    activeDays: withActiveToday(base.activeDays, base.dailyKey),
    countedPracticeToday: [...base.countedPracticeToday, questionKey],
  };
}

export function calculateStreak(
  activeDays: string[],
  now: Date = new Date()
): number {
  if (activeDays.length === 0) return 0;
  const set = new Set(activeDays);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!set.has(getLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(getLocalDateKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getGoalMotivationMessage(
  period: GoalPeriod,
  completedMetrics: number,
  totalMetrics: number,
  overallPct: number
): string {
  const periodLabel = period === 'daily' ? 'hari ini' : 'minggu ini';
  if (completedMetrics === totalMetrics) {
    return `Mantap! Semua target ${periodLabel} sudah tercapai. Pertahankan ritme belajarmu!`;
  }
  if (overallPct >= 65) {
    return `Hampir selesai! Sedikit lagi semua target ${periodLabel} tuntas.`;
  }
  if (overallPct >= 30) {
    return `Progres bagus ${periodLabel}! Lanjutkan satu latihan lagi untuk menjaga momentum.`;
  }
  if (overallPct > 0) {
    return `Langkah awal yang bagus! Teruskan latihan Minna no Nihongo dan kuis hari ini.`;
  }
  return `Mulai dari satu target kecil ${periodLabel}: hafal kotoba, jawab choukai/dokkai, atau selesaikan satu kuis.`;
}
