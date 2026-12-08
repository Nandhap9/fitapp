import React, { useMemo, useState } from 'react';
import { Check, Calculator, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import type {
  ActivityLevel,
  ExperienceLevel,
  FitnessGoal,
  FoodPreference,
  GenderOption,
  UserProfile,
  WorkoutLocation,
} from '../types';
import { calculateNutritionTargets, calculateRecommendedWaterMl } from '../lib/fitnessMath';

interface ProfileOnboardingViewProps {
  profile: UserProfile;
  isOnboarding?: boolean;
  onSaveProfile: (updated: UserProfile) => Promise<void> | void;
  onCancelOnboarding?: () => void;
}

export const ProfileOnboardingView: React.FC<ProfileOnboardingViewProps> = ({
  profile,
  isOnboarding = false,
  onSaveProfile,
  onCancelOnboarding,
}) => {
  const [form, setForm] = useState<UserProfile>({ ...profile });
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const liveTargets = useMemo(() => calculateNutritionTargets(form), [form]);

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(false);
    setErrorMsg('');
  };

  const applyRecommendedWater = () => {
    const rec = calculateRecommendedWaterMl(form.currentWeightKg, form.workoutDurationMin);
    updateField('waterGoalMl', rec);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (form.age < 13 || form.age > 110 || form.heightCm < 90 || form.currentWeightKg < 25 || form.targetWeightKg < 25) {
      setErrorMsg('Please enter valid realistic body measurements.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      await onSaveProfile({
        ...form,
        fullName: form.fullName.trim(),
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      });
      setSavedNotice(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500';
  const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {isOnboarding ? 'Personalize Your FitLife AI Plan' : 'My Profile & Metabolic Targets'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            All calorie, macro, hydration, and training schedules adapt automatically from these metrics.
          </p>
        </div>

        {isOnboarding && (
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  step === n
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Step {n} of 3
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6"
        >
          {(!isOnboarding || step === 1) && (
            <section className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                01. Personal Biometrics
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="profile-name" className={labelCls}>Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className={inputCls}
                    placeholder="Enter your full name"
                  />
                </div>
                <div>
                  <label htmlFor="profile-age" className={labelCls}>Age (years)</label>
                  <input
                    id="profile-age"
                    type="number"
                    min={13}
                    max={110}
                    required
                    value={form.age}
                    onChange={(e) => updateField('age', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="profile-gender" className={labelCls}>Gender (Optional)</label>
                  <select
                    id="profile-gender"
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value as GenderOption)}
                    className={inputCls}
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="non-binary">Non-binary</option>
                    <option value="prefer-not-to-say">Prefer not to say</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-height" className={labelCls}>Height (cm)</label>
                  <input
                    id="profile-height"
                    type="number"
                    min={90}
                    max={250}
                    required
                    value={form.heightCm}
                    onChange={(e) => updateField('heightCm', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="profile-weight" className={labelCls}>Current Weight (kg)</label>
                  <input
                    id="profile-weight"
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    required
                    value={form.currentWeightKg}
                    onChange={(e) => updateField('currentWeightKg', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="profile-target-weight" className={labelCls}>Target Weight (kg)</label>
                  <input
                    id="profile-target-weight"
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    required
                    value={form.targetWeightKg}
                    onChange={(e) => updateField('targetWeightKg', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="profile-water" className={labelCls}>
                    Daily Water Intake Goal (ml)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="profile-water"
                      type="number"
                      step={50}
                      min={500}
                      max={10000}
                      required
                      value={form.waterGoalMl}
                      onChange={(e) => updateField('waterGoalMl', Number(e.target.value))}
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                    <button
                      type="button"
                      onClick={applyRecommendedWater}
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Auto
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {(!isOnboarding || step === 2) && (
            <section className="space-y-4 pt-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                02. Goals & Activity Profile
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-goal" className={labelCls}>Fitness Goal</label>
                  <select
                    id="profile-goal"
                    value={form.fitnessGoal}
                    onChange={(e) => updateField('fitnessGoal', e.target.value as FitnessGoal)}
                    className={inputCls}
                  >
                    <option value="weight_loss">Weight Loss</option>
                    <option value="weight_gain">Weight Gain</option>
                    <option value="maintain">Maintain Weight</option>
                    <option value="muscle_building">Muscle Building</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-activity" className={labelCls}>Activity Level</label>
                  <select
                    id="profile-activity"
                    value={form.activityLevel}
                    onChange={(e) => updateField('activityLevel', e.target.value as ActivityLevel)}
                    className={inputCls}
                  >
                    <option value="sedentary">Sedentary (Desk / Minimal)</option>
                    <option value="lightly_active">Lightly Active (1-3 days/wk)</option>
                    <option value="moderately_active">Moderately Active (3-5 days/wk)</option>
                    <option value="very_active">Very Active (6-7 days/wk)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-exp" className={labelCls}>Fitness Experience</label>
                  <select
                    id="profile-exp"
                    value={form.experienceLevel}
                    onChange={(e) => updateField('experienceLevel', e.target.value as ExperienceLevel)}
                    className={inputCls}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-location" className={labelCls}>Preferred Workout Location</label>
                  <select
                    id="profile-location"
                    value={form.workoutLocation}
                    onChange={(e) => updateField('workoutLocation', e.target.value as WorkoutLocation)}
                    className={inputCls}
                  >
                    <option value="home">Home</option>
                    <option value="gym">Gym</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-duration" className={labelCls}>Available Duration (min)</label>
                  <input
                    id="profile-duration"
                    type="number"
                    min={15}
                    max={150}
                    step={5}
                    value={form.workoutDurationMin}
                    onChange={(e) => updateField('workoutDurationMin', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="profile-days" className={labelCls}>Workout Days per Week</label>
                  <input
                    id="profile-days"
                    type="number"
                    min={1}
                    max={7}
                    value={form.workoutDaysPerWeek}
                    onChange={(e) => updateField('workoutDaysPerWeek', Number(e.target.value))}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </section>
          )}

          {(!isOnboarding || step === 3) && (
            <section className="space-y-4 pt-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                03. Dietary Preferences & Restrictions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-food-pref" className={labelCls}>Food Preference</label>
                  <select
                    id="profile-food-pref"
                    value={form.foodPreference}
                    onChange={(e) => updateField('foodPreference', e.target.value as FoodPreference)}
                    className={inputCls}
                  >
                    <option value="vegetarian">Vegetarian</option>
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="eggetarian">Eggetarian</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="profile-allergies" className={labelCls}>Allergies & Restrictions</label>
                  <input
                    id="profile-allergies"
                    type="text"
                    value={form.allergies}
                    onChange={(e) => updateField('allergies', e.target.value)}
                    placeholder="e.g. peanuts, dairy, gluten"
                    className={inputCls}
                  />
                </div>
              </div>
            </section>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {savedNotice && (
            <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>Profile and personalized targets saved.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {isOnboarding && step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((step - 1) as 1 | 2)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
              )}
              {isOnboarding && onCancelOnboarding && (
                <button
                  type="button"
                  onClick={onCancelOnboarding}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
                >
                  Skip to Dashboard
                </button>
              )}
            </div>

            {isOnboarding && step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((step + 1) as 2 | 3)}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {saving ? 'Saving...' : isOnboarding ? 'Complete Setup & Launch Dashboard' : 'Save & Recalculate Targets'}
              </button>
            )}
          </div>
        </form>

        {/* Live Evidence-Informed Calculations Panel */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Calculator className="w-5 h-5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Live Metabolic & Macro Estimates
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Body Mass Index</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {liveTargets.bmi}
              </div>
              <div className="text-xs text-sky-600 dark:text-sky-400 mt-0.5">{liveTargets.bmiCategory}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Maintenance (TDEE)</div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
                {liveTargets.maintenanceCalories}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">kcal / day</div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Recommended Calorie Range</span>
              <span className="font-mono text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {liveTargets.recommendedCalorieMin} – {liveTargets.recommendedCalorieMax} kcal
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Protein</div>
                <div className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                  {liveTargets.proteinG}g
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Carbs</div>
                <div className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                  {liveTargets.carbsG}g
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Healthy Fats</div>
                <div className="font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                  {liveTargets.fatG}g
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="font-medium text-slate-900 dark:text-slate-100">Realistic Timeline</div>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
              {liveTargets.timelineText}
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <span>{liveTargets.disclaimer}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
