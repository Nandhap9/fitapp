import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { EXERCISES, WORKOUT_CATEGORIES } from '../data/exercises';
import type { Exercise, WorkoutCategory } from '../types';
import { ExerciseVisual } from './ExerciseVisual';

interface VirtualWorkoutViewProps {
  queue: Exercise[];
  sessionTitle: string;
  sessionCategory: string;
  onSelectPresetQueue: (exercises: Exercise[], title: string, category: string) => void;
  onCompleteWorkout: (summary: {
    title: string;
    category: string;
    durationMin: number;
    caloriesBurned: number;
    exercisesCompleted: number;
    setsCompleted: number;
    feedback: 'easy' | 'just_right' | 'hard';
  }) => Promise<void> | void;
}

export const VirtualWorkoutView: React.FC<VirtualWorkoutViewProps> = ({
  queue,
  sessionTitle,
  sessionCategory,
  onSelectPresetQueue,
  onCompleteWorkout,
}) => {
  const activeQueue = useMemo(
    () => (queue.length > 0 ? queue : EXERCISES.filter((e) => e.category === 'Full Body').slice(0, 5)),
    [queue]
  );

  const [exIndex, setExIndex] = useState(0);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [isRunning, setIsRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(activeQueue[0]?.durationSec || 45);
  const [elapsedTotalSec, setElapsedTotalSec] = useState(0);
  const [completedSetsByEx, setCompletedSetsByEx] = useState<Record<string, number>>({});
  const [showSummary, setShowSummary] = useState(false);
  const [feedback, setFeedback] = useState<'easy' | 'just_right' | 'hard'>('just_right');
  const [saving, setSaving] = useState(false);
  const [loggedDone, setLoggedDone] = useState(false);

  const currentEx = activeQueue[Math.min(exIndex, activeQueue.length - 1)];

  useEffect(() => {
    setExIndex(0);
    setPhase('work');
    setIsRunning(false);
    setSecondsLeft(activeQueue[0]?.durationSec || 45);
    setCompletedSetsByEx({});
    setElapsedTotalSec(0);
    setShowSummary(false);
    setLoggedDone(false);
  }, [activeQueue]);

  useEffect(() => {
    if (!isRunning || showSummary) return;
    const interval = setInterval(() => {
      setElapsedTotalSec((t) => t + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (phase === 'work') {
            setPhase('rest');
            return currentEx?.restSec || 30;
          } else {
            setPhase('work');
            return currentEx?.durationSec || 45;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, phase, currentEx, showSummary]);

  const completedSetsForCurrent = completedSetsByEx[currentEx.id] || 0;
  const totalSetsCompleted = Object.values(completedSetsByEx).reduce((a, b) => a + b, 0);
  const estimatedCaloriesBurned = activeQueue.reduce((sum, ex) => {
    const setsDone = completedSetsByEx[ex.id] || 0;
    return sum + setsDone * ex.caloriesPerSet;
  }, 0);

  const handleToggleSet = (setNum: number) => {
    setCompletedSetsByEx((prev) => {
      const current = prev[currentEx.id] || 0;
      const nextCount = current >= setNum ? setNum - 1 : setNum;
      return { ...prev, [currentEx.id]: nextCount };
    });
    if (completedSetsForCurrent < setNum) {
      setPhase('rest');
      setSecondsLeft(currentEx.restSec);
    }
  };

  const goToExercise = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(activeQueue.length - 1, nextIdx));
    setExIndex(safeIdx);
    setPhase('work');
    setSecondsLeft(activeQueue[safeIdx].durationSec);
  };

  const handleFinishSession = async () => {
    setIsRunning(false);
    setShowSummary(true);
  };

  const handleSaveSummary = async () => {
    setSaving(true);
    try {
      const safeSets = Math.max(1, totalSetsCompleted);
      const safeCal = Math.max(45, estimatedCaloriesBurned || safeSets * 18);
      const safeDur = Math.max(5, Math.round(elapsedTotalSec / 60) || activeQueue.length * 4);
      await onCompleteWorkout({
        title: sessionTitle,
        category: sessionCategory,
        durationMin: safeDur,
        caloriesBurned: safeCal,
        exercisesCompleted: activeQueue.length,
        setsCompleted: safeSets,
        feedback,
      });
      setLoggedDone(true);
    } finally {
      setSaving(false);
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Virtual Workout Player
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Active session: <strong className="text-slate-900 dark:text-white">{sessionTitle}</strong>
            {' · '}Exercise {exIndex + 1} of {activeQueue.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Switch workout category"
            value={sessionCategory}
            onChange={(e) => {
              const cat = e.target.value as WorkoutCategory;
              const list = EXERCISES.filter((x) => x.category === cat);
              onSelectPresetQueue(list, `${cat} Workout`, cat);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            {WORKOUT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c} Preset</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleFinishSession}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Finish & Log Workout
          </button>
        </div>
      </div>

      {showSummary ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Workout Completion Summary</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{sessionTitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Sets Completed</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {Math.max(1, totalSetsCompleted)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Est. Burn</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                {Math.max(45, estimatedCaloriesBurned || Math.max(1, totalSetsCompleted) * 18)} kcal
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Elapsed Time</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {formatSec(elapsedTotalSec)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-medium text-slate-900 dark:text-white">
              How did this session feel? (Adapts your next workout plan)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'easy', label: 'Too Easy' },
                  { id: 'just_right', label: 'Just Right' },
                  { id: 'hard', label: 'Very Challenging' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFeedback(opt.id)}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    feedback === opt.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loggedDone ? (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-300 flex items-center justify-between">
              <span>Workout logged to your history and dashboard calories!</span>
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="text-xs font-semibold underline"
              >
                Resume Player
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Back to Player
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveSummary}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold"
              >
                {saving ? 'Saving...' : 'Save Workout Log'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Player Main Viewport */}
          <div className="xl:col-span-8 space-y-5">
            <ExerciseVisual exercise={currentEx} isPlaying={isRunning} defaultMode="diagram" />

            {/* Timer & Controls Card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {phase === 'work' ? 'Active Exercise Timer' : 'Rest Recovery Timer'} · {currentEx.reps}
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentEx.name}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <div className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3" /> {phase === 'work' ? 'Exercise' : 'Rest'}
                    </div>
                    <div
                      className={`font-mono text-2xl font-bold tabular-nums ${
                        phase === 'work' ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {formatSec(secondsLeft)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Player Action Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={exIndex === 0}
                    onClick={() => goToExercise(exIndex - 1)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRunning((r) => !r)}
                    className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {isRunning ? 'Pause' : 'Play Timer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextPhase = phase === 'work' ? 'rest' : 'work';
                      setPhase(nextPhase);
                      setSecondsLeft(nextPhase === 'work' ? currentEx.durationSec : currentEx.restSec);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {phase === 'work' ? 'Rest Timer' : 'Exercise Timer'}
                  </button>
                  <button
                    type="button"
                    disabled={exIndex >= activeQueue.length - 1}
                    onClick={() => goToExercise(exIndex + 1)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Set Completion Tracking */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Set Completion Tracking</span>
                  <span className="font-mono tabular-nums">
                    {completedSetsForCurrent} / {currentEx.sets} sets done
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Array.from({ length: currentEx.sets }, (_, i) => i + 1).map((setNum) => {
                    const done = completedSetsForCurrent >= setNum;
                    return (
                      <button
                        key={setNum}
                        type="button"
                        onClick={() => handleToggleSet(setNum)}
                        className={`py-2.5 px-3 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                          done
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Set {setNum}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Instructions */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">Form Instructions</div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {currentEx.instructions.map((cue, idx) => (
                    <li key={idx}>{cue}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* Queue Sidebar */}
          <div className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Session Queue</h3>
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                {totalSetsCompleted} sets · {estimatedCaloriesBurned} kcal
              </span>
            </div>

            <div className="space-y-2">
              {activeQueue.map((item, idx) => {
                const isActive = idx === exIndex;
                const setsDone = completedSetsByEx[item.id] || 0;
                return (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => goToExercise(idx)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                      isActive
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.sets} sets · {item.reps} · {item.restSec}s rest
                      </div>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {setsDone}/{item.sets}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
