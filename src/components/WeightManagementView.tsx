import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Camera, Scale, TrendingDown, TrendingUp } from 'lucide-react';
import { calculateNutritionTargets, calculateWeightProgress } from '../lib/fitnessMath';
import type { ProgressPhoto, UserProfile, WeightEntry } from '../types';
import { CircularProgress } from './CircularProgress';

interface WeightManagementViewProps {
  todayStr: string;
  profile: UserProfile;
  weightLogs: WeightEntry[];
  progressPhotos: ProgressPhoto[];
  onLogWeight: (entry: Omit<WeightEntry, 'id' | 'uid'>) => Promise<void> | void;
  onUpdateTargetWeight: (targetKg: number) => Promise<void> | void;
  onAddPhoto: (photo: ProgressPhoto) => void;
}

export const WeightManagementView: React.FC<WeightManagementViewProps> = ({
  todayStr,
  profile,
  weightLogs,
  progressPhotos,
  onLogWeight,
  onUpdateTargetWeight,
  onAddPhoto,
}) => {
  const [dashboardMode, setDashboardMode] = useState<'loss' | 'gain'>(
    profile.targetWeightKg > profile.currentWeightKg ? 'gain' : 'loss'
  );
  const [weightInput, setWeightInput] = useState(profile.currentWeightKg);
  const [targetInput, setTargetInput] = useState(profile.targetWeightKg);
  const [waistCm, setWaistCm] = useState<string>('');
  const [chestCm, setChestCm] = useState<string>('');
  const [hipsCm, setHipsCm] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [saving, setSaving] = useState(false);

  const progress = useMemo(
    () => calculateWeightProgress(profile.startingWeightKg, profile.currentWeightKg, profile.targetWeightKg),
    [profile]
  );

  const targets = useMemo(() => calculateNutritionTargets(profile), [profile]);

  const sortedLogs = useMemo(
    () => [...weightLogs].sort((a, b) => a.date.localeCompare(b.date)),
    [weightLogs]
  );

  const chartData = useMemo(
    () => sortedLogs.map((w) => ({ date: w.date.slice(5), weight: w.weightKg })),
    [sortedLogs]
  );

  const weeklyMonthlyDelta = useMemo(() => {
    if (sortedLogs.length < 2) return { weekly: 0, monthly: 0 };
    const latest = sortedLogs[sortedLogs.length - 1].weightKg;
    const weekRef = sortedLogs[Math.max(0, sortedLogs.length - 3)].weightKg;
    const monthRef = sortedLogs[0].weightKg;
    return {
      weekly: Math.round((latest - weekRef) * 10) / 10,
      monthly: Math.round((latest - monthRef) * 10) / 10,
    };
  }, [sortedLogs]);

  const handleWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onLogWeight({
        date: todayStr,
        weightKg: Number(weightInput),
        ...(waistCm ? { waistCm: Number(waistCm) } : {}),
        ...(chestCm ? { chestCm: Number(chestCm) } : {}),
        ...(hipsCm ? { hipsCm: Number(hipsCm) } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onAddPhoto({
        id: `photo-${Date.now()}`,
        date: todayStr,
        note: photoNote.trim() || 'Private progress check-in',
        dataUrl: String(reader.result || ''),
      });
      setPhotoNote('');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Weight Management & Body Progress
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Logging a new weight automatically recalculates your calorie targets and estimated goal timeline.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200 dark:bg-slate-800 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setDashboardMode('loss')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              dashboardMode === 'loss'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5 text-emerald-500" /> Weight Loss View
          </button>
          <button
            type="button"
            onClick={() => setDashboardMode('gain')}
            className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              dashboardMode === 'gain'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-sky-500" /> Weight Gain View
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Starting Weight</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {profile.startingWeightKg} kg
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Current Weight</div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {profile.currentWeightKg} kg
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Target Weight</div>
          <div className="flex items-center gap-2 mt-1">
            <input
              aria-label="Target weight kg"
              type="number"
              step="0.5"
              value={targetInput}
              onChange={(e) => setTargetInput(Number(e.target.value))}
              className="w-20 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 font-mono text-sm"
            />
            <button
              type="button"
              onClick={() => onUpdateTargetWeight(targetInput)}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Save
            </button>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {dashboardMode === 'loss' ? 'Weight Change' : 'Weight Gained'}
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {progress.changeFromStartKg > 0 ? `+${progress.changeFromStartKg}` : progress.changeFromStartKg} kg
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Weekly: {weeklyMonthlyDelta.weekly > 0 ? `+${weeklyMonthlyDelta.weekly}` : weeklyMonthlyDelta.weekly} kg
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Goal Completed</div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {progress.remainingKg} kg remaining
            </div>
          </div>
          <CircularProgress
            value={progress.percentComplete}
            max={100}
            size={64}
            strokeWidth={7}
            colorClass={dashboardMode === 'loss' ? 'text-emerald-500' : 'text-sky-500'}
            label={`${progress.percentComplete}%`}
          />
        </div>
      </div>

      {/* Mode Specific Guidance Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 text-xs text-slate-600 dark:text-slate-300">
        {dashboardMode === 'loss' ? (
          <span>
            <strong>Weight Loss Focus:</strong> Emphasize a steady calorie deficit ({targets.recommendedCalorieMin}–{targets.recommendedCalorieMax} kcal), {targets.proteinG}g daily protein for lean muscle retention, and {targets.timelineText}
          </span>
        ) : (
          <span>
            <strong>Weight Gain & Lean Mass Focus:</strong> Aim for nutrient-dense calorie surplus (+350–400 kcal above maintenance), progressive compound lifts, and consistent meal frequency. {targets.timelineText}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Log Measurement Form */}
        <form
          onSubmit={handleWeightSubmit}
          className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Record Weight & Measurements</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label htmlFor="log-weight-kg" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Weight (kg)
              </label>
              <input
                id="log-weight-kg"
                type="number"
                step="0.1"
                min={25}
                max={350}
                required
                value={weightInput}
                onChange={(e) => setWeightInput(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="log-waist" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Waist (cm, optional)
              </label>
              <input
                id="log-waist"
                type="number"
                step="0.5"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="log-chest" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Chest (cm, optional)
              </label>
              <input
                id="log-chest"
                type="number"
                step="0.5"
                value={chestCm}
                onChange={(e) => setChestCm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="log-hips" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Hips (cm, optional)
              </label>
              <input
                id="log-hips"
                type="number"
                step="0.5"
                value={hipsCm}
                onChange={(e) => setHipsCm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="log-notes" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Notes
              </label>
              <input
                id="log-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Morning fasted"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold"
          >
            {saving ? 'Logging...' : 'Save Weight Check-in'}
          </button>
        </form>

        {/* Historical Chart & Private Progress Photos */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Historical Weight Chart</h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                Monthly delta: {weeklyMonthlyDelta.monthly > 0 ? `+${weeklyMonthlyDelta.monthly}` : weeklyMonthlyDelta.monthly} kg
              </span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="wtPageFill" x1="0" y1="0" x2="0" y2="1">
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
                  <Area type="monotone" dataKey="weight" stroke="#22C55E" strokeWidth={2.5} fill="url(#wtPageFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-500" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Private Progress Photos</h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Stored privately in your browser</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={photoNote}
                onChange={(e) => setPhotoNote(e.target.value)}
                placeholder="Caption (e.g., Week 4 check-in)"
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
              />
              <label className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center whitespace-nowrap">
                Upload Private Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            {progressPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {progressPhotos.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <img src={p.dataUrl} alt={p.note} className="w-full h-32 object-cover" />
                    <div className="p-2 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="font-mono">{p.date}</div>
                      <div className="truncate">{p.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
