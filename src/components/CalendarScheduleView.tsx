import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock, Save } from 'lucide-react';
import { generateWeeklyWorkoutPlan } from '../lib/workoutPlanner';
import type { FoodEntry, RoutineSchedule, UserProfile, WorkoutLog } from '../types';

interface CalendarScheduleViewProps {
  todayStr: string;
  profile: UserProfile;
  routineSchedule: RoutineSchedule;
  workoutLogs: WorkoutLog[];
  foodLogs: FoodEntry[];
  onSaveRoutine: (schedule: RoutineSchedule) => Promise<void> | void;
}

export const CalendarScheduleView: React.FC<CalendarScheduleViewProps> = ({
  todayStr,
  profile,
  routineSchedule,
  workoutLogs,
  foodLogs,
  onSaveRoutine,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [slots, setSlots] = useState(routineSchedule.slots);
  const [savedFlag, setSavedFlag] = useState(false);

  const weeklyPlan = useMemo(
    () => generateWeeklyWorkoutPlan(profile, workoutLogs),
    [profile, workoutLogs]
  );

  const updateSlotTime = (id: string, time: string) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, time } : s)));
    setSavedFlag(false);
  };

  const handleSave = async () => {
    await onSaveRoutine({ ...routineSchedule, slots });
    setSavedFlag(true);
  };

  const monthDays = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const totalDays = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: totalDays }, (_, i) => {
      const dayNum = i + 1;
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const wo = workoutLogs.filter((w) => w.date === dateStr);
      const kcal = foodLogs.filter((f) => f.date === dateStr).reduce((a, b) => a + b.calories, 0);
      return { dayNum, dateStr, workouts: wo.length, calories: Math.round(kcal) };
    });
  }, [workoutLogs, foodLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Calendar & Daily Routine
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Customize every meal, hydration, workout, and sleep timing across daily, weekly, and monthly views.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200 dark:bg-slate-800 rounded-lg self-start">
          {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium capitalize transition-colors ${
                viewMode === mode
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'daily' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Daily Routine Schedule ({todayStr})
              </h2>
            </div>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> {savedFlag ? 'Saved' : 'Save Timings'}
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {[...slots]
              .sort((a, b) => a.time.localeCompare(b.time))
              .map((slot) => (
                <div key={slot.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">{slot.label}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">{slot.category}</div>
                  </div>
                  <input
                    aria-label={`Time for ${slot.label}`}
                    type="time"
                    value={slot.time}
                    onChange={(e) => updateSlotTime(slot.id, e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 font-mono text-sm"
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {weeklyPlan.days.map((day) => (
            <div
              key={day.dayName}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{day.dayName}</span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{day.durationMin}m</span>
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{day.focus}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <div>Workout slot: {slots.find((s) => s.id === 'workout')?.time || '17:30'}</div>
                <div>Sleep target: {slots.find((s) => s.id === 'sleep')?.time || '22:30'}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'monthly' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-sky-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Monthly Activity Calendar</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {monthDays.map((d) => {
              const isToday = d.dateStr === todayStr;
              return (
                <div
                  key={d.dateStr}
                  className={`rounded-lg border p-3 space-y-1 ${
                    isToday
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{d.dayNum}</span>
                    {d.workouts > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {d.workouts} WO
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {d.calories > 0 ? `${d.calories} kcal` : 'No logs'}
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
