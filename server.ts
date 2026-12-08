import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!getApps().length && firebaseConfig?.projectId) {
  initializeApp({ projectId: firebaseConfig.projectId });
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractApiError(err: any, fallbackMessage: string): { status: number; message: string } {
  const raw = typeof err?.message === 'string' ? err.message : '';
  try {
    const parsed = JSON.parse(raw);
    const code = Number(parsed?.error?.code || err?.status || 500);
    const msg = typeof parsed?.error?.message === 'string' ? parsed.error.message : fallbackMessage;
    const status = code >= 400 && code <= 599 ? code : 500;
    return { status, message: msg };
  } catch {
    const status = Number(err?.status) >= 400 && Number(err?.status) <= 599 ? Number(err.status) : 500;
    return { status, message: raw || fallbackMessage };
  }
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: any;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const raw = typeof err?.message === 'string' ? err.message : '';
      const isTransient =
        err?.status === 503 ||
        err?.status === 429 ||
        raw.includes('503') ||
        raw.includes('UNAVAILABLE') ||
        raw.includes('high demand');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

async function verifyOptionalAuth(req: Request): Promise<string | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const decoded = await getAuth().verifyIdToken(token);
    return decoded.uid;
  } catch {
    return null;
  }
}

const DEMO_BARCODES: Record<string, {
  name: string;
  servingSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}> = {
  '8901491101837': {
    name: 'Rolled Oats Classic',
    servingSize: '40g dry (1/2 cup)',
    calories: 152,
    proteinG: 5.2,
    carbsG: 27,
    fatG: 2.8,
    fiberG: 4.0,
  },
  '8901058851234': {
    name: 'Unsweetened Greek Yogurt',
    servingSize: '150g cup',
    calories: 92,
    proteinG: 15.0,
    carbsG: 5.4,
    fatG: 0.7,
    fiberG: 0,
  },
  '0049000028904': {
    name: 'Roasted Peanut Butter (Natural)',
    servingSize: '32g (2 tbsp)',
    calories: 190,
    proteinG: 8.0,
    carbsG: 6.0,
    fatG: 16.0,
    fiberG: 3.0,
  },
};

const app = express();
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'fitlife-ai' });
});

