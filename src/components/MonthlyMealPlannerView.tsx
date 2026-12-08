import React, { useMemo, useState } from 'react';
import { CheckSquare, RefreshCw, ShoppingCart, Square, ShieldAlert } from 'lucide-react';
import {
  buildGroceryList,
  generateMonthlyMealPlan,
  getMealAlternatives,
} from '../lib/mealPlanner';
import type { CalculatedTargets, PlanSlotKey, PlannedMeal, UserProfile } from '../types';

interface MonthlyMealPlannerViewProps {
  profile: UserProfile;
  targets: CalculatedTargets;
  completedSlots: string[];
  onToggleMealSlot: (slotId: string) => void;
}

export const MonthlyMealPlannerView: React.FC<MonthlyMealPlannerViewProps> = ({
  profile,
  targets,
  completedSlots,
  onToggleMealSlot,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly' | 'grocery'>('daily');
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [preferIndian, setPreferIndian] = useState(true);
  const [replacements, setReplacements] = useState<Record<string, string>>({});
  const [swapTarget, setSwapTarget] = useState<{ day: number; meal: PlannedMeal } | null>(null);

  const monthlyPlan = useMemo(
    () => generateMonthlyMealPlan(profile, { preferIndian, replacements }),
    [profile, preferIndian, replacements]
  );

  const currentDayPlan = monthlyPlan[selectedDay - 1] ?? monthlyPlan[0];
  const weekDays = useMemo(() => {
    const start = (selectedWeek - 1) * 7 + 1;
    const end = Math.min(30, start + 6);
    return monthlyPlan.filter((d) => d.dayNumber >= start && d.dayNumber <= end);
  }, [monthlyPlan, selectedWeek]);

  const groceryItems = useMemo(() => {
    const start = (selectedWeek - 1) * 7 + 1;
    const end = Math.min(30, start + 6);
    return buildGroceryList(monthlyPlan, start, end);
  }, [monthlyPlan, selectedWeek]);

  const swapOptions = useMemo(() => {
    if (!swapTarget) return [];
    return getMealAlternatives(swapTarget.meal.slotKey, profile, swapTarget.meal.id);
  }, [swapTarget, profile]);

  const handleSelectReplacement = (day: number, slotKey: PlanSlotKey, newId: string) => {
    setReplacements((prev) => ({ ...prev, [`${day}:${slotKey}`]: newId }));
    setSwapTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            30-Day Personalized Meal Planner
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Tailored for{' '}
            <strong className="text-slate-900 dark:text-white">
              {profile.fitnessGoal.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </strong>
            {' · '}Diet: <strong className="text-slate-900 dark:text-white">{profile.foodPreference.replace('_', '-')}</strong>
            {profile.allergies ? ` · Excluding: ${profile.allergies}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreferIndian((p) => !p)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            Cuisine: {preferIndian ? 'Regional Indian Focus' : 'Global Balanced Mix'}
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-200 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: '30-Day Overview' },
                { id: 'grocery', label: 'Grocery List' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Guidance & Safety Note */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-400">
        <ShieldAlert className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
        <span>
          This 30-day schedule supports gradual, sustainable habits around your{' '}
          <strong className="font-mono text-slate-900 dark:text-white">{targets.targetCalories} kcal</strong> daily target—not a guaranteed 30-day weight change. Seek registered dietitian or physician guidance if pregnant, managing medical conditions, or navigating eating-disorder recovery.
        </span>
      </div>

      {viewMode === 'daily' && (
        <div className="space-y-5">
          {/* Day Selector Strip */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Day (1–30)
              </span>
              <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                Day {currentDayPlan.dayNumber}: {currentDayPlan.totalCalories} kcal · P {currentDayPlan.totalProteinG}g · C {currentDayPlan.totalCarbsG}g · F {currentDayPlan.totalFatG}g
              </span>
            </div>
            <div className="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
              {monthlyPlan.map((d) => (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setSelectedDay(d.dayNumber)}
                  className={`py-1.5 rounded-md font-mono text-xs font-medium transition-colors ${
                    selectedDay === d.dayNumber
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-bold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {d.dayNumber}
                </button>
              ))}
            </div>
          </div>

          {/* Daily 7-Slot Schedule */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {currentDayPlan.meals.map((meal) => {
              const slotKeyId = `day-${currentDayPlan.dayNumber}-${meal.slotKey}`;
              const isChecked = completedSlots.includes(slotKeyId);
              return (
                <div
                  key={meal.slotKey}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        aria-label={`Mark ${meal.slotLabel} completed`}
                        onClick={() => onToggleMealSlot(slotKeyId)}
                        className="mt-0.5 text-emerald-500 shrink-0"
                      >
                        {isChecked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-slate-400" />}
                      </button>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {meal.slotLabel} · {meal.isIndian ? 'Indian' : 'Global'} · {meal.portionSize}
                        </div>
                        <h3 className={`text-base font-semibold mt-0.5 ${isChecked ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                          {meal.name}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSwapTarget({ day: currentDayPlan.dayNumber, meal })}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" /> Replace
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-2 py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-900 font-mono text-xs tabular-nums">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Calories</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{meal.calories}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Protein</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">{meal.proteinG}g</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Carbs</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{meal.carbsG}g</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Fat</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{meal.fatG}g</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-200">Prep:</strong> {meal.prepInstructions}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'weekly' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((wk) => (
              <button
                key={wk}
                type="button"
                onClick={() => setSelectedWeek(wk)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${
                  selectedWeek === wk
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Week {wk} {wk === 5 ? '(Days 29-30)' : ''}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {weekDays.map((day) => (
              <div
                key={day.dayNumber}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDay(day.dayNumber);
                      setViewMode('daily');
                    }}
                    className="text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Day {day.dayNumber}
                  </button>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {day.totalCalories} kcal · {day.totalProteinG}g P
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {day.meals.map((m) => (
                    <div key={m.slotKey} className="flex justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0">
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">{m.slotLabel}</span>
                      <span className="text-slate-900 dark:text-slate-200 font-medium text-right truncate">{m.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'monthly' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-6 gap-3">
          {monthlyPlan.map((day) => {
            const lunch = day.meals.find((m) => m.slotKey === 'lunch');
            return (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => {
                  setSelectedDay(day.dayNumber);
                  setViewMode('daily');
                }}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-emerald-500 p-3.5 space-y-1.5 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Day {day.dayNumber}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {day.totalCalories} kcal
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                  {lunch?.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  P {day.totalProteinG}g · C {day.totalCarbsG}g
                </div>
              </button>
            );
          })}
        </div>
      )}

      {viewMode === 'grocery' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Week {selectedWeek} Grocery Shopping List
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => setSelectedWeek(wk)}
                  className={`px-3 py-1 rounded-md text-xs font-medium ${
                    selectedWeek === wk
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Week {wk}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['Produce & Herbs', 'Proteins & Dairy', 'Grains & Legumes', 'Pantry & Healthy Fats'] as const).map((cat) => {
              const items = groceryItems.filter((g) => g.category === cat);
              return (
                <div key={cat} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{cat}</h3>
                  <ul className="space-y-1.5 text-sm">
                    {items.map((item) => (
                      <li key={item.ingredient} className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                        <span>{item.ingredient}</span>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">×{item.occurrences} meals</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Replace Meal Modal */}
      {swapTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Replace {swapTarget.meal.slotLabel} (Day {swapTarget.day})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Vegetarian, vegan, eggetarian & non-vegetarian alternatives
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {swapOptions.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => handleSelectReplacement(swapTarget.day, swapTarget.meal.slotKey, alt.id)}
                  className="w-full text-left p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{alt.name}</span>
                    <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{alt.calories} kcal</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {alt.isIndian ? 'Indian' : 'Global'} · P {alt.proteinG}g · C {alt.carbsG}g · F {alt.fatG}g
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
