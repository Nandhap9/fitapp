import type {
  DailyMetrics,
  FavoriteMeal,
  FoodEntry,
  RoutineSchedule,
  UserProfile,
  WaterEntry,
  WeightEntry,
  WorkoutLog,
} from '../types';

export function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateOffsetStr(daysBack: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DEMO_AVATAR_URL = '/src/assets/images/avatar_athlete_profile_1796712292118.jpg';

export function createDemoSeed(uid = 'demo-user'): {
  profile: UserProfile;
  foodLogs: FoodEntry[];
  workoutLogs: WorkoutLog[];
  waterLogs: WaterEntry[];
  weightLogs: WeightEntry[];
  dailyMetrics: Record<string, DailyMetrics>;
  routineSchedule: RoutineSchedule;
  favorites: FavoriteMeal[];
} {
  const today = getTodayStr();
  const d1 = getDateOffsetStr(1);
  const d2 = getDateOffsetStr(2);
  const d3 = getDateOffsetStr(3);
  const d4 = getDateOffsetStr(4);
  const d5 = getDateOffsetStr(5);
  const d6 = getDateOffsetStr(6);
  const d10 = getDateOffsetStr(10);
  const d14 = getDateOffsetStr(14);
  const d21 = getDateOffsetStr(21);
  const d28 = getDateOffsetStr(28);

  const profile: UserProfile = {
    uid,
    fullName: 'Maya Kapoor',
    email: 'demo@fitlife.ai',
    photoUrl: DEMO_AVATAR_URL,
    age: 28,
    gender: 'female',
    heightCm: 168,
    currentWeightKg: 69.2,
    startingWeightKg: 73.0,
    targetWeightKg: 63.0,
    fitnessGoal: 'weight_loss',
    activityLevel: 'moderately_active',
    experienceLevel: 'intermediate',
    foodPreference: 'vegetarian',
    allergies: '',
    workoutLocation: 'home',
    workoutDurationMin: 40,
    workoutDaysPerWeek: 5,
    waterGoalMl: 2800,
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  const foodLogs: FoodEntry[] = [
    {
      id: 'demo-food-1',
      uid,
      date: today,
      mealType: 'breakfast',
      name: 'Moong Dal Chilla (2 pcs) with Mint Chutney',
      servingSize: '2 medium chillas (180g)',
      quantity: 1,
      calories: 270,
      proteinG: 16,
      carbsG: 34,
      fatG: 7,
      fiberG: 6.8,
      isEstimated: true,
    },
    {
      id: 'demo-food-2',
      uid,
      date: today,
      mealType: 'lunch',
      name: 'Palak Paneer + 2 Multigrain Rotis',
      servingSize: '200g curry + 2 rotis',
      quantity: 1,
      calories: 475,
      proteinG: 22,
      carbsG: 49,
      fatG: 21,
      fiberG: 8.2,
      isEstimated: true,
    },
    {
      id: 'demo-food-3',
      uid,
      date: today,
      mealType: 'snacks',
      name: 'Greek Yogurt Bowl with Berries & Chia',
      servingSize: '200g yogurt + 60g berries',
      quantity: 1,
      calories: 210,
      proteinG: 19,
      carbsG: 21,
      fatG: 4.5,
      fiberG: 5.2,
      isEstimated: true,
    },
    // Past days for weekly/monthly analytics
    {
      id: 'demo-food-d1',
      uid,
      date: d1,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1740,
      proteinG: 112,
      carbsG: 185,
      fatG: 54,
      fiberG: 29,
      isEstimated: true,
    },
    {
      id: 'demo-food-d2',
      uid,
      date: d2,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1810,
      proteinG: 118,
      carbsG: 195,
      fatG: 56,
      fiberG: 31,
      isEstimated: true,
    },
    {
      id: 'demo-food-d3',
      uid,
      date: d3,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1690,
      proteinG: 109,
      carbsG: 172,
      fatG: 52,
      fiberG: 27,
      isEstimated: true,
    },
    {
      id: 'demo-food-d4',
      uid,
      date: d4,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1880,
      proteinG: 121,
      carbsG: 205,
      fatG: 59,
      fiberG: 28,
      isEstimated: true,
    },
    {
      id: 'demo-food-d5',
      uid,
      date: d5,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1765,
      proteinG: 115,
      carbsG: 188,
      fatG: 53,
      fiberG: 30,
      isEstimated: true,
    },
    {
      id: 'demo-food-d6',
      uid,
      date: d6,
      mealType: 'lunch',
      name: 'Sample Daily Balanced Meals',
      servingSize: 'Full day',
      quantity: 1,
      calories: 1790,
      proteinG: 116,
      carbsG: 190,
      fatG: 55,
      fiberG: 32,
      isEstimated: true,
    },
  ];

  const workoutLogs: WorkoutLog[] = [
    {
      id: 'demo-wo-1',
      uid,
      date: d1,
      category: 'Full Body',
      title: 'Full Body Metabolic Strength',
      durationMin: 38,
      caloriesBurned: 295,
      exercisesCompleted: 4,
      setsCompleted: 12,
      feedback: 'just_right',
    },
    {
      id: 'demo-wo-2',
      uid,
      date: d3,
      category: 'Lower Body',
      title: 'Lower Body Power & Burn',
      durationMin: 42,
      caloriesBurned: 330,
      exercisesCompleted: 4,
      setsCompleted: 13,
      feedback: 'just_right',
    },
    {
      id: 'demo-wo-3',
      uid,
      date: d5,
      category: 'Upper Body',
      title: 'Upper Body Push/Pull Circuit',
      durationMin: 35,
      caloriesBurned: 250,
      exercisesCompleted: 4,
      setsCompleted: 12,
      feedback: 'easy',
    },
    {
      id: 'demo-wo-4',
      uid,
      date: d6,
      category: 'Cardio',
      title: 'Cardio Intervals & Core',
      durationMin: 30,
      caloriesBurned: 270,
      exercisesCompleted: 3,
      setsCompleted: 10,
      feedback: 'just_right',
    },
  ];

  const waterLogs: WaterEntry[] = [
    { id: 'demo-w1', uid, date: today, amountMl: 500, timeLabel: '07:15 AM' },
    { id: 'demo-w2', uid, date: today, amountMl: 500, timeLabel: '10:30 AM' },
    { id: 'demo-w3', uid, date: today, amountMl: 500, timeLabel: '01:45 PM' },
    { id: 'demo-w4', uid, date: today, amountMl: 250, timeLabel: '04:10 PM' },
    { id: 'demo-w5', uid, date: d1, amountMl: 2750, timeLabel: '09:00 PM' },
    { id: 'demo-w6', uid, date: d2, amountMl: 2900, timeLabel: '09:00 PM' },
    { id: 'demo-w7', uid, date: d3, amountMl: 2450, timeLabel: '09:00 PM' },
    { id: 'demo-w8', uid, date: d4, amountMl: 2800, timeLabel: '09:00 PM' },
    { id: 'demo-w9', uid, date: d5, amountMl: 2600, timeLabel: '09:00 PM' },
    { id: 'demo-w10', uid, date: d6, amountMl: 3000, timeLabel: '09:00 PM' },
  ];

  const weightLogs: WeightEntry[] = [
    { id: 'demo-wt-1', uid, date: d28, weightKg: 73.0, waistCm: 84, hipsCm: 101, notes: 'Starting baseline' },
    { id: 'demo-wt-2', uid, date: d21, weightKg: 72.1, waistCm: 83, hipsCm: 100.5, notes: 'Week 1 check-in' },
    { id: 'demo-wt-3', uid, date: d14, weightKg: 71.2, waistCm: 82, hipsCm: 100, notes: 'Steady energy' },
    { id: 'demo-wt-4', uid, date: d10, weightKg: 70.6, waistCm: 81.5, hipsCm: 99.5 },
    { id: 'demo-wt-5', uid, date: d6, weightKg: 70.1, waistCm: 81, hipsCm: 99 },
    { id: 'demo-wt-6', uid, date: d3, weightKg: 69.6, waistCm: 80.5, hipsCm: 98.5 },
    { id: 'demo-wt-7', uid, date: today, weightKg: 69.2, waistCm: 80, hipsCm: 98, notes: 'Morning weigh-in' },
  ];

  const dailyMetrics: Record<string, DailyMetrics> = {
    [today]: {
      uid,
      date: today,
      steps: 8420,
      sleepHours: 7.5,
      completedMealSlots: ['early_morning', 'breakfast', 'mid_morning', 'lunch'],
    },
    [d1]: { uid, date: d1, steps: 9640, sleepHours: 7.8, completedMealSlots: [] },
    [d2]: { uid, date: d2, steps: 7210, sleepHours: 7.1, completedMealSlots: [] },
    [d3]: { uid, date: d3, steps: 10450, sleepHours: 8.0, completedMealSlots: [] },
    [d4]: { uid, date: d4, steps: 6890, sleepHours: 6.8, completedMealSlots: [] },
    [d5]: { uid, date: d5, steps: 9120, sleepHours: 7.4, completedMealSlots: [] },
    [d6]: { uid, date: d6, steps: 11200, sleepHours: 8.2, completedMealSlots: [] },
  };

  const routineSchedule: RoutineSchedule = {
    uid,
    remindersEnabled: true,
    slots: [
      { id: 'wake', label: 'Wake-up & Weigh-in', time: '06:30', category: 'hydration', reminderEnabled: true },
      { id: 'hydro-am', label: 'Morning Hydration (500 ml)', time: '06:45', category: 'hydration', reminderEnabled: true },
      { id: 'breakfast', label: 'Breakfast', time: '08:00', category: 'meal', reminderEnabled: true },
      { id: 'hydro-mid', label: 'Mid-Morning Hydration', time: '10:30', category: 'hydration', reminderEnabled: true },
      { id: 'lunch', label: 'Lunch', time: '13:00', category: 'meal', reminderEnabled: true },
      { id: 'hydro-pm', label: 'Afternoon Hydration', time: '15:30', category: 'hydration', reminderEnabled: true },
      { id: 'workout', label: 'Daily Workout Session', time: '17:30', category: 'workout', reminderEnabled: true },
      { id: 'post-wo', label: 'Post-Workout Recovery Meal', time: '18:30', category: 'meal', reminderEnabled: true },
      { id: 'hydro-eve', label: 'Evening Hydration', time: '19:15', category: 'hydration', reminderEnabled: true },
      { id: 'dinner', label: 'Dinner', time: '20:00', category: 'meal', reminderEnabled: true },
      { id: 'hydro-night', label: 'Night Hydration Check', time: '21:15', category: 'hydration', reminderEnabled: false },
      { id: 'sleep', label: 'Sleep Wind-down', time: '22:30', category: 'sleep', reminderEnabled: true },
    ],
  };

  const favorites: FavoriteMeal[] = [
    {
      id: 'fav-1',
      uid,
      name: 'Moong Dal Chilla (2 pcs) with Mint Chutney',
      servingSize: '2 medium chillas (180g)',
      calories: 270,
      proteinG: 16,
      carbsG: 34,
      fatG: 7,
      fiberG: 6.8,
    },
    {
      id: 'fav-2',
      uid,
      name: 'Greek Yogurt Bowl with Berries & Chia',
      servingSize: '200g yogurt + 60g berries',
      calories: 210,
      proteinG: 19,
      carbsG: 21,
      fatG: 4.5,
      fiberG: 5.2,
    },
  ];

  return {
    profile,
    foodLogs,
    workoutLogs,
    waterLogs,
    weightLogs,
    dailyMetrics,
    routineSchedule,
    favorites,
  };
}
