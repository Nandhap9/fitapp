import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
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

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function fetchUserDataBundle(uid: string): Promise<{
  profile: UserProfile | null;
  foodLogs: FoodEntry[];
  workoutLogs: WorkoutLog[];
  waterLogs: WaterEntry[];
  weightLogs: WeightEntry[];
  dailyMetrics: Record<string, DailyMetrics>;
  routineSchedule: RoutineSchedule | null;
  favorites: FavoriteMeal[];
}> {
  let profile: UserProfile | null = null;
  const profilePath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  const foodLogs: FoodEntry[] = [];
  const foodPath = `users/${uid}/foodLogs`;
  try {
    const q = query(collection(db, foodPath), orderBy('date', 'desc'), limit(200));
    const snaps = await getDocs(q);
    snaps.forEach((d) => foodLogs.push({ ...(d.data() as FoodEntry), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, foodPath);
  }

  const workoutLogs: WorkoutLog[] = [];
  const workoutPath = `users/${uid}/workoutLogs`;
  try {
    const q = query(collection(db, workoutPath), orderBy('date', 'desc'), limit(120));
    const snaps = await getDocs(q);
    snaps.forEach((d) => workoutLogs.push({ ...(d.data() as WorkoutLog), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, workoutPath);
  }

  const waterLogs: WaterEntry[] = [];
  const waterPath = `users/${uid}/waterLogs`;
  try {
    const q = query(collection(db, waterPath), orderBy('date', 'desc'), limit(200));
    const snaps = await getDocs(q);
    snaps.forEach((d) => waterLogs.push({ ...(d.data() as WaterEntry), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, waterPath);
  }

  const weightLogs: WeightEntry[] = [];
  const weightPath = `users/${uid}/weightLogs`;
  try {
    const q = query(collection(db, weightPath), orderBy('date', 'asc'), limit(120));
    const snaps = await getDocs(q);
    snaps.forEach((d) => weightLogs.push({ ...(d.data() as WeightEntry), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, weightPath);
  }

  const dailyMetrics: Record<string, DailyMetrics> = {};
  const metricsPath = `users/${uid}/dailyMetrics`;
  try {
    const q = query(collection(db, metricsPath), limit(60));
    const snaps = await getDocs(q);
    snaps.forEach((d) => {
      dailyMetrics[d.id] = d.data() as DailyMetrics;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, metricsPath);
  }

  let routineSchedule: RoutineSchedule | null = null;
  const settingsPath = `users/${uid}/settings/routine`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'settings', 'routine'));
    if (snap.exists()) {
      routineSchedule = snap.data() as RoutineSchedule;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, settingsPath);
  }

  const favorites: FavoriteMeal[] = [];
  const favPath = `users/${uid}/favoriteMeals`;
  try {
    const q = query(collection(db, favPath), limit(50));
    const snaps = await getDocs(q);
    snaps.forEach((d) => favorites.push({ ...(d.data() as FavoriteMeal), id: d.id }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, favPath);
  }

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

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const payload = {
      uid: profile.uid,
      fullName: profile.fullName.slice(0, 120),
      email: (profile.email || '').slice(0, 200),
      photoUrl: (profile.photoUrl || '').slice(0, 500),
      age: Number(profile.age),
      gender: profile.gender,
      heightCm: Number(profile.heightCm),
      currentWeightKg: Number(profile.currentWeightKg),
      startingWeightKg: Number(profile.startingWeightKg),
      targetWeightKg: Number(profile.targetWeightKg),
      fitnessGoal: profile.fitnessGoal,
      activityLevel: profile.activityLevel,
      experienceLevel: profile.experienceLevel,
      foodPreference: profile.foodPreference,
      allergies: (profile.allergies || '').slice(0, 300),
      workoutLocation: profile.workoutLocation,
      workoutDurationMin: Number(profile.workoutDurationMin),
      workoutDaysPerWeek: Number(profile.workoutDaysPerWeek),
      waterGoalMl: Number(profile.waterGoalMl),
      onboardingCompleted: Boolean(profile.onboardingCompleted),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'users', profile.uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveFoodEntry(uid: string, entry: FoodEntry): Promise<void> {
  const path = `users/${uid}/foodLogs/${entry.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'foodLogs', entry.id), {
      uid,
      date: entry.date,
      mealType: entry.mealType,
      name: entry.name.slice(0, 160),
      servingSize: entry.servingSize.slice(0, 80),
      quantity: Number(entry.quantity),
      calories: Number(entry.calories),
      proteinG: Number(entry.proteinG),
      carbsG: Number(entry.carbsG),
      fatG: Number(entry.fatG),
      fiberG: Number(entry.fiberG),
      isEstimated: Boolean(entry.isEstimated),
      createdAt: entry.createdAt || new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeFoodEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/foodLogs/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'foodLogs', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveWorkoutLog(uid: string, log: WorkoutLog): Promise<void> {
  const path = `users/${uid}/workoutLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workoutLogs', log.id), {
      uid,
      date: log.date,
      category: log.category.slice(0, 60),
      title: log.title.slice(0, 140),
      durationMin: Number(log.durationMin),
      caloriesBurned: Number(log.caloriesBurned),
      exercisesCompleted: Number(log.exercisesCompleted),
      setsCompleted: Number(log.setsCompleted),
      ...(log.feedback ? { feedback: log.feedback } : {}),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveWaterEntry(uid: string, entry: WaterEntry): Promise<void> {
  const path = `users/${uid}/waterLogs/${entry.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'waterLogs', entry.id), {
      uid,
      date: entry.date,
      amountMl: Number(entry.amountMl),
      timeLabel: entry.timeLabel.slice(0, 20),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeWaterEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/waterLogs/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'waterLogs', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveWeightEntry(uid: string, entry: WeightEntry): Promise<void> {
  const path = `users/${uid}/weightLogs/${entry.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'weightLogs', entry.id), {
      uid,
      date: entry.date,
      weightKg: Number(entry.weightKg),
      ...(entry.waistCm ? { waistCm: Number(entry.waistCm) } : {}),
      ...(entry.chestCm ? { chestCm: Number(entry.chestCm) } : {}),
      ...(entry.hipsCm ? { hipsCm: Number(entry.hipsCm) } : {}),
      ...(entry.notes ? { notes: entry.notes.slice(0, 300) } : {}),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveDailyMetrics(uid: string, metrics: DailyMetrics): Promise<void> {
  const path = `users/${uid}/dailyMetrics/${metrics.date}`;
  try {
    await setDoc(doc(db, 'users', uid, 'dailyMetrics', metrics.date), {
      uid,
      date: metrics.date,
      steps: Number(metrics.steps),
      sleepHours: Number(metrics.sleepHours),
      completedMealSlots: (metrics.completedMealSlots || []).slice(0, 20),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveRoutineSchedule(uid: string, schedule: RoutineSchedule): Promise<void> {
  const path = `users/${uid}/settings/routine`;
  try {
    await setDoc(doc(db, 'users', uid, 'settings', 'routine'), {
      uid,
      remindersEnabled: Boolean(schedule.remindersEnabled),
      slots: schedule.slots.slice(0, 20),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveFavoriteMeal(uid: string, fav: FavoriteMeal): Promise<void> {
  const path = `users/${uid}/favoriteMeals/${fav.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favoriteMeals', fav.id), {
      uid,
      name: fav.name.slice(0, 160),
      servingSize: fav.servingSize.slice(0, 80),
      calories: Number(fav.calories),
      proteinG: Number(fav.proteinG),
      carbsG: Number(fav.carbsG),
      fatG: Number(fav.fatG),
      fiberG: Number(fav.fiberG),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeFavoriteMeal(uid: string, favId: string): Promise<void> {
  const path = `users/${uid}/favoriteMeals/${favId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favoriteMeals', favId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
