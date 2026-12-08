import type {
  FitnessGoal,
  FoodPreference,
  MealPlanDay,
  PlanSlotKey,
  PlannedMeal,
  UserProfile,
} from '../types';
import { calculateNutritionTargets } from './fitnessMath';

interface MealTemplate {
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
  dietTypes: FoodPreference[];
  goals: FitnessGoal[];
  isIndian: boolean;
}

const SLOT_LABELS: Record<PlanSlotKey, string> = {
  early_morning: 'Early Morning',
  breakfast: 'Breakfast',
  mid_morning: 'Mid-Morning Snack',
  lunch: 'Lunch',
  evening_snack: 'Evening Snack',
  dinner: 'Dinner',
  bedtime_snack: 'Optional Bedtime Snack',
};

const MEAL_TEMPLATES: MealTemplate[] = [
  // EARLY MORNING
  {
    id: 'em-warm-lemon-chia',
    slotKey: 'early_morning',
    slotLabel: SLOT_LABELS.early_morning,
    name: 'Warm Lemon Water & Soaked Chia Seeds',
    portionSize: '300ml water + 1 tbsp chia',
    calories: 65,
    proteinG: 2.5,
    carbsG: 5,
    fatG: 4,
    fiberG: 4.5,
    prepInstructions: 'Soak 1 tbsp chia seeds in warm water for 10 minutes with fresh lemon juice.',
    ingredients: ['Chia seeds', 'Lemon', 'Warm water'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain', 'muscle_building'],
    isIndian: true,
  },
  {
    id: 'em-almonds-raisins',
    slotKey: 'early_morning',
    slotLabel: SLOT_LABELS.early_morning,
    name: 'Soaked Almonds, Walnuts & Black Raisins',
    portionSize: '8 almonds + 3 walnuts + 8 raisins',
    calories: 145,
    proteinG: 4,
    carbsG: 9,
    fatG: 11,
    fiberG: 2.2,
    prepInstructions: 'Soak almonds and raisins overnight; peel almonds and pair with walnuts.',
    ingredients: ['Almonds', 'Walnuts', 'Black raisins'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_gain', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'em-green-tea-ginger',
    slotKey: 'early_morning',
    slotLabel: SLOT_LABELS.early_morning,
    name: 'Ginger Tulsi Green Tea & 5 Soaked Almonds',
    portionSize: '1 mug + 5 almonds',
    calories: 55,
    proteinG: 2,
    carbsG: 2,
    fatG: 4.5,
    fiberG: 1.2,
    prepInstructions: 'Steep green tea with crushed fresh ginger for 3 minutes; serve with peeled almonds.',
    ingredients: ['Green tea', 'Fresh ginger', 'Almonds'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain'],
    isIndian: true,
  },

  // BREAKFAST
  {
    id: 'bf-moong-chilla',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: 'Moong Dal & Paneer Stuffed Chilla',
    portionSize: '2 medium chillas + mint chutney',
    calories: 360,
    proteinG: 24,
    carbsG: 39,
    fatG: 11,
    fiberG: 7.5,
    prepInstructions: 'Blend soaked yellow moong dal with ginger and cumin; cook thin crepes stuffed with crumbled low-fat paneer.',
    ingredients: ['Yellow moong dal', 'Low-fat paneer', 'Ginger', 'Fresh mint', 'Green chili'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'bf-vegan-besan-tofu',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: 'Besan Spinach Chilla with Spiced Tofu',
    portionSize: '2 chillas + 80g tofu scramble',
    calories: 350,
    proteinG: 22,
    carbsG: 37,
    fatG: 12,
    fiberG: 8.0,
    prepInstructions: 'Whisk chickpea flour with chopped spinach and turmeric; cook on non-stick pan and top with crumbled tofu.',
    ingredients: ['Chickpea flour (besan)', 'Spinach', 'Firm tofu', 'Turmeric', 'Olive oil'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'bf-egg-bhurji-toast',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: '3-Egg Masala Bhurji & Multigrain Toast',
    portionSize: '3 whole eggs + 2 slices toast',
    calories: 410,
    proteinG: 26,
    carbsG: 32,
    fatG: 19,
    fiberG: 5.0,
    prepInstructions: 'Scramble eggs with sautéed onion, tomato, turmeric, and coriander; serve with toasted multigrain bread.',
    ingredients: ['Eggs', 'Multigrain bread', 'Onion', 'Tomato', 'Coriander'],
    dietTypes: ['eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'weight_gain', 'maintain'],
    isIndian: true,
  },
  {
    id: 'bf-gain-oats-smoothie',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: 'High-Calorie Oats, Banana & Peanut Butter Bowl',
    portionSize: '70g oats + 1 banana + 2 tbsp peanut butter',
    calories: 560,
    proteinG: 22,
    carbsG: 72,
    fatG: 21,
    fiberG: 9.5,
    prepInstructions: 'Simmer rolled oats in milk or soy milk; swirl in natural peanut butter, sliced banana, and pumpkin seeds.',
    ingredients: ['Rolled oats', 'Banana', 'Peanut butter', 'Soy milk or dairy milk', 'Pumpkin seeds'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_gain', 'muscle_building'],
    isIndian: false,
  },
  {
    id: 'bf-idli-sambar-eggs',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: 'Steamed Ragi Idli (3 pcs) with Sambar',
    portionSize: '3 ragi idlis + 200ml lentil sambar',
    calories: 340,
    proteinG: 14,
    carbsG: 60,
    fatG: 5,
    fiberG: 8.4,
    prepInstructions: 'Steam fermented ragi-urad batter idlis for 10 minutes; serve hot with vegetable-rich toor dal sambar.',
    ingredients: ['Ragi flour', 'Urad dal', 'Toor dal', 'Drumstick & carrots', 'Curry leaves'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain', 'muscle_building'],
    isIndian: true,
  },
  {
    id: 'bf-greek-yogurt-granola',
    slotKey: 'breakfast',
    slotLabel: SLOT_LABELS.breakfast,
    name: 'Greek Yogurt Parfait with Berries & Flaxseed',
    portionSize: '200g Greek yogurt + 40g oats + berries',
    calories: 345,
    proteinG: 24,
    carbsG: 39,
    fatG: 9,
    fiberG: 6.5,
    prepInstructions: 'Layer strained Greek yogurt with toasted oats, mixed berries, and 1 tbsp ground flaxseed.',
    ingredients: ['Greek yogurt', 'Rolled oats', 'Mixed berries', 'Flaxseed'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: false,
  },

  // MID-MORNING SNACK
  {
    id: 'mm-sprouts-bowl',
    slotKey: 'mid_morning',
    slotLabel: SLOT_LABELS.mid_morning,
    name: 'Steamed Moong Sprouts & Cucumber Chaat',
    portionSize: '150g bowl',
    calories: 175,
    proteinG: 12,
    carbsG: 27,
    fatG: 2,
    fiberG: 7.0,
    prepInstructions: 'Toss lightly steamed green moong sprouts with diced cucumber, tomato, lemon juice, and chaat masala.',
    ingredients: ['Green moong sprouts', 'Cucumber', 'Tomato', 'Lemon'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'mm-fruit-whey-nuts',
    slotKey: 'mid_morning',
    slotLabel: SLOT_LABELS.mid_morning,
    name: 'Apple Slices with Roasted Peanut Butter',
    portionSize: '1 large apple + 1.5 tbsp peanut butter',
    calories: 255,
    proteinG: 7,
    carbsG: 31,
    fatG: 12,
    fiberG: 6.0,
    prepInstructions: 'Slice crisp apple and pair with natural unsweetened peanut butter and a pinch of cinnamon.',
    ingredients: ['Apple', 'Peanut butter', 'Cinnamon'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_gain', 'muscle_building', 'maintain'],
    isIndian: false,
  },
  {
    id: 'mm-buttermilk-roasted-chana',
    slotKey: 'mid_morning',
    slotLabel: SLOT_LABELS.mid_morning,
    name: 'Spiced Chaas (Buttermilk) & Roasted Chana',
    portionSize: '250ml chaas + 30g roasted chana',
    calories: 165,
    proteinG: 9.5,
    carbsG: 22,
    fatG: 3.5,
    fiberG: 4.5,
    prepInstructions: 'Whisk low-fat curd with water, roasted cumin, and mint; serve alongside crunchy roasted Bengal gram.',
    ingredients: ['Low-fat curd', 'Roasted chana', 'Cumin powder', 'Fresh mint'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain'],
    isIndian: true,
  },
  {
    id: 'mm-boiled-eggs-fruit',
    slotKey: 'mid_morning',
    slotLabel: SLOT_LABELS.mid_morning,
    name: '2 Boiled Eggs & Orange',
    portionSize: '2 eggs + 1 medium orange',
    calories: 215,
    proteinG: 14,
    carbsG: 16,
    fatG: 11,
    fiberG: 3.2,
    prepInstructions: 'Season warm boiled eggs with black pepper and serve with fresh peeled orange segments.',
    ingredients: ['Eggs', 'Orange', 'Black pepper'],
    dietTypes: ['eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: false,
  },

  // LUNCH
  {
    id: 'ln-dal-paneer-roti',
    slotKey: 'lunch',
    slotLabel: SLOT_LABELS.lunch,
    name: 'Palak Paneer, Yellow Dal & 2 Multigrain Rotis',
    portionSize: '180g palak paneer + 120g dal + 2 rotis + salad',
    calories: 540,
    proteinG: 27,
    carbsG: 62,
    fatG: 19,
    fiberG: 11.5,
    prepInstructions: 'Simmer blanched spinach puree with spices and paneer cubes; pair with tempered moong dal, rotis, and cucumber salad.',
    ingredients: ['Spinach', 'Low-fat paneer', 'Yellow moong dal', 'Whole wheat flour', 'Cucumber'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: true,
  },
  {
    id: 'ln-rajma-soya-rice',
    slotKey: 'lunch',
    slotLabel: SLOT_LABELS.lunch,
    name: 'Rajma Curry, Soya Bhurji & Brown Rice',
    portionSize: '1 cup rajma + 80g soya + 150g brown rice',
    calories: 560,
    proteinG: 31,
    carbsG: 84,
    fatG: 9,
    fiberG: 14.0,
    prepInstructions: 'Cook kidney beans in onion-tomato masala; serve with spiced soya granules and steamed brown rice.',
    ingredients: ['Kidney beans (rajma)', 'Soya granules', 'Brown rice', 'Onion', 'Tomato'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'weight_gain', 'maintain'],
    isIndian: true,
  },
  {
    id: 'ln-tandoori-chicken-bowl',
    slotKey: 'lunch',
    slotLabel: SLOT_LABELS.lunch,
    name: 'Tandoori Chicken Breast, Dal & Jeera Brown Rice',
    portionSize: '180g chicken + 150g rice + 100g dal',
    calories: 575,
    proteinG: 49,
    carbsG: 56,
    fatG: 15,
    fiberG: 7.2,
    prepInstructions: 'Marinate chicken breast in yogurt, turmeric, and garam masala; grill and serve with cumin brown rice and dal.',
    ingredients: ['Chicken breast', 'Brown rice', 'Toor dal', 'Yogurt', 'Garam masala'],
    dietTypes: ['non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: true,
  },
  {
    id: 'ln-quinoa-chickpea-bowl',
    slotKey: 'lunch',
    slotLabel: SLOT_LABELS.lunch,
    name: 'Mediterranean Quinoa, Chickpea & Avocado Bowl',
    portionSize: '360g bowl',
    calories: 525,
    proteinG: 22,
    carbsG: 64,
    fatG: 20,
    fiberG: 13.0,
    prepInstructions: 'Combine cooked quinoa, roasted spiced chickpeas, broccoli, avocado, and tahini-lemon dressing.',
    ingredients: ['Quinoa', 'Chickpeas', 'Avocado', 'Broccoli', 'Tahini'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain', 'weight_gain'],
    isIndian: false,
  },
  {
    id: 'ln-gain-chicken-pasta',
    slotKey: 'lunch',
    slotLabel: SLOT_LABELS.lunch,
    name: 'High-Protein Chicken & Pesto Whole-Wheat Pasta',
    portionSize: '180g chicken + 120g cooked pasta + veggies',
    calories: 690,
    proteinG: 50,
    carbsG: 68,
    fatG: 24,
    fiberG: 8.5,
    prepInstructions: 'Toss grilled chicken strips and roasted bell peppers with whole-wheat penne and basil walnut pesto.',
    ingredients: ['Chicken breast', 'Whole wheat pasta', 'Basil pesto', 'Bell peppers', 'Walnuts'],
    dietTypes: ['non_vegetarian'],
    goals: ['weight_gain', 'muscle_building'],
    isIndian: false,
  },

  // EVENING SNACK
  {
    id: 'es-makhana-tea',
    slotKey: 'evening_snack',
    slotLabel: SLOT_LABELS.evening_snack,
    name: 'Ghee-Roasted Makhana & Herbal Tea',
    portionSize: '35g makhana + 1 cup tea',
    calories: 145,
    proteinG: 4,
    carbsG: 23,
    fatG: 4,
    fiberG: 2.5,
    prepInstructions: 'Dry roast fox nuts slowly for 6 minutes with 1/2 tsp ghee, black pepper, and rock salt.',
    ingredients: ['Makhana (fox nuts)', 'Black pepper', 'Herbal tea'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain'],
    isIndian: true,
  },
  {
    id: 'es-gain-banana-shake',
    slotKey: 'evening_snack',
    slotLabel: SLOT_LABELS.evening_snack,
    name: 'Post-Workout Banana, Oats & Almond Recovery Shake',
    portionSize: '400ml smoothie',
    calories: 440,
    proteinG: 24,
    carbsG: 58,
    fatG: 13,
    fiberG: 6.5,
    prepInstructions: 'Blend 1 ripe banana, 30g oats, 1 tbsp almond butter, and soy/dairy milk or protein scoop.',
    ingredients: ['Banana', 'Rolled oats', 'Almond butter', 'Soy milk or dairy milk'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_gain', 'muscle_building'],
    isIndian: false,
  },
  {
    id: 'es-paneer-tikka-skewers',
    slotKey: 'evening_snack',
    slotLabel: SLOT_LABELS.evening_snack,
    name: 'Air-Fried Tandoori Paneer & Bell Pepper Skewers',
    portionSize: '120g paneer + veggies',
    calories: 240,
    proteinG: 18,
    carbsG: 8,
    fatG: 15,
    fiberG: 2.5,
    prepInstructions: 'Coat paneer cubes and capsicum in spiced hung curd; roast or air-fry at 190°C for 10 minutes.',
    ingredients: ['Low-fat paneer', 'Bell peppers', 'Hung curd', 'Turmeric'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'es-egg-whites-salad',
    slotKey: 'evening_snack',
    slotLabel: SLOT_LABELS.evening_snack,
    name: '4 Egg Whites & Roasted Sweet Potato Cubes',
    portionSize: '4 egg whites + 120g sweet potato',
    calories: 210,
    proteinG: 17,
    carbsG: 28,
    fatG: 1.5,
    fiberG: 4.0,
    prepInstructions: 'Season boiled egg whites with chaat masala and pair with air-fried sweet potato cubes.',
    ingredients: ['Eggs', 'Sweet potato', 'Chaat masala'],
    dietTypes: ['eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },

  // DINNER
  {
    id: 'dn-tofu-stirfry-quinoa',
    slotKey: 'dinner',
    slotLabel: SLOT_LABELS.dinner,
    name: 'Garlic Ginger Tofu Stir-Fry & Quinoa',
    portionSize: '160g tofu + 150g cooked quinoa + greens',
    calories: 430,
    proteinG: 26,
    carbsG: 45,
    fatG: 15,
    fiberG: 8.0,
    prepInstructions: 'Crisp firm tofu cubes in sesame oil with broccoli, bell peppers, ginger, and light tamari over quinoa.',
    ingredients: ['Firm tofu', 'Quinoa', 'Broccoli', 'Bell peppers', 'Sesame oil'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: false,
  },
  {
    id: 'dn-khichdi-paneer',
    slotKey: 'dinner',
    slotLabel: SLOT_LABELS.dinner,
    name: 'Moong Dal Vegetable Khichdi & Grilled Paneer',
    portionSize: '260g khichdi + 80g paneer',
    calories: 455,
    proteinG: 25,
    carbsG: 56,
    fatG: 14,
    fiberG: 7.8,
    prepInstructions: 'Pressure cook split yellow moong dal and rice with carrots and peas; top with seared paneer cubes.',
    ingredients: ['Yellow moong dal', 'Rice', 'Low-fat paneer', 'Carrots', 'Green peas'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: true,
  },
  {
    id: 'dn-grilled-fish-veggies',
    slotKey: 'dinner',
    slotLabel: SLOT_LABELS.dinner,
    name: 'Herb-Crusted Baked Salmon / Fish with Sweet Potato',
    portionSize: '170g fish + 150g sweet potato + asparagus',
    calories: 495,
    proteinG: 39,
    carbsG: 34,
    fatG: 22,
    fiberG: 6.0,
    prepInstructions: 'Brush fish fillet with olive oil, garlic, and lemon; bake at 200°C for 14 minutes alongside sweet potato wedges.',
    ingredients: ['Salmon or white fish', 'Sweet potato', 'Broccoli or asparagus', 'Olive oil', 'Lemon'],
    dietTypes: ['non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: false,
  },
  {
    id: 'dn-egg-curry-roti',
    slotKey: 'dinner',
    slotLabel: SLOT_LABELS.dinner,
    name: 'Homestyle 2-Egg Curry & 2 Phulkas + Stir-Fried Beans',
    portionSize: '2 eggs curry + 2 whole wheat phulkas',
    calories: 445,
    proteinG: 21,
    carbsG: 52,
    fatG: 16,
    fiberG: 8.2,
    prepInstructions: 'Simmer boiled eggs in light tomato-onion gravy; serve with 2 dry whole wheat phulkas and green beans.',
    ingredients: ['Eggs', 'Whole wheat flour', 'Tomato', 'Onion', 'Green beans'],
    dietTypes: ['eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain', 'weight_gain'],
    isIndian: true,
  },
  {
    id: 'dn-soya-roti-vegan',
    slotKey: 'dinner',
    slotLabel: SLOT_LABELS.dinner,
    name: 'Spiced Soya Chunks Curry & 2 Jowar Rotis',
    portionSize: '180g curry + 2 jowar rotis + salad',
    calories: 435,
    proteinG: 28,
    carbsG: 58,
    fatG: 9,
    fiberG: 10.5,
    prepInstructions: 'Simmer hydrated soya chunks in ginger-tomato gravy; pair with sorghum (jowar) flatbreads.',
    ingredients: ['Soya chunks', 'Jowar flour', 'Tomato', 'Ginger', 'Coriander'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'muscle_building', 'maintain'],
    isIndian: true,
  },

  // OPTIONAL BEDTIME SNACK
  {
    id: 'bt-chamomile-seeds',
    slotKey: 'bedtime_snack',
    slotLabel: SLOT_LABELS.bedtime_snack,
    name: 'Chamomile Tea & 1 tbsp Pumpkin Seeds',
    portionSize: '1 mug + 12g pumpkin seeds',
    calories: 75,
    proteinG: 4,
    carbsG: 2,
    fatG: 5.5,
    fiberG: 1.0,
    prepInstructions: 'Steep caffeine-free chamomile tea for calming sleep support; pair with magnesium-rich pumpkin seeds.',
    ingredients: ['Chamomile tea', 'Pumpkin seeds'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_loss', 'maintain', 'muscle_building'],
    isIndian: false,
  },
  {
    id: 'bt-haldi-milk',
    slotKey: 'bedtime_snack',
    slotLabel: SLOT_LABELS.bedtime_snack,
    name: 'Warm Turmeric (Haldi) Milk / Almond Milk',
    portionSize: '200ml warm milk',
    calories: 130,
    proteinG: 7,
    carbsG: 11,
    fatG: 6,
    fiberG: 0.5,
    prepInstructions: 'Warm dairy or fortified almond milk with a pinch of turmeric, cardamom, and black pepper.',
    ingredients: ['Dairy or almond milk', 'Turmeric', 'Cardamom'],
    dietTypes: ['vegetarian', 'vegan', 'eggetarian', 'non_vegetarian'],
    goals: ['weight_gain', 'muscle_building', 'maintain'],
    isIndian: true,
  },
  {
    id: 'bt-casein-yogurt',
    slotKey: 'bedtime_snack',
    slotLabel: SLOT_LABELS.bedtime_snack,
    name: 'Slow-Digesting Greek Yogurt & Cinnamon',
    portionSize: '120g bowl',
    calories: 95,
    proteinG: 12,
    carbsG: 5,
    fatG: 2,
    fiberG: 0,
    prepInstructions: 'Top plain Greek yogurt with cinnamon for overnight amino acid recovery.',
    ingredients: ['Greek yogurt', 'Cinnamon'],
    dietTypes: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    goals: ['muscle_building', 'weight_gain', 'weight_loss'],
    isIndian: false,
  },
];

const SLOT_ORDER: PlanSlotKey[] = [
  'early_morning',
  'breakfast',
  'mid_morning',
  'lunch',
  'evening_snack',
  'dinner',
  'bedtime_snack',
];

function isAllergySafe(template: MealTemplate, allergiesText: string): boolean {
  const cleaned = allergiesText
    .toLowerCase()
    .split(/[,;/\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  if (cleaned.length === 0) return true;

  const haystack = `${template.name} ${template.ingredients.join(' ')}`.toLowerCase();
  for (const term of cleaned) {
    if (term === 'dairy' || term === 'lactose' || term === 'milk') {
      if (/paneer|yogurt|curd|milk|chaas|ghee/.test(haystack)) return false;
    } else if (term === 'nuts' || term === 'peanut' || term === 'peanuts') {
      if (/almond|walnut|peanut|pesto/.test(haystack)) return false;
    } else if (term === 'gluten' || term === 'wheat') {
      if (/roti|phulka|toast|bread|pasta|wheat/.test(haystack)) return false;
    } else if (haystack.includes(term)) {
      return false;
    }
  }
  return true;
}

function getPoolForSlot(
  slotKey: PlanSlotKey,
  preference: FoodPreference,
  goal: FitnessGoal,
  allergies: string,
  preferIndian: boolean
): MealTemplate[] {
  const bySlot = MEAL_TEMPLATES.filter((m) => m.slotKey === slotKey);
  const dietSafe = bySlot.filter((m) => m.dietTypes.includes(preference) && isAllergySafe(m, allergies));
  const pool = dietSafe.length > 0 ? dietSafe : bySlot.filter((m) => m.dietTypes.includes(preference));
  const fallbackPool = pool.length > 0 ? pool : bySlot;

  // Sort so goal-aligned and preferred regional options come first
  return [...fallbackPool].sort((a, b) => {
    const aGoal = a.goals.includes(goal) ? 2 : 0;
    const bGoal = b.goals.includes(goal) ? 2 : 0;
    const aReg = preferIndian && a.isIndian ? 1 : !preferIndian && !a.isIndian ? 1 : 0;
    const bReg = preferIndian && b.isIndian ? 1 : !preferIndian && !b.isIndian ? 1 : 0;
    return bGoal + bReg - (aGoal + aReg);
  });
}

function scaleMealToTarget(template: MealTemplate, scale: number): PlannedMeal {
  const clampedScale = Math.min(1.35, Math.max(0.75, scale));
  return {
    id: template.id,
    slotKey: template.slotKey,
    slotLabel: template.slotLabel,
    name: template.name,
    portionSize:
      clampedScale > 1.12
        ? `${template.portionSize} (1.2x portion)`
        : clampedScale < 0.88
        ? `${template.portionSize} (0.85x portion)`
        : template.portionSize,
    calories: Math.round(template.calories * clampedScale),
    proteinG: Math.round(template.proteinG * clampedScale),
    carbsG: Math.round(template.carbsG * clampedScale),
    fatG: Math.round(template.fatG * clampedScale),
    fiberG: Math.round(template.fiberG * clampedScale * 10) / 10,
    prepInstructions: template.prepInstructions,
    ingredients: template.ingredients,
    dietType: template.dietTypes[0],
    isIndian: template.isIndian,
  };
}

export function generateMonthlyMealPlan(
  profile: UserProfile,
  options: {
    preferIndian?: boolean;
    replacements?: Record<string, string>;
  } = {}
): MealPlanDay[] {
  const targets = calculateNutritionTargets(profile);
  const preferIndian = options.preferIndian ?? true;
  const replacements = options.replacements ?? {};
  const days: MealPlanDay[] = [];

  for (let day = 1; day <= 30; day++) {
    const rawMeals: MealTemplate[] = SLOT_ORDER.map((slotKey, slotIdx) => {
      const customId = replacements[`${day}:${slotKey}`];
      if (customId) {
        const found = MEAL_TEMPLATES.find((m) => m.id === customId);
        if (found) return found;
      }
      const pool = getPoolForSlot(
        slotKey,
        profile.foodPreference,
        profile.fitnessGoal,
        profile.allergies || '',
        preferIndian
      );
      const index = (day - 1 + slotIdx) % pool.length;
      return pool[index];
    });

    const baseCalories = rawMeals.reduce((acc, m) => acc + m.calories, 0);
    const scale = baseCalories > 0 ? targets.targetCalories / baseCalories : 1;
    const meals = rawMeals.map((t) => scaleMealToTarget(t, scale));

    days.push({
      dayNumber: day,
      meals,
      totalCalories: meals.reduce((a, m) => a + m.calories, 0),
      totalProteinG: meals.reduce((a, m) => a + m.proteinG, 0),
      totalCarbsG: meals.reduce((a, m) => a + m.carbsG, 0),
      totalFatG: meals.reduce((a, m) => a + m.fatG, 0),
    });
  }

  return days;
}

export function getMealAlternatives(
  slotKey: PlanSlotKey,
  profile: UserProfile,
  currentMealId: string
): PlannedMeal[] {
  const pool = getPoolForSlot(
    slotKey,
    profile.foodPreference,
    profile.fitnessGoal,
    profile.allergies || '',
    true
  );
  // Also include alternate preference options if pool is small (e.g. showing veg & non-veg options)
  const slotTemplates = MEAL_TEMPLATES.filter((m) => m.slotKey === slotKey && m.id !== currentMealId);
  const combined = [...pool.filter((m) => m.id !== currentMealId)];
  for (const item of slotTemplates) {
    if (!combined.some((c) => c.id === item.id) && isAllergySafe(item, profile.allergies || '')) {
      combined.push(item);
    }
  }
  return combined.map((t) => scaleMealToTarget(t, 1));
}

export interface GroceryItem {
  ingredient: string;
  occurrences: number;
  category: 'Produce & Herbs' | 'Proteins & Dairy' | 'Grains & Legumes' | 'Pantry & Healthy Fats';
}

function categorizeIngredient(name: string): GroceryItem['category'] {
  const lower = name.toLowerCase();
  if (/spinach|cucumber|tomato|onion|lemon|ginger|carrot|broccoli|avocado|berries|apple|banana|orange|mint|coriander|asparagus|pepper|peas|sweet potato|green beans|curry leaves/.test(lower)) {
    return 'Produce & Herbs';
  }
  if (/paneer|tofu|egg|chicken|salmon|fish|yogurt|curd|milk|soya|chaas/.test(lower)) {
    return 'Proteins & Dairy';
  }
  if (/oats|dal|rice|quinoa|flour|bread|pasta|rajma|chickpea|chana|makhana|sprout|besan|ragi/.test(lower)) {
    return 'Grains & Legumes';
  }
  return 'Pantry & Healthy Fats';
}

export function buildGroceryList(days: MealPlanDay[], startDay = 1, endDay = 7): GroceryItem[] {
  const counts = new Map<string, number>();
  for (const day of days) {
    if (day.dayNumber < startDay || day.dayNumber > endDay) continue;
    for (const meal of day.meals) {
      for (const ing of meal.ingredients) {
        counts.set(ing, (counts.get(ing) ?? 0) + 1);
      }
    }
  }

  return Array.from(counts.entries())
    .map(([ingredient, occurrences]) => ({
      ingredient,
      occurrences,
      category: categorizeIngredient(ingredient),
    }))
    .sort((a, b) => a.category.localeCompare(b.category) || b.occurrences - a.occurrences);
}
