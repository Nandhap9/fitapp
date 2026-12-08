import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getDateOffsetStr } from '../data/demoSeed';
import { calculateWeightProgress } from '../lib/fitnessMath';
import type {
  CalculatedTargets,
  FoodEntry,
  UserProfile,
  WaterEntry,
  WeightEntry,
  WorkoutLog,
} from '../types';

interface ReportsAnalyticsViewProps {
  todayStr: string;
  profile: UserProfile;
  targets: CalculatedTargets;
  foodLogs: FoodEntry[];
  workoutLogs: WorkoutLog[];
  waterLogs: WaterEntry[];
  weightLogs: WeightEntry[];
}

export const ReportsAnalyticsView: React.FC<ReportsAnalyticsViewProps> = ({
  todayStr,
  profile,
  targets,
  foodLogs,
  workoutLogs,
  waterLogs,
  weightLogs,
}) => {
  const weeklyReport = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = getDateOffsetStr(6 - i);
      const foods = foodLogs.filter((f) => f.date === date);
      const wos = workoutLogs.filter((w) => w.date === date);
      const water = waterLogs.filter((w) => w.date === date).reduce((a, b) => a + b.amountMl, 0);
      return {
        date,
        shortDate: date.slice(5),
        caloriesIn: Math.round(foods.reduce((a, b) => a + b.calories, 0)),
        proteinG: Math.round(foods.reduce((a, b) => a + b.proteinG, 0)),
        caloriesBurned: Math.round(wos.reduce((a, b) => a + b.caloriesBurned, 0)),
        waterMl: water,
      };
    });
  }, [foodLogs, workoutLogs, waterLogs]);

  const summary = useMemo(() => {
    const todayIn = weeklyReport.find((r) => r.date === todayStr)?.caloriesIn ?? 0;
    const weeklyAvgIn = Math.round(weeklyReport.reduce((a, b) => a + b.caloriesIn, 0) / 7);
    const totalBurned = workoutLogs.reduce((a, b) => a + b.caloriesBurned, 0);
    const workoutDays = new Set(workoutLogs.map((w) => w.date)).size;
    const expectedDays = Math.max(1, profile.workoutDaysPerWeek * 2);
    const consistencyPct = Math.min(100, Math.round((workoutDays / expectedDays) * 100));
    const weightProg = calculateWeightProgress(
      profile.startingWeightKg,
      profile.currentWeightKg,
      profile.targetWeightKg
    );
    return {
      todayIn,
      weeklyAvgIn,
      totalBurned: Math.round(totalBurned),
      consistencyPct,
      goalPct: weightProg.percentComplete,
    };
  }, [weeklyReport, todayStr, workoutLogs, profile]);

  const handleDownloadCSV = () => {
    const headers = ['Date', 'Calories Consumed (kcal)', 'Protein (g)', 'Calories Burned (kcal)', 'Water (ml)'];
    const rows = weeklyReport.map((r) => [r.date, r.caloriesIn, r.proteinG, r.caloriesBurned, r.waterMl]);
    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fitlife-report-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('FitLife AI - Personal Fitness & Nutrition Report', 14, 20);
    doc.setFontSize(11);
    doc.text(`User: ${profile.fullName} | Date: ${todayStr}`, 14, 30);
    doc.text(
      `Goal: ${profile.fitnessGoal.replace('_', ' ')} | Current: ${profile.currentWeightKg} kg | Target: ${profile.targetWeightKg} kg`,
      14,
      38
    );
    doc.text(
      `Daily Target: ${targets.targetCalories} kcal | Maintenance: ${targets.maintenanceCalories} kcal | BMI: ${targets.bmi}`,
      14,
      46
    );
    doc.text(
      `Workout Consistency: ${summary.consistencyPct}% | Goal Progress: ${summary.goalPct}% | Total Burned: ${summary.totalBurned} kcal`,
      14,
      54
    );

    doc.setFontSize(13);
    doc.text('7-Day Summary', 14, 68);
    doc.setFontSize(10);
    let y = 76;
    for (const r of weeklyReport) {
      doc.text(
        `${r.date}   In: ${r.caloriesIn} kcal   Protein: ${r.proteinG}g   Burned: ${r.caloriesBurned} kcal   Water: ${r.waterMl} ml`,
        14,
        y
      );
      y += 8;
    }

    doc.setFontSize(13);
    doc.text('Recent Workouts', 14, y + 6);
    doc.setFontSize(10);
    y += 14;
    for (const w of workoutLogs.slice(0, 6)) {
      doc.text(`${w.date} - ${w.title} (${w.durationMin} min, ${w.caloriesBurned} kcal)`, 14, y);
      y += 7;
    }

    doc.save(`fitlife-report-${todayStr}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Reports & Analytics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Comprehensive calorie, nutrition, hydration, workout, and goal achievement metrics with CSV & PDF exports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-sky-500" /> Download CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" /> Download PDF
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Calories</div>
          <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {summary.todayIn} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">7-Day Avg Intake</div>
          <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {summary.weeklyAvgIn} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Burned</div>
          <div className="font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.totalBurned} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Workout Consistency</div>
          <div className="font-mono text-xl font-bold tabular-nums text-sky-600 dark:text-sky-400 mt-1">
            {summary.consistencyPct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Goal Achievement</div>
          <div className="font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.goalPct}%
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Weekly Calorie & Burn Report
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyReport}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="shortDate" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', color: '#F8FAFC' }} />
                <Bar dataKey="caloriesIn" name="Consumed" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="caloriesBurned" name="Burned" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Hydration & Weight Trajectory
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightLogs.map((w) => ({ date: w.date.slice(5), weightKg: w.weightKg }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#1E293B', color: '#F8FAFC' }} />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#22C55E" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Workout History Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Workout History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Workout</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4 text-right">Duration</th>
                <th className="py-2 pr-4 text-right">Sets</th>
                <th className="py-2 text-right">Burned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {workoutLogs.map((w) => (
                <tr key={w.id} className="h-10">
                  <td className="py-2 pr-4 font-mono text-xs text-slate-500 dark:text-slate-400">{w.date}</td>
                  <td className="py-2 pr-4 font-medium text-slate-900 dark:text-white">{w.title}</td>
                  <td className="py-2 pr-4 text-xs text-slate-600 dark:text-slate-300">{w.category}</td>
                  <td className="py-2 pr-4 text-right font-mono tabular-nums">{w.durationMin}m</td>
                  <td className="py-2 pr-4 text-right font-mono tabular-nums">{w.setsCompleted}</td>
                  <td className="py-2 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {w.caloriesBurned} kcal
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
