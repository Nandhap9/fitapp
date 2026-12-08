export type FitnessGoal = 'weight_loss' | 'weight_gain' | 'maintain' | 'muscle_building';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type FoodPreference = 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian';
export type WorkoutLocation = 'home' | 'gym';
export type GenderOption = 'female' | 'male' | 'non-binary' | 'prefer-not-to-say';

export type AppSection =
  | 'dashboard'
  | 'profile'
  | 'workout_plans'
  | 'virtual_workout'
  | 'food_tracker'
  | 'meal_planner'
  | 'water_tracker'
  | 'weight_management'
  | 'ai_coach'
  | 'calendar'
  | 'reports'
  | 'settings';

export interface UserProfile {
  uid: string;
  fullName: string;
  email?: string;
  photoUrl?: string;
  age: number;
  gender: GenderOption;
  heightCm: number;
  currentWeightKg: number;
  startingWeightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  activityLevel: ActivityLevel;
  experienceLevel: ExperienceLevel;
  foodPreference: FoodPreference;
  allergies: string;
  workoutLocation: WorkoutLocation;
  workoutDurationMin: number;
  workoutDaysPerWeek: number;
  waterGoalMl: number;
  onboardingCompleted: boolean;
  updatedAt?: string;
}

export interface CalculatedTargets {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  maintenanceCalories: number;
  recommendedCalorieMin: number;
  recommendedCalorieMax: number;
  targetCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterGoalMl: number;
  estimatedWeeks: number;
  timelineText: string;
  disclaimer: string;
}

export type WorkoutCategory = 'Full Body' | 'Upper Body' | 'Lower Body' | 'Core' | 'Cardio';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Exercise {
  id: string;
  name: string;
  category: WorkoutCategory;
  imageUrl: string;
  animType: 'squat' | 'pushup' | 'lunge' | 'plank' | 'jumping_jack' | 'burpee' | 'climber' | 'press' | 'curl' | 'pulldown' | 'fly' | 'deadlift' | 'calf' | 'bridge' | 'crunch' | 'twist' | 'cardio';
  videoId: string;
  instructions: string[];
  targetedMuscles: string[];
  difficulty: DifficultyLevel;
  sets: number;
  reps: string;
  durationSec: number;
  restSec: number;
  caloriesPerSet: number;
  location: 'home' | 'gym' | 'both';
  equipment: string;
}

export interface WeeklyPlanExercise {
  exerciseId: string;
  name: string;
  sets: number;
  reps: string;
  restSec: number;
  durationSec: number;
  caloriesPerSet: number;
}

export interface WeeklyPlanDay {
  dayIndex: number;
  dayName: string;
  focus: string;
  isRestDay: boolean;
  durationMin: number;
  warmup: string;
  cooldown: string;
  exercises: WeeklyPlanExercise[];
  adaptationNote?: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface FoodItem {
  id: string;
  name: string;
  servingSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  dietaryTags: FoodPreference[];
  isIndian?: boolean;
  barcode?: string;
}

export interface FoodEntry {
  id: string;
  uid: string;
  date: string;
  mealType: MealType;
  name: string;
  servingSize: string;
  quantity: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  isEstimated: boolean;
  createdAt?: string;
}

export interface FavoriteMeal {
  id: string;
  uid: string;
  name: string;
  servingSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export type PlanSlotKey =
  | 'early_morning'
  | 'breakfast'
  | 'mid_morning'
  | 'lunch'
  | 'evening_snack'
  | 'dinner'
  | 'bedtime_snack';

export interface PlannedMeal {
  id: string;
  slotKey: PlanSlotKey;
  slotLabel: string;
  name: string;
  portionSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  prepInstructions: string;
  ingredients: string[];
  dietType: FoodPreference;
  isIndian: boolean;
}

export interface MealPlanDay {
  dayNumber: number;
  meals: PlannedMeal[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
}

export interface WorkoutLog {
  id: string;
  uid: string;
  date: string;
  category: string;
  title: string;
  durationMin: number;
  caloriesBurned: number;
  exercisesCompleted: number;
  setsCompleted: number;
  feedback?: 'easy' | 'just_right' | 'hard';
}

export interface WaterEntry {
  id: string;
  uid: string;
  date: string;
  amountMl: number;
  timeLabel: string;
}

export interface WeightEntry {
  id: string;
  uid: string;
  date: string;
  weightKg: number;
  waistCm?: number;
  chestCm?: number;
  hipsCm?: number;
  notes?: string;
}

export interface DailyMetrics {
  uid: string;
  date: string;
  steps: number;
  sleepHours: number;
  completedMealSlots: string[];
}

export interface RoutineSlot {
  id: string;
  label: string;
  time: string;
  category: 'hydration' | 'meal' | 'workout' | 'sleep';
  reminderEnabled: boolean;
}

export interface RoutineSchedule {
  uid: string;
  remindersEnabled: boolean;
  slots: RoutineSlot[];
}

export interface ProgressPhoto {
  id: string;
  date: string;
  note: string;
  dataUrl: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}
