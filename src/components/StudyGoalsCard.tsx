import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Headphones,
  Layers,
  Minus,
  Plus,
  SlidersHorizontal,
  Target,
  Trophy,
} from 'lucide-react';
import {
  calculateStreak,
  getGoalMotivationMessage,
  type GoalPeriod,
  type GoalTargets,
  type StudyGoalsState,
} from '../utils/studyGoals';

interface StudyGoalsCardProps {
  goals: StudyGoalsState;
  onChangePeriod: (period: GoalPeriod) => void;
  onUpdateTargets: (period: GoalPeriod, targets: GoalTargets) => void;
}

const PRESETS: Record<GoalPeriod, { label: string; targets: GoalTargets }[]> = {
  daily: [
    { label: 'Santai', targets: { kotoba: 5, quiz: 1, practice: 2 } },
    { label: 'Standar', targets: { kotoba: 10, quiz: 2, practice: 4 } },
    { label: 'Intensif', targets: { kotoba: 20, quiz: 4, practice: 8 } },
  ],
  weekly: [
    { label: 'Santai', targets: { kotoba: 25, quiz: 5, practice: 10 } },
    { label: 'Standar', targets: { kotoba: 50, quiz: 10, practice: 20 } },
    { label: 'Intensif', targets: { kotoba: 100, quiz: 20, practice: 40 } },
  ],
};

const METRIC_META: {
  key: keyof GoalTargets;
  label: string;
  unit: string;
  stepDaily: number;
  stepWeekly: number;
  icon: typeof Layers;
}[] = [
  {
    key: 'kotoba',
    label: 'Kotoba Hafal',
    unit: 'kata',
    stepDaily: 1,
    stepWeekly: 5,
    icon: Layers,
  },
  {
    key: 'quiz',
    label: 'Kuis Selesai',
    unit: 'kuis',
    stepDaily: 1,
    stepWeekly: 1,
    icon: ClipboardCheck,
  },
  {
    key: 'practice',
    label: 'Choukai & Dokkai',
    unit: 'soal',
    stepDaily: 1,
    stepWeekly: 2,
    icon: Headphones,
  },
];

