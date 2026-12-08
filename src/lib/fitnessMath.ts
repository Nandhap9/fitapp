import type {
  AchievementBadge,
  ActivityLevel,
  CalculatedTargets,
  UserProfile,
  WorkoutLog,
} from '../types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

export function calculateBMI(weightKg: number, heightCm: number): { bmi: number; category: string } {
  const safeHeightM = Math.max(0.9, heightCm / 100);
  const rawBmi = weightKg / (safeHeightM * safeHeightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal weight';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obesity range';

  return { bmi, category };
}

export function calculateBMR(profile: Pick<UserProfile, 'age' | 'gender' | 'heightCm' | 'currentWeightKg'>): number {
  const base = 10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age;
  if (profile.gender === 'male') return Math.round(base + 5);
  if (profile.gender === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

export function calculateRecommendedWaterMl(weightKg: number, workoutDurationMin: number): number {
  const baseMl = weightKg * 35;
  const activityBonus = Math.round((workoutDurationMin / 30) * 350);
  const raw = Math.round((baseMl + activityBonus) / 50) * 50;
  return Math.min(5000, Math.max(1500, raw));
}

export function calculateNutritionTargets(profile: UserProfile): CalculatedTargets {
  const { bmi, category: bmiCategory } = calculateBMI(profile.currentWeightKg, profile.heightCm);
  const bmr = calculateBMR(profile);
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] ?? 1.55;
  const maintenanceCalories = Math.round(bmr * multiplier);

  let targetCalories = maintenanceCalories;
  let recommendedCalorieMin = maintenanceCalories - 100;
  let recommendedCalorieMax = maintenanceCalories + 100;

  if (profile.fitnessGoal === 'weight_loss') {
    targetCalories = Math.max(1250, maintenanceCalories - 450);
    recommendedCalorieMin = Math.max(1200, targetCalories - 100);
    recommendedCalorieMax = targetCalories + 100;
  } else if (profile.fitnessGoal === 'weight_gain') {
    targetCalories = maintenanceCalories + 380;
    recommendedCalorieMin = targetCalories - 100;
    recommendedCalorieMax = targetCalories + 120;
  } else if (profile.fitnessGoal === 'muscle_building') {
    targetCalories = maintenanceCalories + 220;
    recommendedCalorieMin = targetCalories - 120;
    recommendedCalorieMax = targetCalories + 120;
  }

  let proteinPerKg = 1.6;
  if (profile.fitnessGoal === 'muscle_building') proteinPerKg = 2.0;
  else if (profile.fitnessGoal === 'weight_loss') proteinPerKg = 1.8;
  else if (profile.fitnessGoal === 'weight_gain') proteinPerKg = 1.7;

  const proteinG = Math.round(profile.currentWeightKg * proteinPerKg);
  const fatCalories = Math.round(targetCalories * 0.27);
  const fatG = Math.round(fatCalories / 9);
  const remainingCalories = Math.max(200, targetCalories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCalories / 4);
  const fiberG = Math.max(25, Math.round((targetCalories / 1000) * 14));

  const weightDiff = Math.abs(profile.targetWeightKg - profile.currentWeightKg);
  const weeklyRateKg =
    profile.fitnessGoal === 'weight_loss'
      ? 0.45
      : profile.fitnessGoal === 'weight_gain'
      ? 0.35
      : profile.fitnessGoal === 'muscle_building'
      ? 0.25
      : 0;

  const estimatedWeeks =
    weightDiff < 0.2 || weeklyRateKg === 0 ? 0 : Math.max(1, Math.ceil(weightDiff / weeklyRateKg));

  let timelineText = 'Maintenance mode — focus on consistency, strength, and recovery.';
  if (estimatedWeeks > 0) {
    const direction = profile.targetWeightKg < profile.currentWeightKg ? 'loss' : 'gain';
    timelineText = `Gradual ${direction} estimate: ~${estimatedWeeks} weeks at ~${weeklyRateKg} kg/week (${weightDiff.toFixed(1)} kg total change).`;
  }

  const waterGoalMl =
    profile.waterGoalMl && profile.waterGoalMl >= 500
      ? profile.waterGoalMl
      : calculateRecommendedWaterMl(profile.currentWeightKg, profile.workoutDurationMin);

  return {
    bmi,
    bmiCategory,
    bmr,
    maintenanceCalories,
    recommendedCalorieMin,
    recommendedCalorieMax,
    targetCalories,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    waterGoalMl,
    estimatedWeeks,
    timelineText,
    disclaimer:
      'Estimates use Mifflin-St Jeor & sports nutrition guidelines and are for informational coaching only—not medical diagnoses. Consult a healthcare professional if you have medical conditions, are pregnant, or have a history of disordered eating.',
  };
}

export function calculateWeightProgress(
  startingWeightKg: number,
  currentWeightKg: number,
  targetWeightKg: number
): {
  changeFromStartKg: number;
  remainingKg: number;
  percentComplete: number;
  mode: 'loss' | 'gain' | 'maintain';
} {
  const totalSpan = targetWeightKg - startingWeightKg;
  const changeFromStartKg = Math.round((currentWeightKg - startingWeightKg) * 10) / 10;
  const remainingKg = Math.round(Math.abs(targetWeightKg - currentWeightKg) * 10) / 10;

  if (Math.abs(totalSpan) < 0.2) {
    return {
      changeFromStartKg,
      remainingKg,
      percentComplete: 100,
      mode: 'maintain',
    };
  }

  const mode = totalSpan < 0 ? 'loss' : 'gain';
  const progressed = currentWeightKg - startingWeightKg;
  const rawPct = (progressed / totalSpan) * 100;
  const percentComplete = Math.max(0, Math.min(100, Math.round(rawPct)));

  return {
    changeFromStartKg,
    remainingKg,
    percentComplete,
    mode,
  };
}

export function calculateAdaptiveLevel(logs: WorkoutLog[]): {
  volumeFactor: number;
  restFactor: number;
  summary: string;
} {
  if (logs.length === 0) {
    return {
      volumeFactor: 1,
      restFactor: 1,
      summary: 'Baseline calibration active — complete workouts to unlock progressive adaptation.',
    };
  }

  const recent = logs.slice(-5);
  let score = 0;
  for (const log of recent) {
    if (log.feedback === 'easy') score += 1;
    else if (log.feedback === 'hard') score -= 1;
  }

  if (score >= 2 || recent.length >= 4) {
    return {
      volumeFactor: 1.15,
      restFactor: 0.9,
      summary: `Progressive overload active (+15% volume, tighter rest) based on ${recent.length} recent sessions.`,
    };
  }
  if (score <= -2) {
    return {
      volumeFactor: 0.85,
      restFactor: 1.15,
      summary: 'Recovery adjustment active (-15% volume, +15% rest) based on recent effort feedback.',
    };
  }
  return {
    volumeFactor: 1,
    restFactor: 1,
    summary: 'Optimal steady progression — volume and rest matched to your current recovery.',
  };
}

export function computeDailyBadges(params: {
  caloriesConsumed: number;
  targetCalories: number;
  proteinG: number;
  targetProteinG: number;
  waterMl: number;
  waterGoalMl: number;
  workoutCompletedToday: boolean;
  steps: number;
  sleepHours: number;
}): AchievementBadge[] {
  const calorieBalanced =
    params.caloriesConsumed > 0 &&
    Math.abs(params.caloriesConsumed - params.targetCalories) <= 250;

  return [
    {
      id: 'hydration_hero',
      title: 'Hydration Target',
      description: `Reach ${Math.round(params.waterGoalMl)} ml daily water goal`,
      earned: params.waterMl >= params.waterGoalMl,
    },
    {
      id: 'protein_pro',
      title: 'Protein Anchor',
      description: `Hit at least 85% of your ${params.targetProteinG}g protein target`,
      earned: params.proteinG >= params.targetProteinG * 0.85,
    },
    {
      id: 'workout_finisher',
      title: 'Session Complete',
      description: 'Finish a guided or logged workout today',
      earned: params.workoutCompletedToday,
    },
    {
      id: 'step_mover',
      title: '8K+ Step Mover',
      description: 'Log at least 8,000 active daily steps',
      earned: params.steps >= 8000,
    },
    {
      id: 'calorie_precision',
      title: 'Calorie Precision',
      description: 'Stay within 250 kcal of your daily target',
      earned: calorieBalanced,
    },
    {
      id: 'sleep_recovery',
      title: 'Restorative Sleep',
      description: 'Record 7+ hours of overnight sleep',
      earned: params.sleepHours >= 7,
    },
  ];
}
