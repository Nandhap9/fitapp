import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Bell, Droplets, Plus, Trash2 } from 'lucide-react';
import { CircularProgress } from './CircularProgress';
import { getDateOffsetStr } from '../data/demoSeed';
import type { RoutineSchedule, WaterEntry } from '../types';

interface WaterTrackerViewProps {
  todayStr: string;
  waterGoalMl: number;
  waterLogs: WaterEntry[];
  routineSchedule: RoutineSchedule;
  onAddWater: (amountMl: number) => Promise<void> | void;
  onDeleteWater: (id: string) => Promise<void> | void;
  onUpdateWaterGoal: (newGoalMl: number) => Promise<void> | void;
  onSaveRoutine: (schedule: RoutineSchedule) => Promise<void> | void;
}

export const WaterTrackerView: React.FC<WaterTrackerViewProps> = ({
  todayStr,
  waterGoalMl,
  waterLogs,
  routineSchedule,
  onAddWater,
  onDeleteWater,
  onUpdateWaterGoal,
  onSaveRoutine,
}) => {
  const [customMl, setCustomMl] = useState(350);
  const [goalDraft, setGoalDraft] = useState(waterGoalMl);

  const todayLogs = useMemo(() => waterLogs.filter((w) => w.date === todayStr), [waterLogs, todayStr]);
  const todayTotalMl = useMemo(() => todayLogs.reduce((a, b) => a + b.amountMl, 0), [todayLogs]);

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = getDateOffsetStr(6 - i);
      const total = waterLogs.filter((w) => w.date === d).reduce((a, b) => a + b.amountMl, 0);
      return { day: d.slice(5), ml: total };
    });
  }, [waterLogs]);

  const monthlyStats = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const entry of waterLogs) {
      byDate.set(entry.date, (byDate.get(entry.date) ?? 0) + entry.amountMl);
    }
    const days = Array.from(byDate.values());
    const avgMl = days.length > 0 ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : 0;
    const goalHitDays = days.filter((v) => v >= waterGoalMl).length;
    return { trackedDays: days.length, avgMl, goalHitDays };
  }, [waterLogs, waterGoalMl]);

  const hydrationSlots = useMemo(
    () => routineSchedule.slots.filter((s) => s.category === 'hydration'),
    [routineSchedule]
  );

  const handleToggleGlobalReminders = () => {
    onSaveRoutine({
      ...routineSchedule,
      remindersEnabled: !routineSchedule.remindersEnabled,
    });
  };

  const handleUpdateSlot = (id: string, patch: { time?: string; reminderEnabled?: boolean }) => {
    onSaveRoutine({
      ...routineSchedule,
      slots: routineSchedule.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Smart Water Intake Tracker
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Hydration target tailored to your body weight and training load. Tracked in milliliters and liters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="water-goal-input" className="text-xs text-slate-500 dark:text-slate-400">
            Daily Target (ml):
          </label>
          <input
            id="water-goal-input"
            type="number"
            step={100}
            min={500}
            max={6000}
            value={goalDraft}
            onChange={(e) => setGoalDraft(Number(e.target.value))}
            className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-2.5 py-1.5 font-mono text-sm"
          />
          <button
            type="button"
            onClick={() => onUpdateWaterGoal(Math.max(500, Math.min(6000, goalDraft)))}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-semibold"
          >
            Update Goal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Progress & Quick Add */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Hydration</div>
              <div className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {todayTotalMl} ml
              </div>
              <div className="font-mono text-sm text-sky-600 dark:text-sky-400 mt-0.5">
                {(todayTotalMl / 1000).toFixed(2)} L of {(waterGoalMl / 1000).toFixed(2)} L goal
              </div>
            </div>
            <CircularProgress
              value={todayTotalMl}
              max={waterGoalMl}
              size={104}
              strokeWidth={9}
              colorClass="text-sky-500"
              label={`${Math.round((todayTotalMl / Math.max(1, waterGoalMl)) * 100)}%`}
              sublabel="hydrated"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[100, 200, 250, 500].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => onAddWater(ml)}
                className="py-2.5 px-3 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-sky-500" /> {ml} ml
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <input
              aria-label="Custom water quantity in ml"
              type="number"
              min={50}
              max={2000}
              step={50}
              value={customMl}
              onChange={(e) => setCustomMl(Number(e.target.value))}
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => onAddWater(Math.max(25, customMl))}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Add Custom ml
            </button>
          </div>

          {/* Today Timeline */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Today&apos;s Intake Timeline</div>
            {todayLogs.length === 0 ? (
              <p className="text-xs text-slate-400">No water logged yet today.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {todayLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Droplets className="w-3.5 h-3.5 text-sky-500" />
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">{entry.amountMl} ml</span>
                      <span className="text-slate-500 dark:text-slate-400">at {entry.timeLabel}</span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete ${entry.amountMl}ml entry`}
                      onClick={() => onDeleteWater(entry.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Analytics & Reminder Schedule */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Weekly Hydration Analytics</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  30-day average: <span className="font-mono">{monthlyStats.avgMl} ml/day</span> · Goal reached on{' '}
                  <span className="font-mono">{monthlyStats.goalHitDays}</span> of {monthlyStats.trackedDays} logged days
                </p>
              </div>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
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
                  <Bar dataKey="ml" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-sky-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Hydration Reminder Schedule</h2>
              </div>
              <button
                type="button"
                onClick={handleToggleGlobalReminders}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  routineSchedule.remindersEnabled
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {routineSchedule.remindersEnabled ? 'Reminders Enabled' : 'Reminders Paused'}
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {hydrationSlots.map((slot) => (
                <div key={slot.id} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-800 dark:text-slate-200">{slot.label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Time for ${slot.label}`}
                      type="time"
                      value={slot.time}
                      onChange={(e) => handleUpdateSlot(slot.id, { time: e.target.value })}
                      className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateSlot(slot.id, { reminderEnabled: !slot.reminderEnabled })}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                        slot.reminderEnabled
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {slot.reminderEnabled ? 'Active' : 'Off'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