app.post('/api/ai/coach', async (req: Request, res: Response) => {
  try {
    await verifyOptionalAuth(req);
    const { message, history, profile, todaySummary } = req.body ?? {};

    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Please provide a valid question under 2000 characters.' });
    }

    const ai = getGenAIClient();
    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((m) => m && typeof m.role === 'string' && typeof m.text === 'string')
          .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text.slice(0, 800)}`)
          .join('\n')
      : '';

    const systemInstruction = `You are FitLife Coach, an encouraging, evidence-informed personal fitness and nutrition coach inside FitLife AI.
Rules:
1. Ground every answer in the user's saved profile and today's live tracking numbers provided below.
2. Give practical, specific, actionable advice on workouts, exercise form, meal alternatives (including Indian and global options when relevant), hydration, recovery, and sustainable habits.
3. Never diagnose medical conditions, never prescribe medication, and never promise extreme or guaranteed 30-day weight changes. Recommend consulting a physician or registered dietitian for medical conditions, pregnancy, or eating-disorder history.
4. Keep responses concise, structured with short clear paragraphs or bullet points, and easy to act on today.`;

    const prompt = `User Profile:
${JSON.stringify(profile ?? {}, null, 2)}

Today's Live Tracking Summary:
${JSON.stringify(todaySummary ?? {}, null, 2)}

${safeHistory ? `Recent Conversation:\n${safeHistory}\n` : ''}
User Question: ${message.trim()}`;

    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    const reply = response.text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'Coach could not generate a response right now.' });
    }
    return res.json({ reply });
  } catch (err: any) {
    const { status, message } = extractApiError(err, 'Failed to reach AI Fitness Coach.');
    console.error('AI Coach error:', message);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/ai/analyze-food', async (req: Request, res: Response) => {
  try {
    await verifyOptionalAuth(req);
    const { imageBase64, mimeType, description } = req.body ?? {};

    if ((!imageBase64 || typeof imageBase64 !== 'string') && (!description || typeof description !== 'string')) {
      return res.status(400).json({ error: 'Provide a food image or description to analyze.' });
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const safeMime = typeof mimeType === 'string' && allowedMimes.includes(mimeType) ? mimeType : 'image/jpeg';

    const ai = getGenAIClient();
    const parts: any[] = [];

    if (typeof imageBase64 === 'string' && imageBase64.length > 0) {
      if (imageBase64.length > 7_000_000) {
        return res.status(400).json({ error: 'Image is too large. Please upload an image under 5MB.' });
      }
      parts.push({
        inlineData: {
          mimeType: safeMime,
          data: imageBase64,
        },
      });
    }

    parts.push({
      text: `Identify the food items and estimate nutrition per standard serving. ${description ? `User note: ${String(description).slice(0, 300)}` : ''} Return clear estimated nutrition values so the user can review and adjust them before logging.`,
    });

    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    servingSize: { type: Type.STRING },
                    calories: { type: Type.NUMBER },
                    proteinG: { type: Type.NUMBER },
                    carbsG: { type: Type.NUMBER },
                    fatG: { type: Type.NUMBER },
                    fiberG: { type: Type.NUMBER },
                    confidenceNote: { type: Type.STRING },
                  },
                  required: ['name', 'servingSize', 'calories', 'proteinG', 'carbsG', 'fatG', 'fiberG'],
                },
              },
            },
            required: ['items'],
          },
        },
      })
    );

    const raw = (response.text ?? '{}').trim();
    const parsed = JSON.parse(raw);
    return res.json({ items: Array.isArray(parsed.items) ? parsed.items : [] });
  } catch (err: any) {
    const { status, message } = extractApiError(err, 'Failed to analyze food.');
    console.error('Food analysis error:', message);
    return res.status(status).json({ error: message });
  }
});

app.post('/api/ai/workout-plan', async (req: Request, res: Response) => {
  try {
    await verifyOptionalAuth(req);
    const { profile, recentFeedback } = req.body ?? {};
    const ai = getGenAIClient();

    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate an adaptive 7-day workout schedule tailored to this user profile and recent workout feedback.
Profile: ${JSON.stringify(profile ?? {})}
Recent Feedback: ${JSON.stringify(recentFeedback ?? [])}
Include warm-up, 3-5 main exercises with sets/reps/rest, cooldown, and active rest days matching workoutDaysPerWeek.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planSummary: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayLabel: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    isRestDay: { type: Type.BOOLEAN },
                    durationMin: { type: Type.NUMBER },
                    warmup: { type: Type.STRING },
                    cooldown: { type: Type.STRING },
                    exercises: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          sets: { type: Type.NUMBER },
                          reps: { type: Type.STRING },
                          restSec: { type: Type.NUMBER },
                        },
                        required: ['name', 'sets', 'reps', 'restSec'],
                      },
                    },
                  },
                  required: ['dayLabel', 'focus', 'isRestDay', 'durationMin', 'warmup', 'cooldown', 'exercises'],
                },
              },
            },
            required: ['planSummary', 'days'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err: any) {
    const { status, message } = extractApiError(err, 'Failed to generate adaptive workout plan.');
    console.error('AI workout plan error:', message);
    return res.status(status).json({ error: message });
  }
});

app.get('/api/nutrition/barcode/:code', async (req: Request, res: Response) => {
  const code = String(req.params.code || '').trim();
  if (!/^\d{8,14}$/.test(code)) {
    return res.status(400).json({ error: 'Barcode must be 8 to 14 digits.' });
  }

  if (DEMO_BARCODES[code]) {
    return res.json({ source: 'catalog', item: DEMO_BARCODES[code] });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const upstream = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FitLifeAI/1.0' },
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      return res.status(404).json({ error: 'Product not found for this barcode.' });
    }

    const data: any = await upstream.json();
    if (data?.status !== 1 || !data?.product) {
      return res.status(404).json({ error: 'Product not found in nutrition database.' });
    }

    const p = data.product;
    const n = p.nutriments || {};
    const kcal100 = Number(n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0);
    const pro100 = Number(n.proteins_100g ?? 0);
    const carb100 = Number(n.carbohydrates_100g ?? 0);
    const fat100 = Number(n.fat_100g ?? 0);
    const fiber100 = Number(n.fiber_100g ?? 0);

    return res.json({
      source: 'openfoodfacts',
      item: {
        name: p.product_name || `Product ${code}`,
        servingSize: p.serving_size || '100g',
        calories: Math.round(kcal100),
        proteinG: Math.round(pro100 * 10) / 10,
        carbsG: Math.round(carb100 * 10) / 10,
        fatG: Math.round(fat100 * 10) / 10,
        fiberG: Math.round(fiber100 * 10) / 10,
      },
    });
  } catch {
    return res.status(404).json({ error: 'Could not look up barcode right now. Enter custom values instead.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FitLife AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
