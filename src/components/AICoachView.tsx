import React, { useState } from 'react';
import { Bot, Send, ShieldCheck, User } from 'lucide-react';
import type { CalculatedTargets, CoachMessage, DailyMetrics, UserProfile } from '../types';

interface AICoachViewProps {
  profile: UserProfile;
  targets: CalculatedTargets;
  caloriesConsumed: number;
  caloriesBurned: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  todayMetrics: DailyMetrics;
  workoutsTodayCount: number;
  authToken: string | null;
}

const EXAMPLE_PROMPTS = [
  'What should I eat before my workout?',
  'Suggest a high-protein vegetarian breakfast.',
  "Create today's upper-body workout.",
  'How many calories have I consumed today?',
  'Suggest a healthy weight-gain dinner.',
  "Replace today's lunch with an equivalent meal.",
];

export const AICoachView: React.FC<AICoachViewProps> = ({
  profile,
  targets,
  caloriesConsumed,
  caloriesBurned,
  proteinG,
  carbsG,
  fatG,
  waterMl,
  todayMetrics,
  workoutsTodayCount,
  authToken,
}) => {
  const [messages, setMessages] = useState<CoachMessage[]>([
    {
      id: 'coach-welcome',
      role: 'assistant',
      text: `Hi ${profile.fullName.split(' ')[0]}! I'm your FitLife AI Coach. I have your ${profile.fitnessGoal.replace('_', ' ')} profile, ${targets.targetCalories} kcal target, and today's live logs (${caloriesConsumed} kcal eaten, ${waterMl} ml water) ready. Ask me anything about workouts, form, meal swaps, or recovery.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: CoachMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setErrorMsg('');

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          profile: {
            fullName: profile.fullName,
            age: profile.age,
            heightCm: profile.heightCm,
            currentWeightKg: profile.currentWeightKg,
            targetWeightKg: profile.targetWeightKg,
            fitnessGoal: profile.fitnessGoal,
            activityLevel: profile.activityLevel,
            experienceLevel: profile.experienceLevel,
            foodPreference: profile.foodPreference,
            allergies: profile.allergies,
            workoutLocation: profile.workoutLocation,
            workoutDurationMin: profile.workoutDurationMin,
            workoutDaysPerWeek: profile.workoutDaysPerWeek,
            dailyCalorieTarget: targets.targetCalories,
            macroTargets: {
              proteinG: targets.proteinG,
              carbsG: targets.carbsG,
              fatG: targets.fatG,
            },
            waterGoalMl: targets.waterGoalMl,
          },
          todaySummary: {
            caloriesConsumed,
            caloriesBurned,
            remainingCalories: targets.targetCalories + caloriesBurned - caloriesConsumed,
            proteinG,
            carbsG,
            fatG,
            waterMl,
            steps: todayMetrics.steps,
            sleepHours: todayMetrics.sleepHours,
            workoutsCompletedToday: workoutsTodayCount,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach AI Fitness Coach.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `coach-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI Coach is currently unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            AI Fitness Coach
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Personalized training, nutrition, and recovery guidance powered by your live FitLife metrics.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Context: {caloriesConsumed}/{targets.targetCalories} kcal · {waterMl}ml water
        </div>
      </div>

      {/* Quick Prompt Suggestions */}
      <div className="flex flex-wrap gap-2">
        {EXAMPLE_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-emerald-500 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  msg.role === 'assistant'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-sky-500/15 text-sky-500'
                }`}
              >
                {msg.role === 'assistant' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-medium'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {msg.text}
                <div
                  className={`text-[10px] mt-1.5 ${
                    msg.role === 'user' ? 'text-white/75 dark:text-slate-900/70' : 'text-slate-400'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Bot className="w-4 h-4 text-emerald-500" />
              <span>Coach is reviewing your profile and today&apos;s logs...</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-5 mb-2 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI Fitness Coach..."
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0" />
        <span>
          FitLife AI Coach provides general wellness and training suggestions only—it does not diagnose diseases or prescribe medication.
        </span>
      </div>
    </div>
  );
};