export function StudyGoalsCard({
  goals,
  onChangePeriod,
  onUpdateTargets,
}: StudyGoalsCardProps) {
  const [editing, setEditing] = useState(false);

  const period = goals.activePeriod;
  const targets = period === 'daily' ? goals.dailyTargets : goals.weeklyTargets;
  const counts = period === 'daily' ? goals.dailyCounts : goals.weeklyCounts;

  const streak = useMemo(
    () => calculateStreak(goals.activeDays),
    [goals.activeDays]
  );

  const completedMetrics = METRIC_META.filter(
    (m) => counts[m.key] >= targets[m.key]
  ).length;

  const overallPct = useMemo(() => {
    const sum = METRIC_META.reduce((acc, m) => {
      const ratio = targets[m.key] > 0 ? Math.min(1, counts[m.key] / targets[m.key]) : 1;
      return acc + ratio;
    }, 0);
    return Math.round((sum / METRIC_META.length) * 100);
  }, [counts, targets]);

  const allCompleted = completedMetrics === METRIC_META.length;
  const motivation = getGoalMotivationMessage(
    period,
    completedMetrics,
    METRIC_META.length,
    overallPct
  );

  const adjustTarget = (key: keyof GoalTargets, delta: number) => {
    const min = 1;
    const max = period === 'daily' ? (key === 'kotoba' ? 100 : 30) : key === 'kotoba' ? 500 : 150;
    const nextVal = Math.max(min, Math.min(max, targets[key] + delta));
    onUpdateTargets(period, { ...targets, [key]: nextVal });
  };

  return (
    <section
      aria-label="Target belajar harian dan mingguan"
      className={`rounded-3xl border p-4 shadow-sm transition-colors sm:p-5 dark:shadow-none ${
        allCompleted
          ? 'border-[#A7F3D0] bg-[#ECFDF5]/60 shadow-[#059669]/5 dark:border-emerald-500/40 dark:bg-emerald-950/25'
          : 'border-[#CFE5F7] bg-white shadow-[#0284C7]/5 dark:border-slate-700/70 dark:bg-slate-900/80'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
              allCompleted
                ? 'bg-[#D1FAE5] text-[#047857] dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-[#EAF4FC] text-[#0284C7] dark:bg-sky-500/20 dark:text-sky-300'
            }`}
          >
            {allCompleted ? (
              <Trophy className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Target className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="text-sm font-bold text-[#0F2942] dark:text-slate-100">
                Target {period === 'daily' ? 'Harian' : 'Mingguan'}
              </h2>
              <span
                className={`text-xs font-bold tabular-nums ${
                  allCompleted
                    ? 'text-[#047857] dark:text-emerald-300'
                    : 'text-[#0284C7] dark:text-sky-300'
                }`}
              >
                {overallPct}%
              </span>
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] tabular-nums dark:text-orange-300">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {streak} hari beruntun
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4F6E8C] dark:text-slate-400">
              {motivation}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl bg-[#E5F1FA] p-1 dark:bg-slate-800"
            role="tablist"
            aria-label="Periode target belajar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={period === 'daily'}
              onClick={() => onChangePeriod('daily')}
              className={`min-h-[34px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                period === 'daily'
                  ? 'bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                  : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Harian
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'weekly'}
              onClick={() => onChangePeriod('weekly')}
              className={`min-h-[34px] whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                period === 'weekly'
                  ? 'bg-white text-[#0369A1] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                  : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Mingguan
            </button>
          </div>

          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            aria-expanded={editing}
            className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors ${
              editing
                ? 'border-[#0284C7] bg-[#EAF4FC] text-[#0369A1] dark:border-sky-500/60 dark:bg-sky-950/40 dark:text-sky-300'
                : 'border-[#CFE5F7] bg-[#F8FBFE] text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{editing ? 'Selesai' : 'Atur Target'}</span>
          </button>
        </div>
      </div>

      {/* Progress Metrics */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {METRIC_META.map((metric) => {
          const Icon = metric.icon;
          const current = counts[metric.key];
          const target = targets[metric.key];
          const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100;
          const done = current >= target;

          return (
            <div
              key={metric.key}
              className={`rounded-2xl border px-3.5 py-3 ${
                done
                  ? 'border-[#A7F3D0] bg-white dark:border-emerald-500/40 dark:bg-emerald-950/20'
                  : 'border-[#E5F1FA] bg-[#F8FBFE] dark:border-slate-800 dark:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] dark:text-slate-100">
                  {done ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Icon
                      className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-sky-400"
                      aria-hidden="true"
                    />
                  )}
                  {metric.label}
                </span>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    done
                      ? 'text-[#047857] dark:text-emerald-300'
                      : 'text-[#0369A1] dark:text-sky-300'
                  }`}
                >
                  {Math.min(current, target)}/{target}
                  {current > target ? ` (+${current - target})` : ''}
                </span>
              </div>

              <div
                className={`mt-2 h-2 w-full overflow-hidden rounded-full ${
                  done
                    ? 'bg-[#D1FAE5] dark:bg-emerald-950/60'
                    : 'bg-[#DCECF8] dark:bg-slate-700'
                }`}
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    done ? 'bg-[#059669] dark:bg-emerald-400' : 'bg-[#0284C7] dark:bg-sky-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="mt-1.5 text-[11px] text-[#4F6E8C] tabular-nums dark:text-slate-400">
                {done
                  ? `Target ${metric.unit} tercapai`
                  : `Sisa ${target - current} ${metric.unit} lagi`}
              </p>
            </div>
          );
        })}
      </div>

      {/* Inline Target Editor */}
      {editing && (
        <div className="mt-4 space-y-3 border-t border-[#E5F1FA] pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F2942] dark:text-slate-100">
              Sesuaikan Target {period === 'daily' ? 'Harian' : 'Mingguan'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS[period].map((preset) => {
                const isActive =
                  preset.targets.kotoba === targets.kotoba &&
                  preset.targets.quiz === targets.quiz &&
                  preset.targets.practice === targets.practice;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onUpdateTargets(period, preset.targets)}
                    className={`min-h-[32px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#0284C7] text-white dark:bg-sky-600'
                        : 'border border-[#CFE5F7] bg-white text-[#294B6A] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {METRIC_META.map((metric) => {
              const step = period === 'daily' ? metric.stepDaily : metric.stepWeekly;
              return (
                <div
                  key={metric.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#CFE5F7] bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F2942] dark:text-slate-100">
                      {metric.label}
                    </p>
                    <p className="text-[11px] text-[#4F6E8C] tabular-nums dark:text-slate-400">
                      {targets[metric.key]} {metric.unit}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustTarget(metric.key, -step)}
                      disabled={targets[metric.key] <= 1}
                      aria-label={`Kurangi target ${metric.label}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFE5F7] bg-[#F4F9FD] text-[#0369A1] hover:bg-[#EAF4FC] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustTarget(metric.key, step)}
                      aria-label={`Tambah target ${metric.label}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFE5F7] bg-[#F4F9FD] text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
