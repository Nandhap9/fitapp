import { EXERCISES } from '../data/exercises';
import type { UserProfile, WeeklyPlanDay, WorkoutCategory, WorkoutLog } from '../types';
import { calculateAdaptiveLevel } from './fitnessMath';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function pickExercises(
  categories: WorkoutCategory[],
  location: 'home' | 'gym',
  experience: UserProfile['experienceLevel'],
  count: number,
  volumeFactor: number,
  restFactor: number
) {
  const pool = EXERCISES.filter(
    (ex) =>
      categories.includes(ex.category) &&
      (location === 'gym' || ex.location === 'both' || ex.location === 'home') &&
      (experience !== 'beginner' || ex.difficulty !== 'Advanced')
  );

  // Deduplicate by exercise name
  const unique: typeof pool = [];
  for (const item of pool) {
    if (!unique.some((u) => u.name === item.name)) {
      unique.push(item);
    }
  }

  return unique.slice(0, count).map((ex) => ({
    exerciseId: ex.id,
    name: ex.name,
    sets: Math.max(2, Math.round(ex.sets * volumeFactor)),
    reps: ex.reps,
    restSec: Math.max(20, Math.round(ex.restSec * restFactor)),
    durationSec: ex.durationSec,
    caloriesPerSet: ex.caloriesPerSet,
  }));
}

