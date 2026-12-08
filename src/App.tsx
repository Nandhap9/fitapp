import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BarChart3,
  Bot,
  CalendarDays,
  CalendarRange,
  Droplets,
  Dumbbell,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  PlayCircle,
  Scale,
  Settings,
  Sun,
  User as UserIcon,
  Utensils,
  X,
} from 'lucide-react';
import { createDemoSeed, DEMO_AVATAR_URL, getTodayStr } from './data/demoSeed';
import { EXERCISES } from './data/exercises';
import { calculateNutritionTargets } from './lib/fitnessMath';
import {
  auth,
  fetchUserDataBundle,
  removeFavoriteMeal,
  removeFoodEntry,
  removeWaterEntry,
  saveDailyMetrics,
  saveFavoriteMeal,
  saveFoodEntry,
  saveRoutineSchedule,
  saveUserProfile,
  saveWaterEntry,
  saveWeightEntry,
  saveWorkoutLog,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import type {
  AppSection,
  DailyMetrics,
  Exercise,
  FavoriteMeal,
  FoodEntry,
  ProgressPhoto,
  RoutineSchedule,
  UserProfile,
  WaterEntry,
  WeightEntry,
  WorkoutLog,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DashboardView } from './components/DashboardView';
import { ProfileOnboardingView } from './components/ProfileOnboardingView';
import { WorkoutPlansView } from './components/WorkoutPlansView';
import { VirtualWorkoutView } from './components/VirtualWorkoutView';
import { FoodTrackerView } from './components/FoodTrackerView';
import { MonthlyMealPlannerView } from './components/MonthlyMealPlannerView';
import { WaterTrackerView } from './components/WaterTrackerView';
import { WeightManagementView } from './components/WeightManagementView';
import { AICoachView } from './components/AICoachView';
import { CalendarScheduleView } from './components/CalendarScheduleView';
import { ReportsAnalyticsView } from './components/ReportsAnalyticsView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: UserIcon },
  { id: 'workout_plans', label: 'Workout Plans', icon: Dumbbell },
  { id: 'virtual_workout', label: 'Virtual Workout', icon: PlayCircle },
  { id: 'food_tracker', label: 'Food Tracker', icon: Utensils },
  { id: 'meal_planner', label: 'Monthly Meal Planner', icon: CalendarRange },
  { id: 'water_tracker', label: 'Water Tracker', icon: Droplets },
  { id: 'weight_management', label: 'Weight Management', icon: Scale },
  { id: 'ai_coach', label: 'AI Fitness Coach', icon: Bot },
  { id: 'calendar', label: 'Calendar & Schedule', icon: CalendarDays },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function createBlankProfile(user: User): UserProfile {
  return {
    uid: user.uid,
    fullName: user.displayName || 'FitLife Member',
    email: user.email || '',
    photoUrl: user.photoURL || DEMO_AVATAR_URL,
    age: 28,
    gender: 'prefer-not-to-say',
    heightCm: 170,
    currentWeightKg: 70,
    startingWeightKg: 70,
    targetWeightKg: 66,
    fitnessGoal: 'maintain',
    activityLevel: 'moderately_active',
    experienceLevel: 'beginner',
    foodPreference: 'vegetarian',
    allergies: '',
    workoutLocation: 'home',
    workoutDurationMin: 40,
    workoutDaysPerWeek: 4,
    waterGoalMl: 2800,
    onboardingCompleted: false,
  };
}

export default function App() {
  const initialSeed = useMemo(() => createDemoSeed('demo-user'), []);
  const todayStr = useMemo(() => getTodayStr(), []);

  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(initialSeed.profile);
  const [foodLogs, setFoodLogs] = useState<FoodEntry[]>(initialSeed.foodLogs);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>(initialSeed.workoutLogs);
  const [waterLogs, setWaterLogs] = useState<WaterEntry[]>(initialSeed.waterLogs);
  const [weightLogs, setWeightLogs] = useState<WeightEntry[]>(initialSeed.weightLogs);
  const [dailyMetricsMap, setDailyMetricsMap] = useState<Record<string, DailyMetrics>>(
    initialSeed.dailyMetrics
  );
  const [routineSchedule, setRoutineSchedule] = useState<RoutineSchedule>(initialSeed.routineSchedule);
  const [favorites, setFavorites] = useState<FavoriteMeal[]>(initialSeed.favorites);
  const [progressPhotos, setProgressPhotos] = useState<ProgressPhoto[]>([]);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [playerQueue, setPlayerQueue] = useState<Exercise[]>(() =>
    EXERCISES.filter((e) => e.category === 'Full Body').slice(0, 5)
  );
  const [playerTitle, setPlayerTitle] = useState('Full Body Metabolic Strength');
  const [playerCategory, setPlayerCategory] = useState('Full Body');

  const isDemoMode = !firebaseUser;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';
    if (autoStart) {
      setShowOnboarding(false);
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const token = await user.getIdToken();
          setAuthToken(token);
          setLoadingCloud(true);
          const bundle = await fetchUserDataBundle(user.uid);
          if (bundle.profile) {
            setProfile(bundle.profile);
            setFoodLogs(bundle.foodLogs);
            setWorkoutLogs(bundle.workoutLogs);
            setWaterLogs(bundle.waterLogs);
            setWeightLogs(bundle.weightLogs);
            setDailyMetricsMap(bundle.dailyMetrics);
            setFavorites(bundle.favorites);
            if (bundle.routineSchedule) {
              setRoutineSchedule(bundle.routineSchedule);
            } else {
              const defSchedule = createDemoSeed(user.uid).routineSchedule;
              setRoutineSchedule(defSchedule);
              await saveRoutineSchedule(user.uid, defSchedule);
            }
            setShowOnboarding(!bundle.profile.onboardingCompleted && !autoStart);
          } else {
            const fresh = createBlankProfile(user);
            const defSchedule = createDemoSeed(user.uid).routineSchedule;
            setProfile(fresh);
            setFoodLogs([]);
            setWorkoutLogs([]);
            setWaterLogs([]);
            setWeightLogs([]);
            setDailyMetricsMap({});
            setFavorites([]);
            setRoutineSchedule(defSchedule);
            setShowOnboarding(!autoStart);
          }
        } catch (err) {
          console.error('Error loading user profile:', err);
          setToast('Could not sync cloud data. Please check permissions.');
        } finally {
          setLoadingCloud(false);
        }
      } else {
        setAuthToken(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const targets = useMemo(() => calculateNutritionTargets(profile), [profile]);

  const todayMetrics: DailyMetrics = useMemo(() => {
    return (
      dailyMetricsMap[todayStr] ?? {
        uid: profile.uid,
        date: todayStr,
        steps: 0,
        sleepHours: 7.5,
        completedMealSlots: [],
      }
    );
  }, [dailyMetricsMap, todayStr, profile.uid]);

  const todayTotals = useMemo(() => {
    const foods = foodLogs.filter((f) => f.date === todayStr);
    const wos = workoutLogs.filter((w) => w.date === todayStr);
    const waterMl = waterLogs
      .filter((w) => w.date === todayStr)
      .reduce((a, b) => a + b.amountMl, 0);
    return {
      caloriesConsumed: Math.round(foods.reduce((a, b) => a + b.calories, 0)),
      proteinG: Math.round(foods.reduce((a, b) => a + b.proteinG, 0)),
      carbsG: Math.round(foods.reduce((a, b) => a + b.carbsG, 0)),
      fatG: Math.round(foods.reduce((a, b) => a + b.fatG, 0)),
      caloriesBurned: Math.round(wos.reduce((a, b) => a + b.caloriesBurned, 0)),
      waterMl,
      workoutsTodayCount: wos.length,
    };
  }, [foodLogs, workoutLogs, waterLogs, todayStr]);

  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    if (firebaseUser) {
      await saveUserProfile({ ...updated, uid: firebaseUser.uid });
    }
    setShowOnboarding(false);
    setToast('Profile and personalized targets updated.');
  };

  const handleAddFood = async (entry: Omit<FoodEntry, 'id' | 'uid'>) => {
    const newEntry: FoodEntry = {
      ...entry,
      id: `food-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      uid: firebaseUser?.uid || profile.uid,
    };
    setFoodLogs((prev) => [newEntry, ...prev]);
    if (firebaseUser) {
      await saveFoodEntry(firebaseUser.uid, newEntry);
    }
    setToast(`Added ${entry.name} (${entry.calories} kcal).`);
  };

  const handleDeleteFood = async (id: string) => {
    setFoodLogs((prev) => prev.filter((f) => f.id !== id));
    if (firebaseUser) {
      await removeFoodEntry(firebaseUser.uid, id);
    }
  };

  const handleToggleFavorite = async (item: Omit<FavoriteMeal, 'id' | 'uid'>) => {
    const existing = favorites.find((f) => f.name === item.name);
    if (existing) {
      setFavorites((prev) => prev.filter((f) => f.id !== existing.id));
      if (firebaseUser) await removeFavoriteMeal(firebaseUser.uid, existing.id);
      setToast('Removed from favorites.');
    } else {
      const fav: FavoriteMeal = {
        ...item,
        id: `fav-${Date.now()}`,
        uid: firebaseUser?.uid || profile.uid,
      };
      setFavorites((prev) => [fav, ...prev]);
      if (firebaseUser) await saveFavoriteMeal(firebaseUser.uid, fav);
      setToast('Saved to favorite meals.');
    }
  };

  const handleAddWater = async (amountMl: number) => {
    const entry: WaterEntry = {
      id: `water-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      uid: firebaseUser?.uid || profile.uid,
      date: todayStr,
      amountMl,
      timeLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setWaterLogs((prev) => [entry, ...prev]);
    if (firebaseUser) {
      await saveWaterEntry(firebaseUser.uid, entry);
    }
    setToast(`+${amountMl} ml water logged.`);
  };

  const handleDeleteWater = async (id: string) => {
    setWaterLogs((prev) => prev.filter((w) => w.id !== id));
    if (firebaseUser) {
      await removeWaterEntry(firebaseUser.uid, id);
    }
  };

  const handleUpdateWaterGoal = async (newGoalMl: number) => {
    const next = { ...profile, waterGoalMl: newGoalMl };
    setProfile(next);
    if (firebaseUser) await saveUserProfile(next);
    setToast(`Daily water goal updated to ${newGoalMl} ml.`);
  };

  const handleUpdateMetrics = async (steps: number, sleepHours: number) => {
    const updated: DailyMetrics = {
      ...todayMetrics,
      uid: firebaseUser?.uid || profile.uid,
      date: todayStr,
      steps: Math.max(0, steps),
      sleepHours: Math.max(0, Math.min(24, sleepHours)),
    };
    setDailyMetricsMap((prev) => ({ ...prev, [todayStr]: updated }));
    if (firebaseUser) {
      await saveDailyMetrics(firebaseUser.uid, updated);
    }
  };

  const handleToggleMealSlot = async (slotId: string) => {
    const exists = todayMetrics.completedMealSlots.includes(slotId);
    const nextSlots = exists
      ? todayMetrics.completedMealSlots.filter((s) => s !== slotId)
      : [...todayMetrics.completedMealSlots, slotId];
    const updated: DailyMetrics = {
      ...todayMetrics,
      uid: firebaseUser?.uid || profile.uid,
      date: todayStr,
      completedMealSlots: nextSlots,
    };
    setDailyMetricsMap((prev) => ({ ...prev, [todayStr]: updated }));
    if (firebaseUser) {
      await saveDailyMetrics(firebaseUser.uid, updated);
    }
  };

  const handleCompleteWorkout = async (summary: {
    title: string;
    category: string;
    durationMin: number;
    caloriesBurned: number;
    exercisesCompleted: number;
    setsCompleted: number;
    feedback: 'easy' | 'just_right' | 'hard';
  }) => {
    const newLog: WorkoutLog = {
      id: `wo-${Date.now()}`,
      uid: firebaseUser?.uid || profile.uid,
      date: todayStr,
      ...summary,
    };
    setWorkoutLogs((prev) => [newLog, ...prev]);
    if (firebaseUser) {
      await saveWorkoutLog(firebaseUser.uid, newLog);
    }
    setToast(`Workout logged: ${summary.caloriesBurned} kcal burned!`);
  };

  const handleLogWeight = async (entry: Omit<WeightEntry, 'id' | 'uid'>) => {
    const newEntry: WeightEntry = {
      ...entry,
      id: `wt-${Date.now()}`,
      uid: firebaseUser?.uid || profile.uid,
    };
    setWeightLogs((prev) => [...prev, newEntry]);
    const updatedProfile = { ...profile, currentWeightKg: entry.weightKg };
    setProfile(updatedProfile);
    if (firebaseUser) {
      await saveWeightEntry(firebaseUser.uid, newEntry);
      await saveUserProfile(updatedProfile);
    }
    setToast(`Weight check-in saved (${entry.weightKg} kg).`);
  };

  const handleUpdateTargetWeight = async (targetKg: number) => {
    const updated = { ...profile, targetWeightKg: targetKg };
    setProfile(updated);
    if (firebaseUser) await saveUserProfile(updated);
    setToast(`Target weight updated to ${targetKg} kg.`);
  };

  const handleSaveRoutine = async (schedule: RoutineSchedule) => {
    setRoutineSchedule(schedule);
    if (firebaseUser) {
      await saveRoutineSchedule(firebaseUser.uid, schedule);
    }
    setToast('Routine schedule updated.');
  };

  const handleResetDemo = () => {
    const fresh = createDemoSeed('demo-user');
    setProfile(fresh.profile);
    setFoodLogs(fresh.foodLogs);
    setWorkoutLogs(fresh.workoutLogs);
    setWaterLogs(fresh.waterLogs);
    setWeightLogs(fresh.weightLogs);
    setDailyMetricsMap(fresh.dailyMetrics);
    setRoutineSchedule(fresh.routineSchedule);
    setFavorites(fresh.favorites);
    setToast('Sample demo data restored.');
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      setToast('Signed in with Google.');
    } catch (err: any) {
      setToast(err?.message || 'Sign-in cancelled or failed.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    handleResetDemo();
    setToast('Signed out. Switched to Sample Demo preview.');
  };

  const handleLaunchWorkout = (exercises: Exercise[], title: string, category: string) => {
    setPlayerQueue(exercises);
    setPlayerTitle(title);
    setPlayerCategory(category);
    setActiveSection('virtual_workout');
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Dashboard';

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] sticky top-0 h-screen">
          <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              FitLife <span className="text-emerald-500">AI</span>
            </span>
          </div>

          <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !showOnboarding && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setShowOnboarding(false);
                    setActiveSection(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            {isDemoMode ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-2 px-3 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-400" /> Sign In to Sync
              </button>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Synced: {firebaseUser?.email}
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0F172A] h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  FitLife <span className="text-emerald-500">AI</span>
                </span>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav aria-label="Mobile Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = !showOnboarding && activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setShowOnboarding(false);
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {showOnboarding ? 'Profile Onboarding' : activeNavLabel}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-600" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOnboarding(false);
                  setActiveSection('ai_coach');
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Ask AI Coach
              </button>
            </div>
          </header>

          {/* Toast Notification */}
          {toast && (
            <div
              role="status"
              className="fixed bottom-5 right-5 z-50 rounded-lg border border-emerald-500/40 bg-slate-900 text-white px-4 py-2.5 text-xs font-medium shadow-lg"
            >
              {toast}
            </div>
          )}

          {/* Main Viewport */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {!authReady || loadingCloud ? (
              <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading FitLife AI workspace...
              </div>
            ) : showOnboarding ? (
              <ProfileOnboardingView
                profile={profile}
                isOnboarding={true}
                onSaveProfile={handleSaveProfile}
                onCancelOnboarding={() => setShowOnboarding(false)}
              />
            ) : activeSection === 'dashboard' ? (
              <DashboardView
                profile={profile}
                targets={targets}
                todayStr={todayStr}
                isDemoMode={isDemoMode}
                foodLogs={foodLogs}
                workoutLogs={workoutLogs}
                waterLogs={waterLogs}
                weightLogs={weightLogs}
                todayMetrics={todayMetrics}
                onQuickWater={handleAddWater}
                onUpdateMetrics={handleUpdateMetrics}
                onNavigate={(sec) => setActiveSection(sec)}
              />
            ) : activeSection === 'profile' ? (
              <ProfileOnboardingView
                profile={profile}
                isOnboarding={false}
                onSaveProfile={handleSaveProfile}
              />
            ) : activeSection === 'workout_plans' ? (
              <WorkoutPlansView
                profile={profile}
                workoutLogs={workoutLogs}
                authToken={authToken}
                onLaunchWorkout={handleLaunchWorkout}
              />
            ) : activeSection === 'virtual_workout' ? (
              <VirtualWorkoutView
                queue={playerQueue}
                sessionTitle={playerTitle}
                sessionCategory={playerCategory}
                onSelectPresetQueue={(exList, title, cat) => {
                  setPlayerQueue(exList);
                  setPlayerTitle(title);
                  setPlayerCategory(cat);
                }}
                onCompleteWorkout={handleCompleteWorkout}
              />
            ) : activeSection === 'food_tracker' ? (
              <FoodTrackerView
                todayStr={todayStr}
                targets={targets}
                foodLogs={foodLogs}
                favorites={favorites}
                authToken={authToken}
                onAddFood={handleAddFood}
                onDeleteFood={handleDeleteFood}
                onToggleFavorite={handleToggleFavorite}
              />
            ) : activeSection === 'meal_planner' ? (
              <MonthlyMealPlannerView
                profile={profile}
                targets={targets}
                completedSlots={todayMetrics.completedMealSlots}
                onToggleMealSlot={handleToggleMealSlot}
              />
            ) : activeSection === 'water_tracker' ? (
              <WaterTrackerView
                todayStr={todayStr}
                waterGoalMl={targets.waterGoalMl}
                waterLogs={waterLogs}
                routineSchedule={routineSchedule}
                onAddWater={handleAddWater}
                onDeleteWater={handleDeleteWater}
                onUpdateWaterGoal={handleUpdateWaterGoal}
                onSaveRoutine={handleSaveRoutine}
              />
            ) : activeSection === 'weight_management' ? (
              <WeightManagementView
                todayStr={todayStr}
                profile={profile}
                weightLogs={weightLogs}
                progressPhotos={progressPhotos}
                onLogWeight={handleLogWeight}
                onUpdateTargetWeight={handleUpdateTargetWeight}
                onAddPhoto={(photo) => setProgressPhotos((prev) => [photo, ...prev])}
              />
            ) : activeSection === 'ai_coach' ? (
              <AICoachView
                profile={profile}
                targets={targets}
                caloriesConsumed={todayTotals.caloriesConsumed}
                caloriesBurned={todayTotals.caloriesBurned}
                proteinG={todayTotals.proteinG}
                carbsG={todayTotals.carbsG}
                fatG={todayTotals.fatG}
                waterMl={todayTotals.waterMl}
                todayMetrics={todayMetrics}
                workoutsTodayCount={todayTotals.workoutsTodayCount}
                authToken={authToken}
              />
            ) : activeSection === 'calendar' ? (
              <CalendarScheduleView
                todayStr={todayStr}
                profile={profile}
                routineSchedule={routineSchedule}
                workoutLogs={workoutLogs}
                foodLogs={foodLogs}
                onSaveRoutine={handleSaveRoutine}
              />
            ) : activeSection === 'reports' ? (
              <ReportsAnalyticsView
                todayStr={todayStr}
                profile={profile}
                targets={targets}
                foodLogs={foodLogs}
                workoutLogs={workoutLogs}
                waterLogs={waterLogs}
                weightLogs={weightLogs}
              />
            ) : (
              <SettingsView
                theme={theme}
                isDemoMode={isDemoMode}
                userEmail={firebaseUser?.email || null}
                profile={profile}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onSignInGoogle={handleGoogleSignIn}
                onSignOut={handleSignOut}
                onResetDemo={handleResetDemo}
                onReopenOnboarding={() => setShowOnboarding(true)}
              />
            )}
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
