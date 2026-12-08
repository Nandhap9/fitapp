import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGroceryList, generateMonthlyMealPlan, getMealAlternatives } from './mealPlanner';
import type { UserProfile } from '../types';

const veganProfile: UserProfile = {
  uid: 'u-vegan',
  fullName: 'Riya Sharma',
  age: 26,
  gender: 'female',
  heightCm: 164,
  currentWeightKg: 65,
  startingWeightKg: 68,
  targetWeightKg: 58,
  fitnessGoal: 'weight_loss',
  activityLevel: 'lightly_active',
  experienceLevel: 'beginner',
  foodPreference: 'vegan',
  allergies: 'peanuts',
  workoutLocation: 'home',
  workoutDurationMin: 35,
  workoutDaysPerWeek: 4,
  waterGoalMl: 2600,
  onboardingCompleted: true,
};

test('generateMonthlyMealPlan generates 30 complete days with 7 meal slots each', () => {
  const plan = generateMonthlyMealPlan(veganProfile, { preferIndian: true });
  assert.equal(plan.length, 30);
  for (const day of plan) {
    assert.equal(day.meals.length, 7);
    assert.ok(day.totalCalories > 1000);
  }
});

test('generateMonthlyMealPlan respects peanut allergy and vegan diet', () => {
  const plan = generateMonthlyMealPlan(veganProfile);
  for (const day of plan.slice(0, 7)) {
    for (const meal of day.meals) {
      assert.equal(/peanut/i.test(meal.name), false);
      assert.equal(/chicken|salmon|egg|paneer/i.test(meal.name), false);
    }
  }
});

test('getMealAlternatives returns valid replacement options excluding current meal', () => {
  const plan = generateMonthlyMealPlan(veganProfile);
  const currentLunch = plan[0].meals.find((m) => m.slotKey === 'lunch')!;
  const alternatives = getMealAlternatives('lunch', veganProfile, currentLunch.id);
  assert.ok(alternatives.length >= 1);
  assert.equal(alternatives.some((a) => a.id === currentLunch.id), false);
});

test('buildGroceryList aggregates categorized ingredients across selected days', () => {
  const plan = generateMonthlyMealPlan(veganProfile);
  const list = buildGroceryList(plan, 1, 7);
  assert.ok(list.length > 8);
  assert.ok(list.every((item) => item.occurrences >= 1));
});
