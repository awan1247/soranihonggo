/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  BookOpenText,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Layers,
  MessageSquare,
  Moon,
  Search,
  Sun,
  VolumeX,
  X,
} from 'lucide-react';
import { AssistantView } from './components/AssistantView';
import { BunpouView } from './components/BunpouView';
import { ChoukaiView } from './components/ChoukaiView';
import { DokkaiView } from './components/DokkaiView';
import { HomeView } from './components/HomeView';
import { KaiwaView } from './components/KaiwaView';
import { KamusView } from './components/KamusView';
import { KanaView } from './components/KanaView';
import { KanjiView } from './components/KanjiView';
import { KotobaView } from './components/KotobaView';
import { MinnaHubView } from './components/MinnaHubView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PartikelView } from './components/PartikelView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReminderModal } from './components/ReminderModal';
import { SakubunView } from './components/SakubunView';
import { SkyAtmosphere } from './components/SkyAtmosphere';
import { MINNA_CHAPTER_LIST } from './data/minna';
import type { AssistantPersona, KanjiVolume, TabId } from './types';
import { useJapaneseSpeech } from './utils/speech';
import { AuthProfileButton, type SyncStatus } from './components/AuthProfileButton';
import { auth, googleProvider, testConnection } from './firebase';
import {
  fetchCloudProgress,
  getFriendlyFirebaseError,
  loadCompletedChapters,
  loadLastUpdatedMs,
  loadQuizScores,
  mergeLocalAndCloud,
  saveCloudProgress,
  saveCompletedChapters,
  saveLastUpdatedMs,
  saveQuizScores,
  type LocalProgressSnapshot,
  type QuizScoreRecord,
} from './utils/cloudSync';
import {
  checkAndTriggerDueReminders,
  loadReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from './utils/reminders';
import {
  loadStudyGoals,
  recordKotobaMastered,
  recordPracticeAnswered,
  recordQuizCompleted,
  saveStudyGoals,
  type GoalPeriod,
  type GoalTargets,
  type StudyGoalsState,
} from './utils/studyGoals';
import {
  loadMemoryStatusMap,
  saveMemoryStatusMap,
  type MemoryStatus,
  type MemoryStatusMap,
} from './utils/memoryStatus';

const STORAGE_MASTERED_KEY = 'soranihongo_mastered_v3';
const STORAGE_FURIGANA_KEY = 'soranihongo_show_furigana_v3';
const STORAGE_THEME_KEY = 'soranihongo_theme_v1';

const MINNA_TABS = new Set<TabId>([
  'minna',
  'kotoba',
  'bunpou',
  'kaiwa',
  'choukai',
  'dokkai',
]);

const MINNA_STUDY_TABS = new Set<TabId>([
  'kotoba',
  'bunpou',
  'kaiwa',
  'choukai',
  'dokkai',
]);

const MINNA_BOTTOM_NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: typeof Layers;
}[] = [
  { id: 'kotoba', label: 'Kotoba', icon: Layers },
  { id: 'bunpou', label: 'Bunpou', icon: BookOpenText },
  { id: 'kaiwa', label: 'Kaiwa', icon: MessageSquare },
  { id: 'choukai', label: 'Choukai', icon: Headphones },
  { id: 'dokkai', label: 'Dokkai', icon: FileText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedMinnaChapter, setSelectedMinnaChapter] = useState<number>(1);
  const [selectedMinnaChapters, setSelectedMinnaChapters] = useState<number[]>([1]);
  const [minnaShuffleEnabled, setMinnaShuffleEnabled] = useState(false);
  const [minnaShuffleSeed, setMinnaShuffleSeed] = useState(1);
  const [pendingKotobaQuiz, setPendingKotobaQuiz] = useState(false);
  const [kanjiVolume, setKanjiVolume] = useState<KanjiVolume>('merah');
  const [assistantPersona, setAssistantPersona] =
    useState<AssistantPersona>('sora');

  const [showFurigana, setShowFurigana] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_FURIGANA_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [masteredIds, setMasteredIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MASTERED_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [memoryStatusMap, setMemoryStatusMap] = useState<MemoryStatusMap>(() =>
    loadMemoryStatusMap()
  );
  const [hideVoiceNotice, setHideVoiceNotice] = useState(false);
  const [studyGoals, setStudyGoals] = useState<StudyGoalsState>(() =>
    loadStudyGoals()
  );
  const [completedChapters, setCompletedChapters] = useState<number[]>(() =>
    loadCompletedChapters()
  );
  const [quizScores, setQuizScores] = useState<QuizScoreRecord[]>(() =>
    loadQuizScores()
  );
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number>(() =>
    loadLastUpdatedMs()
  );
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(() =>
    loadReminderSettings()
  );
  const [reminderModalOpen, setReminderModalOpen] = useState(false);

  // Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('guest');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const cloudHydratedUidRef = useRef<string | null>(null);
  const isHydratingRef = useRef(false);
  const lastPushedSignatureRef = useRef<string>('');
  const localSnapshotRef = useRef<LocalProgressSnapshot>({
    masteredIds: [],
    memoryStatusMap: {},
    completedChapters: [],
    quizScores: [],
    studyGoals,
    reminderSettings,
    selectedMinnaChapter: 1,
    showFurigana: true,
    updatedAtMs: 0,
  });

  const speech = useJapaneseSpeech();

  const availableMinnaNums = useMemo(
    () => MINNA_CHAPTER_LIST.filter((c) => c.available).map((c) => c.chapter),
    []
  );

  const formatSyncTime = () =>
    new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

  const buildSnapshotSignature = (snap: LocalProgressSnapshot) =>
    JSON.stringify({
      m: snap.masteredIds,
      ms: snap.memoryStatusMap,
      c: snap.completedChapters,
      q: snap.quizScores.map((s) => s.id),
      g: snap.studyGoals,
      r: snap.reminderSettings,
      ch: snap.selectedMinnaChapter,
      f: snap.showFurigana,
    });

  const applySnapshot = useCallback((snap: LocalProgressSnapshot) => {
    setMasteredIds(snap.masteredIds);
    setMemoryStatusMap(snap.memoryStatusMap);
    setCompletedChapters(snap.completedChapters);
    setQuizScores(snap.quizScores);
    setStudyGoals(snap.studyGoals);
    if (snap.reminderSettings) {
      setReminderSettings(snap.reminderSettings);
    }
    setSelectedMinnaChapter(snap.selectedMinnaChapter);
    setShowFurigana(snap.showFurigana);
    setLastUpdatedMs(snap.updatedAtMs);
  }, []);

  const syncWithCloud = useCallback(
    async (firebaseUser: User) => {
      setSyncStatus('syncing');
      setSyncError(null);
      isHydratingRef.current = true;
      try {
        const local = localSnapshotRef.current;
        const cloud = await fetchCloudProgress(firebaseUser.uid);

        if (!cloud) {
          const seeded: LocalProgressSnapshot = {
            ...local,
            updatedAtMs: local.updatedAtMs || Date.now(),
          };
          await saveCloudProgress(firebaseUser, seeded);
          lastPushedSignatureRef.current = buildSnapshotSignature(seeded);
          setLastSyncedAt(formatSyncTime());
          setSyncStatus('synced');
          cloudHydratedUidRef.current = firebaseUser.uid;
          return;
        }

        const { merged, shouldPushToCloud } = mergeLocalAndCloud(local, cloud);
        applySnapshot(merged);
        lastPushedSignatureRef.current = buildSnapshotSignature(merged);

        if (shouldPushToCloud) {
          await saveCloudProgress(firebaseUser, merged);
        }

        setLastSyncedAt(formatSyncTime());
        setSyncStatus('synced');
        cloudHydratedUidRef.current = firebaseUser.uid;
      } catch (err) {
        setSyncStatus('error');
        setSyncError(getFriendlyFirebaseError(err));
        cloudHydratedUidRef.current = firebaseUser.uid;
      } finally {
        isHydratingRef.current = false;
      }
    },
    [applySnapshot]
  );

  // Keep latest snapshot ref always current for login/manual sync
  useEffect(() => {
    localSnapshotRef.current = {
      masteredIds,
      memoryStatusMap,
      completedChapters,
      quizScores,
      studyGoals,
      reminderSettings,
      selectedMinnaChapter,
      showFurigana,
      updatedAtMs: lastUpdatedMs,
    };
  }, [
    masteredIds,
    memoryStatusMap,
    completedChapters,
    quizScores,
    studyGoals,
    reminderSettings,
    selectedMinnaChapter,
    showFurigana,
    lastUpdatedMs,
  ]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MASTERED_KEY, JSON.stringify(masteredIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [masteredIds]);

  useEffect(() => {
    saveMemoryStatusMap(memoryStatusMap);
  }, [memoryStatusMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FURIGANA_KEY, String(showFurigana));
    } catch {
      // Ignore storage quota errors
    }
  }, [showFurigana]);

  useEffect(() => {
    saveStudyGoals(studyGoals);
  }, [studyGoals]);

  useEffect(() => {
    saveCompletedChapters(completedChapters);
  }, [completedChapters]);

  useEffect(() => {
    saveQuizScores(quizScores);
  }, [quizScores]);

  useEffect(() => {
    if (lastUpdatedMs > 0) {
      saveLastUpdatedMs(lastUpdatedMs);
    }
  }, [lastUpdatedMs]);

  useEffect(() => {
    saveReminderSettings(reminderSettings);
  }, [reminderSettings]);

  // Background check for daily Pagi / Siang / Malam reminders (1x per slot per day)
  useEffect(() => {
    if (!reminderSettings.enabled) return;

    const runCheck = () => {
      void checkAndTriggerDueReminders(reminderSettings);
    };

    runCheck();
    const intervalId = window.setInterval(runCheck, 20_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reminderSettings]);

  // Boot Firestore connectivity check + Auth state listener
  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        if (cloudHydratedUidRef.current !== firebaseUser.uid) {
          void syncWithCloud(firebaseUser);
        }
      } else {
        cloudHydratedUidRef.current = null;
        lastPushedSignatureRef.current = '';
        setSyncStatus('guest');
        setSyncError(null);
        setLastSyncedAt(null);
      }
    });
    return () => unsubscribe();
  }, [syncWithCloud]);

  // Debounced automatic Cloud Firestore sync for signed-in users
  useEffect(() => {
    if (!authReady || !user) return;
    if (cloudHydratedUidRef.current !== user.uid || isHydratingRef.current) return;

    const currentSnap: LocalProgressSnapshot = {
      masteredIds,
      memoryStatusMap,
      completedChapters,
      quizScores,
      studyGoals,
      reminderSettings,
      selectedMinnaChapter,
      showFurigana,
      updatedAtMs: lastUpdatedMs || Date.now(),
    };
    const sig = buildSnapshotSignature(currentSnap);
    if (sig === lastPushedSignatureRef.current) return;

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        await saveCloudProgress(user, currentSnap);
        lastPushedSignatureRef.current = sig;
        setLastSyncedAt(formatSyncTime());
        setSyncStatus('synced');
        setSyncError(null);
      } catch (err) {
        setSyncStatus('error');
        setSyncError(getFriendlyFirebaseError(err));
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    authReady,
    user,
    masteredIds,
    memoryStatusMap,
    completedChapters,
    quizScores,
    studyGoals,
    reminderSettings,
    selectedMinnaChapter,
    showFurigana,
    lastUpdatedMs,
  ]);

  const markLocalChanged = () => {
    setLastUpdatedMs(Date.now());
  };

  const handleToggleMastered = (id: string) => {
    const alreadyMastered =
      memoryStatusMap[id] === 'mastered' || masteredIds.includes(id);
    if (alreadyMastered) {
      setMasteredIds((prev) => prev.filter((item) => item !== id));
      setMemoryStatusMap((prev) => ({ ...prev, [id]: 'unmemorized' }));
    } else {
      setMasteredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setMemoryStatusMap((prev) => ({ ...prev, [id]: 'mastered' }));
      setStudyGoals((prev) => recordKotobaMastered(prev, id));
    }
    markLocalChanged();
  };

  const handleSetMemoryStatus = (id: string, status: MemoryStatus) => {
    const wasMastered =
      memoryStatusMap[id] === 'mastered' || masteredIds.includes(id);
    setMemoryStatusMap((prev) => ({ ...prev, [id]: status }));
    if (status === 'mastered') {
      setMasteredIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      if (!wasMastered) {
        setStudyGoals((prev) => recordKotobaMastered(prev, id));
      }
    } else {
      setMasteredIds((prev) => prev.filter((item) => item !== id));
    }
    markLocalChanged();
  };

  const handleChangeGoalPeriod = (period: GoalPeriod) => {
    setStudyGoals((prev) => ({ ...prev, activePeriod: period }));
    markLocalChanged();
  };

  const handleUpdateGoalTargets = (period: GoalPeriod, targets: GoalTargets) => {
    setStudyGoals((prev) =>
      period === 'daily'
        ? { ...prev, dailyTargets: targets }
        : { ...prev, weeklyTargets: targets }
    );
    markLocalChanged();
  };

  const handleQuizComplete = (result: {
    module: 'kotoba' | 'bunpou' | 'kanji';
    label: string;
    score: number;
    correctCount: number;
    total: number;
    chapter?: number;
  }) => {
    setStudyGoals((prev) => recordQuizCompleted(prev));
    const entry: QuizScoreRecord = {
      id: `${result.module}-${Date.now()}`,
      module: result.module,
      label: result.label,
      score: result.score,
      correctCount: result.correctCount,
      total: result.total,
      ...(result.chapter !== undefined ? { chapter: result.chapter } : {}),
      completedAt: new Date().toISOString(),
    };
    setQuizScores((prev) => [entry, ...prev].slice(0, 50));
    if (
      result.chapter !== undefined &&
      result.module !== 'kanji' &&
      result.chapter >= 1 &&
      result.chapter <= 50
    ) {
      setCompletedChapters((prev) =>
        prev.includes(result.chapter!)
          ? prev
          : [...prev, result.chapter!].sort((a, b) => a - b)
      );
    }
    markLocalChanged();
  };

  const handlePracticeAnswered = (questionKey: string) => {
    setStudyGoals((prev) => recordPracticeAnswered(prev, questionKey));
    const dokkaiMatch = /^dokkai-(\d+)-/.exec(questionKey);
    const chNum = dokkaiMatch ? Number(dokkaiMatch[1]) : selectedMinnaChapter;
    if (Number.isInteger(chNum) && chNum >= 1 && chNum <= 50) {
      setCompletedChapters((prev) =>
        prev.includes(chNum) ? prev : [...prev, chNum].sort((a, b) => a - b)
      );
    }
    markLocalChanged();
  };

  const handleSignIn = async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setSyncError(getFriendlyFirebaseError(err));
    }
  };

  const handleSignOut = async () => {
    setSyncError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setSyncError(getFriendlyFirebaseError(err));
    }
  };

  const handleManualSync = async () => {
    if (!user) return;
    await syncWithCloud(user);
  };

  const handleToggleFurigana = () => {
    setShowFurigana((prev) => !prev);
    markLocalChanged();
  };

  const handleTabChange = (tab: TabId) => {
    speech.stop();
    setPendingKotobaQuiz(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenKanjiVolume = (volume: KanjiVolume) => {
    speech.stop();
    setKanjiVolume(volume);
    setActiveTab('kanji');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMinnaChapter = (chapter: number, tab: TabId = 'kotoba') => {
    speech.stop();
    setSelectedMinnaChapter(chapter);
    setSelectedMinnaChapters([chapter]);
    setPendingKotobaQuiz(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMultiChapter = (chapter: number) => {
    setSelectedMinnaChapters((prev) => {
      const next = prev.includes(chapter)
        ? prev.filter((item) => item !== chapter)
        : [...prev, chapter].sort((a, b) => a - b);
      if (next.length > 0) {
        setSelectedMinnaChapter(next[0]);
      }
      return next;
    });
  };

  const handleSelectAllMinnaChapters = () => {
    setSelectedMinnaChapters(availableMinnaNums);
    if (availableMinnaNums.length > 0) {
      setSelectedMinnaChapter(availableMinnaNums[0]);
    }
  };

  const handleResetMinnaChapters = () => {
    setSelectedMinnaChapters([]);
  };

  const handleToggleMinnaShuffle = () => {
    setMinnaShuffleEnabled((prev) => {
      const next = !prev;
      if (next) setMinnaShuffleSeed((s) => s + 1);
      return next;
    });
  };

  const handleReshuffleMinna = () => {
    setMinnaShuffleSeed((s) => s + 1);
  };

  const handleLaunchMultiKotoba = (mode: 'flashcard' | 'quiz') => {
    if (selectedMinnaChapters.length === 0) return;
    speech.stop();
    setPendingKotobaQuiz(mode === 'quiz');
    setActiveTab('kotoba');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSpeak = (
    text: string,
    id: string,
    rate?: number,
    pitch?: number
  ) => {
    speech.speak(text, { id, rate, pitch });
  };

  const isHome = activeTab === 'home';
  const isMinnaSection = MINNA_TABS.has(activeTab);
  const isMinnaStudyView = MINNA_STUDY_TABS.has(activeTab);

  return (
    <div
      className={`relative min-h-screen overflow-x-clip text-sky-950 transition-colors duration-300 dark:text-slate-100 ${
        isHome ? 'sky-home-bg' : 'sora-liquid-bg'
      }`}
    >
      {/* Animated clouds, wind streaks & sakura/leaves ONLY on Beranda */}
      {isHome && <SkyAtmosphere />}

      {/* Compact single-row Top Header */}
      <header
        className={`relative z-20 border-b transition-colors duration-300 ${
          isHome
            ? 'border-white/80 bg-white/60 shadow-lg shadow-sky-900/5 backdrop-blur-xl dark:border-slate-700/50 dark:bg-[#0F172A]/60 dark:shadow-none'
            : 'border-white/80 bg-white/65 shadow-lg shadow-sky-900/5 backdrop-blur-xl dark:border-slate-800 dark:bg-[#0F172A]/90 dark:shadow-none'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2.5 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {isHome ? (
              <button
                type="button"
                onClick={() => handleTabChange('home')}
                className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#0F2942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:text-white"
              >
                Sora<span className="text-[#0284C7] dark:text-sky-400">Nihongo</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleTabChange('home')}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-[#F4F9FD] px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/80 dark:text-sky-300 dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Kembali ke Beranda</span>
                  <span className="sm:hidden">Beranda</span>
                </button>

                {isMinnaStudyView && (
                  <button
                    type="button"
                    onClick={() => handleTabChange('minna')}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CFE5F7] bg-white px-2.5 text-xs font-semibold text-[#294B6A] transition-colors hover:bg-[#EAF4FC] hover:text-[#0369A1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Daftar Bab</span>
                    <span className="sm:hidden">Bab</span>
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isHome && (
              <span className="mr-2 hidden whitespace-nowrap text-sm font-bold tracking-tight text-[#0F2942] dark:text-white md:inline">
                Sora<span className="text-[#0284C7] dark:text-sky-400">Nihongo</span>
              </span>
            )}

            {!isHome && <PWAInstallButton />}

            <button
              type="button"
              onClick={() => setReminderModalOpen(true)}
              aria-label="Atur Pengingat Belajar Harian"
              title="Pengingat Belajar Harian"
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#CFE5F7] bg-white/80 text-[#0369A1] transition-colors hover:bg-[#EAF4FC] focus-visible:outline-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/85 dark:text-sky-300 dark:hover:bg-slate-700"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {reminderSettings.enabled && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Aktifkan Mode Siang' : 'Aktifkan Mode Malam'}
              title={isDark ? 'Beralih ke Mode Siang' : 'Beralih ke Mode Malam'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#CFE5F7] bg-white/80 text-[#0369A1] transition-colors hover:bg-[#EAF4FC] focus-visible:outline-2 focus-visible:outline-[#0284C7] dark:border-slate-700 dark:bg-slate-800/85 dark:text-amber-300 dark:hover:bg-slate-700"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('kamus')}
              aria-label="Buka Kamus Offline"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#0284C7] ${
                activeTab === 'kamus'
                  ? 'bg-[#0284C7] text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'border border-[#CFE5F7] bg-white/80 text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-800/85 dark:text-sky-300 dark:hover:bg-slate-700'
              }`}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleToggleFurigana}
              aria-label={
                showFurigana ? 'Sembunyikan Hiragana' : 'Tampilkan Hiragana'
              }
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#0284C7] sm:px-3 ${
                showFurigana
                  ? 'bg-[#E5F1FA] text-[#0369A1] hover:bg-[#D2E8F8] dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
                  : 'border border-[#CFE5F7] bg-white text-[#4F6E8C] hover:bg-[#F4F9FD] dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {showFurigana ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {showFurigana ? 'Hiragana: Tampil' : 'Hiragana: Sembunyi'}
              </span>
              <span className="sm:hidden">Kana</span>
            </button>

            <AuthProfileButton
              user={user}
              authReady={authReady}
              syncStatus={syncStatus}
              syncError={syncError}
              lastSyncedAt={lastSyncedAt}
              masteredCount={masteredIds.length}
              completedChaptersCount={completedChapters.length}
              quizScores={quizScores}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onManualSync={handleManualSync}
              onDismissError={() => setSyncError(null)}
              compactOnNonHome={!isHome}
            />
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`relative z-10 mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8 ${
          isMinnaSection ? 'pb-28' : 'pb-12'
        }`}
      >
        {speech.errorMsg && !hideVoiceNotice && (
          <div
            role="status"
            className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-[#CFE5F7] bg-[#EAF4FC] px-4 py-3 text-xs text-[#0F2942] dark:border-sky-500/30 dark:bg-sky-950/40 dark:text-slate-200"
          >
            <div className="flex items-start gap-2.5">
              <VolumeX
                className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7] dark:text-sky-400"
                aria-hidden="true"
              />
              <p className="leading-relaxed">{speech.errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                speech.clearError();
                setHideVoiceNotice(true);
              }}
              aria-label="Tutup pemberitahuan"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#4F6E8C] hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            onSelectMenu={handleTabChange}
            onOpenKanjiVolume={handleOpenKanjiVolume}
            onOpenAssistant={(p) => {
              setAssistantPersona(p);
              handleTabChange('assistant');
            }}
            masteredIds={masteredIds}
            memoryStatusMap={memoryStatusMap}
            completedChapters={completedChapters}
            selectedChapter={selectedMinnaChapter}
            studyGoals={studyGoals}
            user={user}
            isDark={isDark}
          />
        )}

        {activeTab === 'assistant' && (
          <AssistantView
            persona={assistantPersona}
            onSelectPersona={setAssistantPersona}
            activeAudioId={speech.activeId}
            onSpeakFallback={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopFallbackAudio={speech.stop}
          />
        )}

        {activeTab === 'minna' && (
          <MinnaHubView
            selectedChapter={selectedMinnaChapter}
            selectedChapters={selectedMinnaChapters}
            onToggleMultiChapter={handleToggleMultiChapter}
            onSelectAllChapters={handleSelectAllMinnaChapters}
            onResetChapters={handleResetMinnaChapters}
            shuffleEnabled={minnaShuffleEnabled}
            onToggleShuffle={handleToggleMinnaShuffle}
            onReshuffle={handleReshuffleMinna}
            onOpenChapter={handleOpenMinnaChapter}
            onLaunchMultiKotoba={handleLaunchMultiKotoba}
            masteredIds={masteredIds}
            studyGoals={studyGoals}
            onChangeGoalPeriod={handleChangeGoalPeriod}
            onUpdateGoalTargets={handleUpdateGoalTargets}
          />
        )}

        {activeTab === 'kana' && (
          <KanaView
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
          />
        )}

        {activeTab === 'kotoba' && (
          <KotobaView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            selectedChapters={selectedMinnaChapters}
            onToggleMultiChapter={handleToggleMultiChapter}
            onSelectAllChapters={handleSelectAllMinnaChapters}
            onResetChapters={handleResetMinnaChapters}
            shuffleEnabled={minnaShuffleEnabled}
            shuffleSeed={minnaShuffleSeed}
            onToggleShuffle={handleToggleMinnaShuffle}
            onReshuffle={handleReshuffleMinna}
            initialQuizMode={pendingKotobaQuiz}
            onConsumeInitialQuizMode={() => setPendingKotobaQuiz(false)}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
            masteredIds={masteredIds}
            memoryStatusMap={memoryStatusMap}
            onSetMemoryStatus={handleSetMemoryStatus}
            onToggleMastered={handleToggleMastered}
            onQuizComplete={handleQuizComplete}
          />
        )}

        {activeTab === 'bunpou' && (
          <BunpouView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
            onQuizComplete={handleQuizComplete}
          />
        )}

        {activeTab === 'kanji' && (
          <KanjiView
            volume={kanjiVolume}
            onVolumeChange={setKanjiVolume}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
            masteredIds={masteredIds}
            memoryStatusMap={memoryStatusMap}
            onSetMemoryStatus={handleSetMemoryStatus}
            onQuizComplete={handleQuizComplete}
          />
        )}

        {activeTab === 'partikel' && (
          <PartikelView
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
          />
        )}

        {activeTab === 'kamus' && (
          <KamusView
            showFurigana={showFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
          />
        )}

        {activeTab === 'kaiwa' && (
          <KaiwaView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={handleSpeak}
            onSpeakSequence={speech.speakSequence}
            onStopAudio={speech.stop}
          />
        )}

        {activeTab === 'choukai' && (
          <ChoukaiView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
            onAnswerQuestion={handlePracticeAnswered}
          />
        )}

        {activeTab === 'dokkai' && (
          <DokkaiView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            showFurigana={showFurigana}
            onToggleFurigana={handleToggleFurigana}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
            onAnswerQuestion={handlePracticeAnswered}
          />
        )}

        {activeTab === 'sakubun' && (
          <SakubunView
            selectedChapter={selectedMinnaChapter}
            onSelectChapter={setSelectedMinnaChapter}
            activeAudioId={speech.activeId}
            onSpeak={(text, id, rate) => handleSpeak(text, id, rate)}
            onStopAudio={speech.stop}
          />
        )}
      </main>

      {/* Dedicated Bottom Navigation Bar ONLY inside Minna no Nihongo */}
      {isMinnaSection && (
        <nav
          aria-label="Navigasi materi Minna no Nihongo"
          className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-white/80 bg-white/65 shadow-[0_-8px_24px_-6px_rgba(12,74,110,0.08)] backdrop-blur-xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#0F172A]/95 dark:shadow-none"
        >
          <div className="mx-auto grid h-16 max-w-6xl grid-cols-5 items-center px-1 sm:px-4">
            {MINNA_BOTTOM_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0284C7] ${
                    active
                      ? 'text-[#0284C7] dark:text-sky-400'
                      : 'text-[#4F6E8C] hover:text-[#0F2942] dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-xl transition-colors ${
                      active ? 'bg-[#E5F1FA] dark:bg-sky-500/20' : ''
                    }`}
                  >
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={active ? 2.4 : 1.9}
                      aria-hidden="true"
                    />
                  </span>
                  <span
                    className={`whitespace-nowrap text-[11px] leading-none tracking-tight ${
                      active ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <OfflineIndicator aboveBottomNav={isMinnaSection} />

      <ReminderModal
        open={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        settings={reminderSettings}
        onChange={(next) => {
          setReminderSettings(next);
          markLocalChanged();
        }}
        isSyncedToCloud={Boolean(user)}
      />
    </div>
  );
}
