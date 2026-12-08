import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Camera,
  Heart,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FOOD_DATABASE } from '../data/foods';
import type {
  CalculatedTargets,
  FavoriteMeal,
  FoodEntry,
  FoodItem,
  MealType,
} from '../types';

interface FoodTrackerViewProps {
  todayStr: string;
  targets: CalculatedTargets;
  foodLogs: FoodEntry[];
  favorites: FavoriteMeal[];
  authToken: string | null;
  onAddFood: (entry: Omit<FoodEntry, 'id' | 'uid'>) => Promise<void> | void;
  onDeleteFood: (id: string) => Promise<void> | void;
  onToggleFavorite: (item: Omit<FavoriteMeal, 'id' | 'uid'>) => Promise<void> | void;
}

const MEAL_TYPES: Array<{ id: MealType; label: string }> = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export const FoodTrackerView: React.FC<FoodTrackerViewProps> = ({
  todayStr,
  targets,
  foodLogs,
  favorites,
  authToken,
  onAddFood,
  onDeleteFood,
  onToggleFavorite,
}) => {
  const [selectedMeal, setSelectedMeal] = useState<MealType>('breakfast');
  const [searchQuery, setSearchQuery] = useState('');
  const [quantityById, setQuantityById] = useState<Record<string, number>>({});
  const [activePanel, setActivePanel] = useState<'search' | 'custom' | 'ai' | 'barcode' | 'favorites'>('search');

  // Custom entry state
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('1 serving');
  const [customCal, setCustomCal] = useState(250);
  const [customPro, setCustomPro] = useState(15);
  const [customCarb, setCustomCarb] = useState(30);
  const [customFat, setCustomFat] = useState(8);
  const [customFiber, setCustomFiber] = useState(4);

  // Barcode state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeError, setBarcodeError] = useState('');
  const [barcodeItem, setBarcodeItem] = useState<Omit<FoodItem, 'id' | 'dietaryTags'> | null>(null);

  // AI Photo identification state
  const [aiNote, setAiNote] = useState('');
  const [aiPreviewUrl, setAiPreviewUrl] = useState<string | null>(null);
  const [aiBase64, setAiBase64] = useState<string | null>(null);
  const [aiMime, setAiMime] = useState<string>('image/jpeg');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiDetected, setAiDetected] = useState<
    Array<{
      name: string;
      servingSize: string;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      fiberG: number;
      confidenceNote?: string;
    }>
  >([]);

  const todayFoods = useMemo(() => foodLogs.filter((f) => f.date === todayStr), [foodLogs, todayStr]);

  const totals = useMemo(() => {
    return todayFoods.reduce(
      (acc, f) => ({
        calories: acc.calories + f.calories,
        proteinG: acc.proteinG + f.proteinG,
        carbsG: acc.carbsG + f.carbsG,
        fatG: acc.fatG + f.fatG,
        fiberG: acc.fiberG + f.fiberG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
    );
  }, [todayFoods]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FOOD_DATABASE;
    return FOOD_DATABASE.filter(
      (item) => item.name.toLowerCase().includes(q) || item.servingSize.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleAddCatalogFood = async (item: FoodItem) => {
    const qty = Math.max(0.25, quantityById[item.id] ?? 1);
    await onAddFood({
      date: todayStr,
      mealType: selectedMeal,
      name: item.name,
      servingSize: item.servingSize,
      quantity: qty,
      calories: Math.round(item.calories * qty),
      proteinG: Math.round(item.proteinG * qty * 10) / 10,
      carbsG: Math.round(item.carbsG * qty * 10) / 10,
      fatG: Math.round(item.fatG * qty * 10) / 10,
      fiberG: Math.round(item.fiberG * qty * 10) / 10,
      isEstimated: true,
    });
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    await onAddFood({
      date: todayStr,
      mealType: selectedMeal,
      name: customName.trim(),
      servingSize: customServing.trim() || '1 serving',
      quantity: 1,
      calories: Math.max(0, customCal),
      proteinG: Math.max(0, customPro),
      carbsG: Math.max(0, customCarb),
      fatG: Math.max(0, customFat),
      fiberG: Math.max(0, customFiber),
      isEstimated: false,
    });
    setCustomName('');
  };

  const handleBarcodeLookup = async (codeOverride?: string) => {
    const code = (codeOverride ?? barcodeInput).trim();
    if (!/^\d{8,14}$/.test(code)) {
      setBarcodeError('Enter an 8 to 14 digit numeric barcode.');
      return;
    }
    setBarcodeInput(code);
    setBarcodeLoading(true);
    setBarcodeError('');
    setBarcodeItem(null);
    try {
      const res = await fetch(`/api/nutrition/barcode/${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Product not found');
      setBarcodeItem(data.item);
    } catch (err: any) {
      setBarcodeError(err?.message || 'Barcode lookup failed.');
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setAiPreviewUrl(dataUrl);
      const commaIdx = dataUrl.indexOf(',');
      setAiBase64(commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzePhoto = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/ai/analyze-food', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          imageBase64: aiBase64,
          mimeType: aiMime,
          description: aiNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setAiDetected(Array.isArray(data.items) ? data.items : []);
    } catch (err: any) {
      setAiError(err?.message || 'Could not analyze food photo.');
    } finally {
      setAiLoading(false);
    }
  };

  const remaining = Math.round(targets.targetCalories - totals.calories);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Food & Calorie Diary
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Log meals across breakfast, lunch, dinner, and snacks. Nutrition values from catalog or AI analysis are estimates and can be manually corrected.
        </p>
      </div>

      {/* Daily Calorie & Macro Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Consumed</div>
          <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {Math.round(totals.calories)} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Daily Target</div>
          <div className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {targets.targetCalories} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Remaining</div>
          <div
            className={`font-mono text-xl font-bold tabular-nums mt-1 ${
              remaining >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
            }`}
          >
            {remaining} kcal
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Protein</div>
          <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {Math.round(totals.proteinG)} / {targets.proteinG}g
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Carbs</div>
          <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {Math.round(totals.carbsG)} / {targets.carbsG}g
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Fat · Fiber</div>
          <div className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {Math.round(totals.fatG)}g · {Math.round(totals.fiberG)}g
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Add Food Tools */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
              {MEAL_TYPES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMeal(m.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedMeal === m.id
                      ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'search', label: 'Search' },
                  { id: 'custom', label: 'Custom' },
                  { id: 'ai', label: 'AI Photo' },
                  { id: 'barcode', label: 'Barcode' },
                  { id: 'favorites', label: `Favorites (${favorites.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePanel(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePanel === tab.id
                      ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activePanel === 'search' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search foods (e.g., Paneer, Oats, Chicken, Idli, Salmon)..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                {filteredCatalog.map((item) => {
                  const qty = quantityById[item.id] ?? 1;
                  const isFav = favorites.some((f) => f.name === item.name);
                  return (
                    <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                          {item.servingSize} · {item.calories} kcal · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g · Fib {item.fiberG}g
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          aria-label={`Quantity for ${item.name}`}
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="10"
                          value={qty}
                          onChange={(e) =>
                            setQuantityById((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))
                          }
                          className="w-16 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1.5 font-mono text-xs text-center"
                        />
                        <button
                          type="button"
                          aria-label={`Save ${item.name} to favorites`}
                          onClick={() =>
                            onToggleFavorite({
                              name: item.name,
                              servingSize: item.servingSize,
                              calories: item.calories,
                              proteinG: item.proteinG,
                              carbsG: item.carbsG,
                              fatG: item.fatG,
                              fiberG: item.fiberG,
                            })
                          }
                          className={`p-2 rounded-lg border border-slate-200 dark:border-slate-700 ${
                            isFav ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddCatalogFood(item)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activePanel === 'custom' && (
            <form onSubmit={handleAddCustom} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="custom-food-name" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Food Name
                  </label>
                  <input
                    id="custom-food-name"
                    type="text"
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., Homemade Chicken Salad"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="custom-serving" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Serving Size
                  </label>
                  <input
                    id="custom-serving"
                    type="text"
                    value={customServing}
                    onChange={(e) => setCustomServing(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="custom-cal" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Calories (kcal)
                  </label>
                  <input
                    id="custom-cal"
                    type="number"
                    min={0}
                    value={customCal}
                    onChange={(e) => setCustomCal(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-pro" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Protein (g)
                  </label>
                  <input
                    id="custom-pro"
                    type="number"
                    step="0.5"
                    min={0}
                    value={customPro}
                    onChange={(e) => setCustomPro(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-carb" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Carbs (g)
                  </label>
                  <input
                    id="custom-carb"
                    type="number"
                    step="0.5"
                    min={0}
                    value={customCarb}
                    onChange={(e) => setCustomCarb(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-fat" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Fat (g)
                  </label>
                  <input
                    id="custom-fat"
                    type="number"
                    step="0.5"
                    min={0}
                    value={customFat}
                    onChange={(e) => setCustomFat(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-fiber" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Fiber (g)
                  </label>
                  <input
                    id="custom-fiber"
                    type="number"
                    step="0.5"
                    min={0}
                    value={customFiber}
                    onChange={(e) => setCustomFiber(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold"
              >
                Log Custom Food to {selectedMeal}
              </button>
            </form>
          )}

          {activePanel === 'ai' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-white">
                  <Camera className="w-4 h-4 text-emerald-500" />
                  <span>Upload Food Photo or Describe Your Plate</span>
                </div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-slate-200 dark:file:bg-slate-800 file:text-slate-800 dark:file:text-slate-200"
                />
                {aiPreviewUrl && (
                  <img
                    src={aiPreviewUrl}
                    alt="Uploaded meal preview"
                    className="w-40 h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                  />
                )}
                <input
                  type="text"
                  value={aiNote}
                  onChange={(e) => setAiNote(e.target.value)}
                  placeholder="Optional note (e.g., 2 rotis, 1 bowl dal, 100g grilled paneer)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleAnalyzePhoto}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Identifying Food...' : 'Analyze with AI'}
                </button>
              </div>

              {aiError && (
                <div className="text-xs text-red-600 dark:text-red-400">{aiError}</div>
              )}

              {aiDetected.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Estimated results (review before logging):
                  </div>
                  {aiDetected.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {item.servingSize} · {item.calories} kcal · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAddFood({
                            date: todayStr,
                            mealType: selectedMeal,
                            name: item.name,
                            servingSize: item.servingSize,
                            quantity: 1,
                            calories: Math.round(item.calories),
                            proteinG: item.proteinG,
                            carbsG: item.carbsG,
                            fatG: item.fatG,
                            fiberG: item.fiberG,
                            isEstimated: true,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-semibold"
                      >
                        Log
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activePanel === 'barcode' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    placeholder="Enter 8-14 digit barcode (e.g., 8901491101837)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm font-mono"
                  />
                </div>
                <button
                  type="button"
                  disabled={barcodeLoading}
                  onClick={() => handleBarcodeLookup()}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold whitespace-nowrap"
                >
                  {barcodeLoading ? 'Looking up...' : 'Lookup'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 py-1">Quick test codes:</span>
                {[
                  { code: '8901491101837', label: 'Rolled Oats' },
                  { code: '8901058851234', label: 'Greek Yogurt' },
                  { code: '0049000028904', label: 'Peanut Butter' },
                ].map((sample) => (
                  <button
                    key={sample.code}
                    type="button"
                    onClick={() => handleBarcodeLookup(sample.code)}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              {barcodeError && <div className="text-xs text-red-600 dark:text-red-400">{barcodeError}</div>}

              {barcodeItem && (
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">{barcodeItem.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {barcodeItem.servingSize} · {barcodeItem.calories} kcal · P {barcodeItem.proteinG}g · C {barcodeItem.carbsG}g · F {barcodeItem.fatG}g
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAddFood({
                        date: todayStr,
                        mealType: selectedMeal,
                        ...barcodeItem,
                        quantity: 1,
                        isEstimated: true,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-semibold"
                  >
                    Log Item
                  </button>
                </div>
              )}
            </div>
          )}

          {activePanel === 'favorites' && (
            <div className="space-y-2">
              {favorites.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  No favorite meals saved yet. Tap the heart icon on any food item to save it here.
                </p>
              ) : (
                favorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{fav.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                        {fav.servingSize} · {fav.calories} kcal · P {fav.proteinG}g
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAddFood({
                          date: todayStr,
                          mealType: selectedMeal,
                          name: fav.name,
                          servingSize: fav.servingSize,
                          quantity: 1,
                          calories: fav.calories,
                          proteinG: fav.proteinG,
                          carbsG: fav.carbsG,
                          fatG: fav.fatG,
                          fiberG: fav.fiberG,
                          isEstimated: true,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 text-xs font-semibold"
                    >
                      Quick Log
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Today's Food Diary */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Today&apos;s Logged Meals
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {todayFoods.length} entries
            </span>
          </div>

          {MEAL_TYPES.map((group) => {
            const items = todayFoods.filter((f) => f.mealType === group.id);
            const groupKcal = Math.round(items.reduce((a, b) => a + b.calories, 0));
            return (
              <div key={group.id} className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800 first:border-t-0 first:pt-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{group.label}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {groupKcal} kcal
                  </span>
                </div>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500">No items logged for {group.label.toLowerCase()}.</p>
                ) : (
                  <div className="space-y-2">
                    {items.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {entry.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            {entry.calories} kcal · P {entry.proteinG}g · C {entry.carbsG}g · F {entry.fatG}g
                            {entry.isEstimated ? ' · Est.' : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${entry.name}`}
                          onClick={() => onDeleteFood(entry.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
