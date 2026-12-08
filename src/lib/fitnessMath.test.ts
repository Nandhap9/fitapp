import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAdaptiveLevel,
  calculateBMI,
  calculateNutritionTargets,
  calculateWeightProgress,
  computeDailyBadges,
} from './fitnessMath';
import type { UserProfile } from '../types';

const sampleProfile: UserProfile = {
  uid: 'user-1',
  fullName: 'Aarav Mehta',
  age: 29,
  gender: 'male',
  heightCm: 175,
  currentWeightKg: 82,
  startingWeightKg: 86,
  targetWeightKg: 74,
  fitnessGoal: 'weight_loss',
  activityLevel: 'moderately_active',
  experienceLevel: 'intermediate',
  foodPreference: 'vegetarian',
  allergies: '',
  workoutLocation: 'gym',
  workoutDurationMin: 45,
  workoutDaysPerWeek: 5,
  waterGoalMl: 3200,
  onboardingCompleted: true,
};

test('calculateBMI computes accurate BMI and category', () => {
  const result = calculateBMI(82, 175);
  assert.equal(result.bmi, 26.8);
  assert.equal(result.category, 'Overweight');
});

test('calculateNutritionTargets creates sustainable deficit for weight loss', () => {
  const targets = calculateNutritionTargets(sampleProfile);
  assert.ok(targets.maintenanceCalories > 2400);
  assert.ok(targets.targetCalories < targets.maintenanceCalories);
  assert.ok(targets.proteinG >= 140);
  assert.ok(targets.estimatedWeeks > 10);
});

test('calculateNutritionTargets creates calorie surplus for weight gain', () => {
  const gainProfile: UserProfile = {
    ...sampleProfile,
    currentWeightKg: 60,
    startingWeightKg: 58,
    targetWeightKg: 68,
    fitnessGoal: 'weight_gain',
  };
  const targets = calculateNutritionTargets(gainProfile);
  assert.ok(targets.targetCalories > targets.maintenanceCalories);
});

test('calculateWeightProgress calculates loss progress percentage accurately', () => {
  const progress = calculateWeightProgress(86, 82, 74);
  assert.equal(progress.mode, 'loss');
  assert.equal(progress.changeFromStartKg, -4);
  assert.equal(progress.remainingKg, 8);
  assert.equal(progress.percentComplete, 33);
});

test('calculateAdaptiveLevel increases volume when recent feedback is easy', () => {
  const adaptive = calculateAdaptiveLevel([
    {
      id: '1',
      uid: 'u1',
      date: '2026-12-01',
      category: 'Upper Body',
      title: 'Upper Body',
      durationMin: 35,
      caloriesBurned: 240,
      exercisesCompleted: 5,
      setsCompleted: 15,
      feedback: 'easy',
    },
    {
      id: '2',
      uid: 'u1',
      date: '2026-12-03',
      category: 'Lower Body',
      title: 'Lower Body',
      durationMin: 40,
      caloriesBurned: 290,
      exercisesCompleted: 5,
      setsCompleted: 15,
      feedback: 'easy',
    },
  ]);
  assert.equal(adaptive.volumeFactor, 1.15);
  assert.equal(adaptive.restFactor, 0.9);
});

test('computeDailyBadges marks earned badges accurately', () => {
  const badges = computeDailyBadges({
    caloriesConsumed: 2150,
    targetCalories: 2200,
    proteinG: 140,
    targetProteinG: 148,
    waterMl: 3250,
    waterGoalMl: 3200,
    workoutCompletedToday: true,
    steps: 9200,
    sleepHours: 7.5,
  });
  assert.equal(badges.every((b) => b.earned), true);
});
