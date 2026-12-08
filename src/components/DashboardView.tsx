import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Moon,
  Plus,
  Utensils,
} from 'lucide-react';
import type {
  AppSection,
  CalculatedTargets,
  DailyMetrics,
  FoodEntry,
  UserProfile,
  WaterEntry,
  WeightEntry,
  WorkoutLog,
} from '../types';
import { CircularProgress } from './CircularProgress';
import { computeDailyBadges, calculateWeightProgress } from '../lib/fitnessMath';
import { DEMO_AVATAR_URL, getDateOffsetStr } from '../data/demoSeed';

interface DashboardViewProps {
  profile: UserProfile;
  targets: CalculatedTargets;
  todayStr: string;
  isDemoMode: boolean;
  foodLogs: FoodEntry[];
  workoutLogs: WorkoutLog[];
  waterLogs: WaterEntry[];
  weightLogs: WeightEntry[];
  todayMetrics: DailyMetrics;
  onQuickWater: (ml: number) => void;
  onUpdateMetrics: (steps: number, sleepHours: number) => void;
  onNavigate: (section: AppSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  targets,
  todayStr,
  isDemoMode,
  foodLogs,
  workoutLogs,
  waterLogs,
  weightLogs,
  todayMetrics,
  onQuickWater,
  onUpdateMetrics,
  onNavigate,
}) => {
  const todayFoods = useMemo(() => foodLogs.filter((f) => f.date === todayStr), [foodLogs, todayStr]);
  const todayWorkouts = useMemo(() => workoutLogs.filter((w) => w.date === todayStr), [workoutLogs, todayStr]);
  const todayWater = useMemo(
    () => waterLogs.filter((w) => w.date === todayStr).reduce((acc, item) => acc + item.amountMl, 0),
    [waterLogs, todayStr]
  );

  const caloriesConsumed = Math.round(todayFoods.reduce((acc, f) => acc + f.calories, 0));
  const proteinG = Math.round(todayFoods.reduce((acc, f) => acc + f.proteinG, 0));
  const carbsG = Math.round(todayFoods.reduce((acc, f) => acc + f.carbsG, 0));
  const fatG = Math.round(todayFoods.reduce((acc, f) => acc + f.fatG, 0));
  const caloriesBurned = Math.round(todayWorkouts.reduce((acc, w) => acc + w.caloriesBurned, 0));
  const remainingCalories = targets.targetCalories + caloriesBurned - caloriesConsumed;

  const weightProgress = useMemo(
    () => calculateWeightProgress(profile.startingWeightKg, profile.currentWeightKg, profile.targetWeightKg),
    [profile]
  );

  const weeklySummary = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = getDateOffsetStr(6 - i);
      const eaten = foodLogs.filter((f) => f.date === date).reduce((a, b) => a + b.calories, 0);
      const burned = workoutLogs.filter((w) => w.date === date).reduce((a, b) => a + b.caloriesBurned, 0);
      return {
        day: date.slice(5),
        Consumed: Math.round(eaten),
        Burned: Math.round(burned),
      };
    });
  }, [foodLogs, workoutLogs]);

  const weightChartData = useMemo(
    () =>
      [...weightLogs]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((w) => ({
          date: w.date.slice(5),
          weight: w.weightKg,
        })),
    [weightLogs]
  );

  const monthlyStats = useMemo(() => {
    const workoutDays = new Set(workoutLogs.map((w) => w.date)).size;
    const totalBurned = workoutLogs.reduce((a, w) => a + w.caloriesBurned, 0);
    return {
      workoutsCompleted: workoutLogs.length,
      activeDays: workoutDays,
      totalBurned: Math.round(totalBurned),
    };
  }, [workoutLogs]);

  const badges = useMemo(
    () =>
      computeDailyBadges({
        caloriesConsumed,
        targetCalories: targets.targetCalories,
        proteinG,
        targetProteinG: targets.proteinG,
        waterMl: todayWater,
        waterGoalMl: targets.waterGoalMl,
        workoutCompletedToday: todayWorkouts.length > 0,
        steps: todayMetrics.steps,
        sleepHours: todayMetrics.sleepHours,
      }),
    [caloriesConsumed, targets, proteinG, todayWater, todayWorkouts, todayMetrics]
  );

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-6">
      {/* Welcome & Hero Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={profile.photoUrl || DEMO_AVATAR_URL}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{todayStr}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {profile.fitnessGoal.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>
                {isDemoMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-600 dark:text-sky-400 font-medium">Sample Demo Data</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
                Welcome back, {profile.fullName.split(' ')[0]}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Current <span className="font-mono font-semibold text-slate-900 dark:text-white">{profile.currentWeightKg} kg</span>
                {' · '}Target <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">{profile.targetWeightKg} kg</span>
                {' · '}BMI <span className="font-mono">{targets.bmi}</span> ({targets.bmiCategory})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('food_tracker')}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Utensils className="w-4 h-4 text-sky-500" /> Log Meal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('virtual_workout')}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Dumbbell className="w-4 h-4" /> Start Today&apos;s Workout
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Calories Consumed</div>
            <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {caloriesConsumed}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              of {targets.targetCalories} kcal target
            </div>
          </div>
          <CircularProgress
            value={caloriesConsumed}
            max={targets.targetCalories}
            size={76}
            colorClass="text-emerald-500"
            label={`${Math.round((caloriesConsumed / Math.max(1, targets.targetCalories)) * 100)}%`}
            sublabel="eaten"
          />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Remaining Budget</div>
            <div
              className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
                remainingCalories >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            >
              {remainingCalories}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              kcal left today (+{caloriesBurned} burned)
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 text-emerald-500" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">Water Intake</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {(todayWater / 1000).toFixed(2)} L
              </div>
            </div>
            <CircularProgress
              value={todayWater}
              max={targets.waterGoalMl}
              size={72}
              strokeWidth={7}
              colorClass="text-sky-500"
              label={`${Math.round((todayWater / Math.max(1, targets.waterGoalMl)) * 100)}%`}
              sublabel={`${targets.waterGoalMl}ml`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickWater(250)}
              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/20 text-xs font-medium text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3 h-3" /> 250 ml
            </button>
            <button
              type="button"
              onClick={() => onQuickWater(500)}
              className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/20 text-xs font-medium text-sky-600 dark:text-sky-400 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3 h-3" /> 500 ml
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Workout</div>
            <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
              {todayWorkouts.length > 0 ? 'Completed' : 'Scheduled'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
              {todayWorkouts.length > 0
                ? `${todayWorkouts[0].title} · ${caloriesBurned} kcal`
                : `${profile.workoutDurationMin} min · ${profile.workoutLocation === 'gym' ? 'Gym' : 'Home'}`}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('virtual_workout')}
            aria-label="Open Virtual Workout Player"
            className="w-12 h-12 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-500 flex items-center justify-center shrink-0"
          >
            <Dumbbell className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Macros + Steps & Sleep + Goal Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Daily Macronutrients</h2>
            <button
              type="button"
              onClick={() => onNavigate('food_tracker')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Food Diary
            </button>
          </div>

          {[
            { label: 'Protein', current: proteinG, target: targets.proteinG, bar: 'bg-emerald-500' },
            { label: 'Carbohydrates', current: carbsG, target: targets.carbsG, bar: 'bg-sky-500' },
            { label: 'Healthy Fats', current: fatG, target: targets.fatG, bar: 'bg-amber-500' },
          ].map((macro) => {
            const pct = Math.min(100, Math.round((macro.current / Math.max(1, macro.target)) * 100));
            return (
              <div key={macro.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{macro.label}</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                    {macro.current}g <span className="text-slate-400">/ {macro.target}g</span>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${macro.bar} transition-all duration-300`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Daily Steps & Recovery</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Footprints className="w-5 h-5 text-emerald-500" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">Daily Step Count</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Goal: 8,500 steps</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Daily steps"
                  type="number"
                  step={250}
                  min={0}
                  max={100000}
                  value={todayMetrics.steps}
                  onChange={(e) => onUpdateMetrics(Number(e.target.value), todayMetrics.sleepHours)}
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 font-mono text-sm tabular-nums text-right text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Moon className="w-5 h-5 text-sky-500" />
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">Sleep Tracking</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Target: 7–8.5 hrs</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  aria-label="Sleep hours"
                  type="number"
                  step={0.5}
                  min={0}
                  max={24}
                  value={todayMetrics.sleepHours}
                  onChange={(e) => onUpdateMetrics(todayMetrics.steps, Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 font-mono text-sm tabular-nums text-right text-slate-900 dark:text-white"
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">hrs</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Monthly Workouts: <strong className="font-mono text-slate-900 dark:text-white">{monthlyStats.workoutsCompleted}</strong></span>
              <span>Burned: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{monthlyStats.totalBurned} kcal</strong></span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col items-center justify-center text-center space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">Weight Goal Progress</div>
          <CircularProgress
            value={weightProgress.percentComplete}
            max={100}
            size={112}
            strokeWidth={10}
            colorClass="text-emerald-500"
            label={`${weightProgress.percentComplete}%`}
            sublabel="complete"
          />
          <div className="text-xs text-slate-600 dark:text-slate-300">
            {weightProgress.changeFromStartKg > 0 ? `+${weightProgress.changeFromStartKg}` : weightProgress.changeFromStartKg} kg since start
            {' · '}
            {weightProgress.remainingKg} kg to target
          </div>
          <button
            type="button"
            onClick={() => onNavigate('weight_management')}
            className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
          >
            View Weight Tracker
          </button>
        </div>
      </div>

      {/* Charts: Weekly Activity & Weight Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Weekly Calorie & Activity Summary</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Consumed vs exercise burn across the past 7 days</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySummary}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    color: '#F8FAFC',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="Consumed" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Burned" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Weight Progress Trend</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Recorded body weight trajectory (kg)</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightChartData}>
                <defs>
                  <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    color: '#F8FAFC',
                    borderRadius: '8px',
                  }}
                />
                <Area type="monotone" dataKey="weight" stroke="#22C55E" strokeWidth={2.5} fill="url(#weightFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Daily Achievement Badges */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Daily Achievement Badges</h2>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {earnedCount} / {badges.length} earned today
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-lg border p-3.5 flex items-start gap-3 transition-colors ${
                badge.earned
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 opacity-75'
              }`}
            >
              <Droplets
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  badge.earned ? 'text-emerald-500' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {badge.title} · {badge.earned ? 'Unlocked' : 'In progress'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{badge.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