export function generateWeeklyWorkoutPlan(
  profile: UserProfile,
  recentLogs: WorkoutLog[],
  overrideMode?: 'auto' | 'weight_loss' | 'weight_gain' | 'muscle_building' | 'general' | 'beginner'
): {
  planModeLabel: string;
  adaptationNote: string;
  days: WeeklyPlanDay[];
} {
  const adaptive = calculateAdaptiveLevel(recentLogs);
  const effectiveGoal =
    overrideMode && overrideMode !== 'auto'
      ? overrideMode
      : profile.experienceLevel === 'beginner' && profile.fitnessGoal === 'maintain'
      ? 'beginner'
      : profile.fitnessGoal;

  const activeDaysTarget = Math.min(6, Math.max(2, profile.workoutDaysPerWeek || 4));
  const exCount = profile.workoutDurationMin >= 50 ? 5 : profile.workoutDurationMin >= 35 ? 4 : 3;

  const splitTemplates: Record<string, Array<{ focus: string; cats: WorkoutCategory[] }>> = {
    weight_loss: [
      { focus: 'Full Body Metabolic Strength', cats: ['Full Body', 'Cardio'] },
      { focus: 'Cardio Intervals & Core', cats: ['Cardio', 'Core'] },
      { focus: 'Lower Body Power & Burn', cats: ['Lower Body', 'Core'] },
      { focus: 'Upper Body Push/Pull Circuit', cats: ['Upper Body', 'Cardio'] },
      { focus: 'HIIT Conditioning & Mobility', cats: ['Full Body', 'Cardio'] },
      { focus: 'Active Endurance & Core', cats: ['Cardio', 'Core'] },
    ],
    weight_gain: [
      { focus: 'Upper Body Compound Strength', cats: ['Upper Body'] },
      { focus: 'Lower Body Hypertrophy', cats: ['Lower Body'] },
      { focus: 'Full Body Strength Foundation', cats: ['Full Body'] },
      { focus: 'Upper Body Volume & Arms', cats: ['Upper Body', 'Core'] },
      { focus: 'Posterior Chain & Glutes', cats: ['Lower Body', 'Core'] },
      { focus: 'Steady Mobility & Core', cats: ['Core', 'Full Body'] },
    ],
    muscle_building: [
      { focus: 'Upper Body Chest, Shoulders & Arms', cats: ['Upper Body'] },
      { focus: 'Lower Body Squat & Hinge', cats: ['Lower Body'] },
      { focus: 'Core & Athletic Conditioning', cats: ['Core', 'Cardio'] },
      { focus: 'Full Body Hypertrophy', cats: ['Full Body', 'Upper Body'] },
      { focus: 'Lower Body & Glute Focus', cats: ['Lower Body', 'Core'] },
      { focus: 'Upper Body Pull & Conditioning', cats: ['Upper Body', 'Cardio'] },
    ],
    maintain: [
      { focus: 'Full Body Functional Fitness', cats: ['Full Body'] },
      { focus: 'Cardio Stamina & Core', cats: ['Cardio', 'Core'] },
      { focus: 'Upper Body Strength & Posture', cats: ['Upper Body'] },
      { focus: 'Lower Body Stability & Legs', cats: ['Lower Body'] },
      { focus: 'Mixed Athletic Conditioning', cats: ['Full Body', 'Cardio'] },
      { focus: 'Core & Zone-2 Walk/Cycle', cats: ['Core', 'Cardio'] },
    ],
    general: [
      { focus: 'Full Body Functional Fitness', cats: ['Full Body'] },
      { focus: 'Cardio Stamina & Core', cats: ['Cardio', 'Core'] },
      { focus: 'Upper Body Strength', cats: ['Upper Body'] },
      { focus: 'Lower Body Strength', cats: ['Lower Body'] },
      { focus: 'Active Conditioning', cats: ['Cardio', 'Full Body'] },
      { focus: 'Core Mobility', cats: ['Core'] },
    ],
    beginner: [
      { focus: 'Beginner Full Body Foundations', cats: ['Full Body'] },
      { focus: 'Low-Impact Cardio & Core', cats: ['Cardio', 'Core'] },
      { focus: 'Upper Body Technique', cats: ['Upper Body'] },
      { focus: 'Lower Body Basics', cats: ['Lower Body'] },
      { focus: 'Brisk Walk & Gentle Core', cats: ['Cardio', 'Core'] },
      { focus: 'Full Body Mobility', cats: ['Full Body', 'Core'] },
    ],
  };

  const templates = splitTemplates[effectiveGoal] ?? splitTemplates.general;

  // Spread rest days evenly across the 7-day week
  const restIndices = new Set<number>();
  if (activeDaysTarget <= 6) restIndices.add(6); // Sunday rest
  if (activeDaysTarget <= 5) restIndices.add(2); // Wednesday rest
  if (activeDaysTarget <= 4) restIndices.add(4); // Friday rest
  if (activeDaysTarget <= 3) restIndices.add(1);
  if (activeDaysTarget <= 2) restIndices.add(5);

  let templateCursor = 0;
  const days: WeeklyPlanDay[] = DAY_NAMES.map((dayName, idx) => {
    if (restIndices.has(idx)) {
      return {
        dayIndex: idx,
        dayName,
        focus: 'Active Recovery & Mobility',
        isRestDay: true,
        durationMin: 20,
        warmup: '5 min gentle joint circles & nasal breathing',
        cooldown: '15 min light walk & hamstring/hip flexor stretch',
        exercises: [],
        adaptationNote: 'Rest day for muscle tissue repair and nervous system recovery.',
      };
    }

    const spec = templates[templateCursor % templates.length];
    templateCursor++;
    const exercises = pickExercises(
      spec.cats,
      profile.workoutLocation,
      effectiveGoal === 'beginner' ? 'beginner' : profile.experienceLevel,
      exCount,
      adaptive.volumeFactor,
      adaptive.restFactor
    );

    return {
      dayIndex: idx,
      dayName,
      focus: spec.focus,
      isRestDay: false,
      durationMin: profile.workoutDurationMin || 40,
      warmup: '5 min dynamic warm-up: arm circles, hip openers, bodyweight squats, light march',
      cooldown: '5 min cooldown: deep diaphragmatic breathing, chest & hamstring static stretches',
      exercises,
      adaptationNote: adaptive.summary,
    };
  });

  const labelMap: Record<string, string> = {
    weight_loss: 'Weight Loss & Metabolic Conditioning',
    weight_gain: 'Weight Gain & Strength Surplus',
    muscle_building: 'Muscle Building Hypertrophy Split',
    maintain: 'General Fitness & Longevity',
    general: 'General Fitness & Longevity',
    beginner: 'Beginner Foundation Plan',
  };

  return {
    planModeLabel: labelMap[effectiveGoal] || 'Personalized Training Plan',
    adaptationNote: adaptive.summary,
    days,
  };
}
