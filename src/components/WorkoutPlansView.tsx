import React, { useMemo, useState } from 'react';
import { Calendar, Dumbbell, Play, Sparkles, ChevronDown, ChevronUp, Clock, Flame } from 'lucide-react';
import { EXERCISES, WORKOUT_CATEGORIES } from '../data/exercises';
import { generateWeeklyWorkoutPlan } from '../lib/workoutPlanner';
import type {
  DifficultyLevel,
  Exercise,
  UserProfile,
  WeeklyPlanDay,
  WorkoutCategory,
  WorkoutLog,
} from '../types';
import { ExerciseVisual } from './ExerciseVisual';

interface WorkoutPlansViewProps {
  profile: UserProfile;
  workoutLogs: WorkoutLog[];
  authToken: string | null;
  onLaunchWorkout: (exercises: Exercise[], title: string, category: string) => void;
}

export const WorkoutPlansView: React.FC<WorkoutPlansViewProps> = ({
  profile,
  workoutLogs,
  authToken,
  onLaunchWorkout,
}) => {
  const [activeTab, setActiveTab] = useState<'plan' | 'library'>('plan');
  const [selectedCategory, setSelectedCategory] = useState<WorkoutCategory>('Full Body');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [expandedExId, setExpandedExId] = useState<string | null>(EXERCISES[0].id);
  const [planOverride, setPlanOverride] = useState<
    'auto' | 'weight_loss' | 'weight_gain' | 'muscle_building' | 'general' | 'beginner'
  >('auto');
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlanError, setAiPlanError] = useState('');
  const [aiPlanSummary, setAiPlanSummary] = useState<string | null>(null);
  const [aiCustomDays, setAiCustomDays] = useState<WeeklyPlanDay[] | null>(null);

  const generatedPlan = useMemo(
    () => generateWeeklyWorkoutPlan(profile, workoutLogs, planOverride),
    [profile, workoutLogs, planOverride]
  );

  const displayedDays = aiCustomDays ?? generatedPlan.days;

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter(
      (ex) =>
        ex.category === selectedCategory &&
        (difficultyFilter === 'All' || ex.difficulty === difficultyFilter)
    );
  }, [selectedCategory, difficultyFilter]);

  const handleGenerateAIPlan = async () => {
    setAiPlanLoading(true);
    setAiPlanError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/ai/workout-plan', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          profile,
          recentFeedback: workoutLogs.slice(0, 6).map((w) => ({
            title: w.title,
            date: w.date,
            feedback: w.feedback || 'just_right',
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate AI workout plan.');
      }
      if (Array.isArray(data.days) && data.days.length > 0) {
        const mapped: WeeklyPlanDay[] = data.days.map((d: any, idx: number) => ({
          dayIndex: idx,
          dayName: String(d.dayLabel || `Day ${idx + 1}`),
          focus: String(d.focus || 'Personalized Session'),
          isRestDay: Boolean(d.isRestDay),
          durationMin: Number(d.durationMin || profile.workoutDurationMin || 40),
          warmup: String(d.warmup || '5 min dynamic warm-up'),
          cooldown: String(d.cooldown || '5 min stretch cooldown'),
          exercises: Array.isArray(d.exercises)
            ? d.exercises.map((ex: any) => {
                const matched = EXERCISES.find(
                  (base) => base.name.toLowerCase() === String(ex.name || '').toLowerCase()
                );
                return {
                  exerciseId: matched?.id || EXERCISES[idx % EXERCISES.length].id,
                  name: String(ex.name || matched?.name || 'Squats'),
                  sets: Number(ex.sets || 3),
                  reps: String(ex.reps || '10-12 reps'),
                  restSec: Number(ex.restSec || 45),
                  durationSec: matched?.durationSec || 45,
                  caloriesPerSet: matched?.caloriesPerSet || 18,
                };
              })
            : [],
        }));
        setAiCustomDays(mapped);
        setAiPlanSummary(data.planSummary || 'AI-adapted 7-day plan ready.');
      }
    } catch (err: any) {
      setAiPlanError(err?.message || 'AI planner unavailable right now.');
    } finally {
      setAiPlanLoading(false);
    }
  };

  const launchDay = (day: WeeklyPlanDay) => {
    const queue = day.exercises
      .map((item) => {
        const base = EXERCISES.find((e) => e.id === item.exerciseId) || EXERCISES[0];
        return {
          ...base,
          name: item.name,
          sets: item.sets,
          reps: item.reps,
          restSec: item.restSec,
        };
      })
      .filter(Boolean);
    if (queue.length > 0) {
      onLaunchWorkout(queue, `${day.dayName}: ${day.focus}`, day.focus);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Workout Tracker & Personalized Plans
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Structured 7-day adaptive programming and full exercise library across 5 training categories.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'plan'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            7-Day Adaptive Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'library'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            Exercise Library (5 Categories)
          </button>
        </div>
      </div>

      {activeTab === 'plan' ? (
        <div className="space-y-5">
          {/* Plan Controls & Adaptation Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                <span>{profile.workoutDaysPerWeek} days/week</span>
                <span aria-hidden="true">·</span>
                <span>{profile.workoutDurationMin} min/session</span>
                <span aria-hidden="true">·</span>
                <span>{profile.workoutLocation === 'gym' ? 'Gym Equipment' : 'Home Workout'}</span>
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {generatedPlan.planModeLabel}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {aiPlanSummary || generatedPlan.adaptationNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Workout plan focus"
                value={planOverride}
                onChange={(e) => {
                  setPlanOverride(e.target.value as any);
                  setAiCustomDays(null);
                  setAiPlanSummary(null);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <option value="auto">Auto (Match My Profile Goal)</option>
                <option value="weight_loss">Weight Loss Plan</option>
                <option value="weight_gain">Weight Gain Plan</option>
                <option value="muscle_building">Muscle Building Plan</option>
                <option value="general">General Fitness Plan</option>
                <option value="beginner">Beginner Fitness Plan</option>
              </select>

              <button
                type="button"
                onClick={handleGenerateAIPlan}
                disabled={aiPlanLoading}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiPlanLoading ? 'Adapting Plan...' : 'Adapt 7-Day Plan with AI'}
              </button>
            </div>
          </div>

          {aiPlanError && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300">
              {aiPlanError}
            </div>
          )}

          {/* 7-Day Schedule Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayedDays.map((day) => (
              <div
                key={day.dayName}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {day.dayName}
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {day.durationMin} min
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{day.focus}</h3>

                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p><strong className="text-slate-800 dark:text-slate-200">Warm-up:</strong> {day.warmup}</p>
                    {!day.isRestDay && (
                      <div className="pt-2 space-y-1.5">
                        {day.exercises.map((ex, i) => (
                          <div
                            key={`${ex.exerciseId}-${i}`}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0"
                          >
                            <span className="font-medium text-slate-800 dark:text-slate-200">{ex.name}</span>
                            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {ex.sets} × {ex.reps}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="pt-1"><strong className="text-slate-800 dark:text-slate-200">Cooldown:</strong> {day.cooldown}</p>
                  </div>
                </div>

                {day.isRestDay ? (
                  <div className="text-xs text-sky-600 dark:text-sky-400 font-medium pt-2 border-t border-slate-200 dark:border-slate-800">
                    Recovery & Mobility Day
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => launchDay(day)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 text-emerald-400" /> Start Day in Virtual Player
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Category Tabs & Difficulty Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {WORKOUT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    const first = EXERCISES.find((e) => e.category === cat);
                    if (first) setExpandedExId(first.id);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter difficulty"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as any)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="All">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>

              <button
                type="button"
                onClick={() => onLaunchWorkout(filteredExercises, `${selectedCategory} Session`, selectedCategory)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" /> Start All ({filteredExercises.length})
              </button>
            </div>
          </div>

          {/* Exercise Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredExercises.map((ex) => {
              const isExpanded = expandedExId === ex.id;
              const estTotalCal = ex.sets * ex.caloriesPerSet;
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col"
                >
                  <div className="relative h-44 bg-slate-900 overflow-hidden">
                    <img
                      src={ex.imageUrl}
                      alt={ex.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-300">
                          {ex.difficulty} · {ex.equipment}
                        </div>
                        <h3 className="text-lg font-bold text-white">{ex.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchWorkout([ex], `${ex.name} Focus`, ex.category)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5" /> Train
                      </button>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-4 gap-2 text-center py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Sets</div>
                        <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{ex.sets}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Reps</div>
                        <div className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">{ex.reps}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
                          <Clock className="w-3 h-3" /> Rest
                        </div>
                        <div className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{ex.restSec}s</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
                          <Flame className="w-3 h-3 text-emerald-500" /> Burn
                        </div>
                        <div className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          ~{estTotalCal} kcal
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">Targeted Muscles: </span>
                      {ex.targetedMuscles.join(', ')}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedExId(isExpanded ? null : ex.id)}
                      className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-sky-500" /> Instructions & Demonstration Video
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="space-y-4 pt-1">
                        <ExerciseVisual exercise={ex} isPlaying={true} defaultMode="diagram" />
                        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ex.instructions.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
