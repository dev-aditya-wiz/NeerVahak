/**
 * NeerVahak - "Neer" Hybrid Offline-First AI Engine
 * - Online Mode: Gemini 2.5 Flash REST API (text chat + structured Vision JSON)
 * - Offline Mode: Fast zero-network local intent engine across all 7 coastal languages
 * - Quick Weight Guesser: Deterministic 4-question offline kg estimator
 */

import type { BoatSpec, LoadItem, LoadState, PhysicsResult } from '../engine/types';
import { generateActionAdvice } from '../engine/physics';
import { t } from '../i18n/translations';
import {
  formatWeatherSummaryForSpeech,
  type WeatherDisplayData,
} from './weather';

export const NEER_GEMINI_MODEL = 'gemini-2.5-flash';
export const NEER_GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${NEER_GEMINI_MODEL}:generateContent`;

export type NeerTab = 'chat' | 'lens' | 'weight';

export interface NeerContext {
  language: string;
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult | null;
  weather: WeatherDisplayData | null;
}

export interface NeerChatReply {
  text: string;
  source: 'gemini' | 'offline';
  suggestedTab?: NeerTab;
}

export interface LensEstimateResult {
  boatTypeOrItems: string;
  estimatedWeightKg: number;
  breakdown: {
    crewKg: number;
    catchKg: number;
    iceKg: number;
    gearKg: number;
  };
  safetyNotes: string[];
  confidence: 'low' | 'medium' | 'high';
  source: 'gemini-vision' | 'offline';
}

export type WeightBuild = 'light' | 'average' | 'heavy';
export type CatchLevel = 'none' | 'half' | 'full' | 'overflowing';
export type IceLevel = 'none' | 'oneTwo' | 'threePlus';
export type GearLevel = 'netsOnly' | 'engineAndFuel';

export interface QuickWeightAnswers {
  adults: number; // 1-6
  build: WeightBuild;
  catchLevel: CatchLevel;
  iceLevel: IceLevel;
  gearLevel: GearLevel;
}

export interface QuickWeightBreakdown {
  adults: number;
  weightPerAdult: number;
  crewKg: number;
  catchCrates: number;
  catchKg: number;
  iceBoxes: number;
  iceKg: number;
  gearKg: number;
  totalKg: number;
}

const LANG_NAME_MAP: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  ml: 'Malayalam (മലയാളം)',
  gu: 'Gujarati (ગુજરાતી)',
  bn: 'Bengali (বাংলা)',
  or: 'Odia (ଓଡ଼ିଆ)',
};

export function getGeminiApiKey(): string {
  const key = (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined) ?? '';
  return key.trim();
}

export function canUseGeminiOnline(): boolean {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return online && getGeminiApiKey().length > 0;
}

/**
 * Deterministic 4-question offline boat weight estimator.
 */
export function calculateQuickWeight(answers: QuickWeightAnswers): QuickWeightBreakdown {
  const adults = Math.max(1, Math.min(6, Math.round(answers.adults)));
  const weightPerAdult =
    answers.build === 'light' ? 55 : answers.build === 'heavy' ? 85 : 70;
  const crewKg = adults * weightPerAdult;

  let catchCrates = 0;
  let catchKg = 0;
  if (answers.catchLevel === 'half') {
    catchCrates = 2;
    catchKg = 30;
  } else if (answers.catchLevel === 'full') {
    catchCrates = 5;
    catchKg = 75;
  } else if (answers.catchLevel === 'overflowing') {
    catchCrates = 8;
    catchKg = 120;
  }

  let iceBoxes = 0;
  let iceKg = 0;
  if (answers.iceLevel === 'oneTwo') {
    iceBoxes = 2;
    iceKg = 50;
  } else if (answers.iceLevel === 'threePlus') {
    iceBoxes = 4;
    iceKg = 100;
  }

  const gearKg = answers.gearLevel === 'engineAndFuel' ? 75 : 20;

  return {
    adults,
    weightPerAdult,
    crewKg,
    catchCrates,
    catchKg,
    iceBoxes,
    iceKg,
    gearKg,
    totalKg: crewKg + catchKg + iceKg + gearKg,
  };
}

/**
 * Converts a structured weight breakdown (from Quick Weight Guesser or Neer Lens)
 * into a valid NeerVahak LoadState while preserving existing free-surface options.
 */
export function buildLoadStateFromBreakdown(
  existingLoad: LoadState,
  breakdown: {
    crewKg: number;
    catchKg: number;
    iceKg: number;
    gearKg: number;
    crewCount?: number;
    crewWeightPerUnit?: number;
    catchCrates?: number;
    iceBoxes?: number;
  },
  lang: string = 'en'
): LoadState {
  const items: LoadItem[] = [];
  const now = Date.now();

  if (breakdown.crewKg > 0) {
    const unit = breakdown.crewWeightPerUnit ?? 70;
    const count = breakdown.crewCount ?? Math.max(1, Math.round(breakdown.crewKg / unit));
    const perUnit = Math.max(1, Math.round(breakdown.crewKg / count));
    items.push({
      id: `crew_neer_${now}`,
      type: 'crew',
      name: t('peopleOnBoat', lang),
      count,
      weightPerUnit: perUnit,
      totalWeight: count * perUnit,
      position: { x: 0, y: 0, z: 0 },
    });
  }

  if (breakdown.catchKg > 0) {
    const count = breakdown.catchCrates ?? Math.max(1, Math.round(breakdown.catchKg / 15));
    const perUnit = Math.max(1, Math.round(breakdown.catchKg / count));
    items.push({
      id: `catch_neer_${now}`,
      type: 'catch',
      name: t('fishCratesBuckets', lang),
      count,
      weightPerUnit: perUnit,
      totalWeight: count * perUnit,
      position: { x: 0, y: 0, z: 0 },
    });
  }

  if (breakdown.iceKg > 0) {
    const count = breakdown.iceBoxes ?? Math.max(1, Math.round(breakdown.iceKg / 25));
    const perUnit = Math.max(1, Math.round(breakdown.iceKg / count));
    items.push({
      id: `ice_neer_${now}`,
      type: 'ice',
      name: t('iceWaterBoxes', lang),
      count,
      weightPerUnit: perUnit,
      totalWeight: count * perUnit,
      position: { x: 0, y: 0, z: 0 },
    });
  }

  if (breakdown.gearKg > 0) {
    items.push({
      id: `custom_neer_${now}`,
      type: 'custom',
      name: t('customGearWeight', lang),
      count: 1,
      weightPerUnit: Math.round(breakdown.gearKg),
      totalWeight: Math.round(breakdown.gearKg),
      position: { x: 0, y: 0, z: 0 },
    });
  }

  const totalCrewWeight = items.filter((i) => i.type === 'crew').reduce((s, i) => s + i.totalWeight, 0);
  const totalCatchWeight = items.filter((i) => i.type === 'catch').reduce((s, i) => s + i.totalWeight, 0);
  const totalIceWeight = items.filter((i) => i.type === 'ice').reduce((s, i) => s + i.totalWeight, 0);
  const totalGearWeight = items
    .filter((i) => i.type === 'gear' || i.type === 'custom')
    .reduce((s, i) => s + i.totalWeight, 0);
  const totalFuelWeight = items.filter((i) => i.type === 'fuel').reduce((s, i) => s + i.totalWeight, 0);

  return {
    items,
    totalWeight: totalCrewWeight + totalCatchWeight + totalIceWeight + totalGearWeight + totalFuelWeight,
    totalCrewWeight,
    totalCatchWeight,
    totalIceWeight,
    totalGearWeight,
    totalFuelWeight,
    freeSurfaceOptions: {
      looseCatchOnDeck: existingLoad.freeSurfaceOptions?.looseCatchOnDeck ?? false,
      bilgeWaterDepthCm: existingLoad.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0,
    },
  };
}

/**
 * Compresses an image file/blob or canvas into a JPEG (max 800px) for Gemini Vision or offline storage.
 */
export async function compressImageToJpeg(
  source: File | Blob | HTMLCanvasElement,
  maxDim = 800,
  quality = 0.78
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' }> {
  const drawScaled = (img: HTMLImageElement | HTMLCanvasElement, srcW: number, srcH: number) => {
    const scale = Math.min(1, maxDim / Math.max(srcW || 1, srcH || 1));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, dstW, dstH);
    }
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    return { dataUrl, base64, mimeType: 'image/jpeg' as const };
  };

  if (source instanceof HTMLCanvasElement) {
    return drawScaled(source, source.width, source.height);
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(source);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(drawScaled(img, img.naturalWidth || img.width, img.naturalHeight || img.height));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image'));
    };
    img.src = objectUrl;
  });
}

function buildSystemPrompt(context: NeerContext): string {
  const langName = LANG_NAME_MAP[context.language] ?? 'English';
  const boatName = context.boat.nameLocal?.[context.language] || context.boat.name;
  const verdict = context.physics?.verdict ?? 'safe';
  const gm = context.physics ? context.physics.GM.toFixed(2) : 'n/a';
  const freeboard = context.physics?.wolfson ? `${context.physics.wolfson.freeboardCm.toFixed(0)} cm` : 'n/a';
  const hsAmber = context.physics?.wolfson ? `${context.physics.wolfson.HsAmber.toFixed(2)} m` : '1.0 m';
  const hsRed = context.physics?.wolfson ? `${context.physics.wolfson.HsRed.toFixed(2)} m` : '1.8 m';

  const weatherLine = context.weather
    ? `Weather (${context.weather.source === 'cache' ? `offline cache synced at ${context.weather.syncedTimeLabel}` : 'live satellite'}): Temp ${context.weather.temperatureC ?? 'n/a'}°C, Humidity ${context.weather.humidityPct ?? 'n/a'}%, Wind ${context.weather.windSpeedKmh ?? 'n/a'} km/h (gusts ${context.weather.windGustsKmh ?? 'n/a'} km/h), Waves ${context.weather.waveHeightM ?? 'n/a'} m, Sea condition ${context.weather.seaCondition}.`
    : 'Weather: not synced yet.';

  return [
    'You are Neer, a friendly, concise maritime safety helper inside the NeerVahak app for traditional Indian fishermen.',
    `Always reply ONLY in ${langName}.`,
    'Keep every answer to 2–3 short, simple sentences using plain everyday words (avoid naval jargon like GM, KB, BM, FSE, FFT).',
    'Never claim to replace official Coast Guard or IMD warnings.',
    `Active boat: ${boatName} (${context.boat.deckType} boat, L=${context.boat.L}m, B=${context.boat.B}m).`,
    `Current total load: ${Math.round(context.load.totalWeight)} kg (crew ${Math.round(context.load.totalCrewWeight)} kg, catch ${Math.round(context.load.totalCatchWeight)} kg, ice ${Math.round(context.load.totalIceWeight)} kg, gear/fuel ${Math.round(context.load.totalGearWeight + context.load.totalFuelWeight)} kg).`,
    `Current stability check: verdict=${verdict.toUpperCase()} (internal GM=${gm}m, freeboard=${freeboard}, wave limits Amber=${hsAmber}, Red=${hsRed}).`,
    weatherLine,
  ].join('\n');
}

/**
 * Fast, zero-network local intent engine covering all 7 languages.
 */
export function askNeerOffline(query: string, context: NeerContext): NeerChatReply {
  const q = query.trim().toLowerCase();
  const lang = context.language;
  const boatName = context.boat.nameLocal?.[lang] || context.boat.name;

  const isWeather =
    /(weather|humid|wind|wave|rain|sea|temp|मौसम|नमी|हवा|लहर|வானிலை|ஈரப்பதம்|காற்று|அலை|കാലാവസ്ഥ|ഈർപ്പം|കാറ്റ്|തിര|હવામાન|ભેજ|પવન|મોજાં|আবহাওয়া|আর্দ্রতা|বাতাস|ঢেউ|ପାଣିପାଗ|ଆର୍ଦ୍ରତା|ପବନ|ଢେଉ)/.test(
      q
    );

  const isHowTo =
    /(how|use|step|guide|help|tutorial|कैसे|उपयोग|எப்படி|பயன்படுத்து|എങ്ങനെ|ഉപയോഗ|કેવી રીતે|વાપર|কীভাবে|ব্যবহার|କେମିତି|ବ୍ୟବହାର)/.test(
      q
    );

  const isWeight =
    /(weight|heavy|estimate|quiz|load|kg|crate|वज़न|अनुमान|भार|எடை|கணி|ഭാരം|കണക്ക|વજન|અંદાજ|ওজন|অনুমান|ଓଜନ|ଅନୁମାନ)/.test(
      q
    );

  const isLens =
    /(camera|lens|photo|picture|scan|कैमरा|लेंस|फ़ोटो|கேமரா|லென்ஸ்|படம்|ക്യാമറ|ലെൻസ്|ഫോട്ടോ|કેમેરા|લેન્સ|ફોટો|ক্যামেরা|লেন্স|ছবি|କ୍ୟାମେରା|ଲେନ୍ସ|ଫଟୋ)/.test(
      q
    );

  const isPerm =
    /(permission|gps|location|notif|allow|अनुमति|स्थान|அனுமதி|இடம்|അനുമതി|സ്ഥാനം|પરવાનગી|સ્થાન|অনুমতি|অবস্থান|ଅନୁମତି|ସ୍ଥାନ)/.test(
      q
    );

  const isSafe =
    /(safe|danger|caution|tip|capsize|verdict|boat|सुरक्ष|खतर|सावधान|பாதுகா|ஆபத்து|സുരക്ഷ|അപകടം|સુરક્ષ|જોખમ|নিরাপদ|বিপদ|ସୁରକ୍ଷ|ବିପଦ)/.test(
      q
    );

  if (isWeather) {
    const summary = formatWeatherSummaryForSpeech(context.weather, lang);
    const waveNote = context.weather
      ? context.weather.seaCondition === 'rough'
        ? t('weatherRoughForBoat', lang)
        : context.weather.seaCondition === 'moderate'
        ? t('weatherCautionForBoat', lang)
        : t('weatherSafeForBoat', lang)
      : '';
    return {
      text: waveNote ? `${summary} ${waveNote}.` : summary,
      source: 'offline',
    };
  }

  if (isLens) {
    return {
      text: `${t('lensSubtitle', lang)}. ${t('lensWaterlineTip', lang)}`,
      source: 'offline',
      suggestedTab: 'lens',
    };
  }

  if (isWeight) {
    return {
      text: `${t('weightQuizTitle', lang)} — ${t('weightQuizSubtitle', lang)}.`,
      source: 'offline',
      suggestedTab: 'weight',
    };
  }

  if (isHowTo) {
    return {
      text: `1) ${t('guideStep1Title', lang)}. 2) ${t('guideStep2Title', lang)}. 3) ${t('guideStep3Title', lang)}.`,
      source: 'offline',
    };
  }

  if (isPerm) {
    return {
      text: `${t('permTitle', lang)}: ${t('permLocationLabel', lang)}, ${t('permCameraLabel', lang)}, ${t('permNotifLabel', lang)}. ${t('permSubtitle', lang)}`,
      source: 'offline',
    };
  }

  if (isSafe) {
    const verdict = context.physics?.verdict ?? 'safe';
    const verdictText =
      verdict === 'safe'
        ? t('safeToGoTitle', lang)
        : verdict === 'caution'
        ? t('beCarefulTitle', lang)
        : t('dangerDoNotSailTitle', lang);
    const tips = context.physics ? generateActionAdvice(context.load, context.physics, lang) : [];
    const tipPart = tips[0] ? ` ${tips[0]}` : '';
    const loadPart = `${Math.round(context.load.totalWeight)} ${t('unitKg', lang)}`;
    return {
      text: `${boatName} (${loadPart}): ${verdictText}.${tipPart}`,
      source: 'offline',
    };
  }

  return {
    text: `${t('neerWelcome', lang)} (${t('neerChipWeather', lang)} / ${t('neerChipSafe', lang)} / ${t('neerChipWeight', lang)})`,
    source: 'offline',
  };
}

/**
 * Calls Gemini 2.5 Flash REST API when online and API key is configured.
 * Falls back cleanly to `askNeerOffline` on any error or when offline.
 */
export async function askNeer(query: string, context: NeerContext): Promise<NeerChatReply> {
  if (!canUseGeminiOnline()) {
    return askNeerOffline(query, context);
  }

  const apiKey = getGeminiApiKey();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${NEER_GEMINI_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: buildSystemPrompt(context) }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: query }],
          },
        ],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 220,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const replyText = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join(' ')
      .trim();

    if (!replyText) {
      throw new Error('Empty Gemini response');
    }

    return { text: replyText, source: 'gemini' };
  } catch {
    return askNeerOffline(query, context);
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Analyzes a compressed JPEG image via Gemini Vision (gemini-2.5-flash)
 * requesting structured JSON output for boat type/cargo, approximate kg estimate,
 * and 1–2 plain safety notes in the selected language.
 */
export async function analyzeLensPhoto(
  base64Jpeg: string,
  context: NeerContext
): Promise<LensEstimateResult | null> {
  if (!canUseGeminiOnline()) {
    return null;
  }

  const apiKey = getGeminiApiKey();
  const langName = LANG_NAME_MAP[context.language] ?? 'English';
  const prompt = [
    'Analyze this photo of a traditional Indian fishing boat, crew, fish catch crates, ice boxes, or fishing gear.',
    `Write boatTypeOrItems and safetyNotes strictly in ${langName} using very simple, short everyday language.`,
    'Estimate approximate visible load weight in kg (conservative safety bias — better slightly higher than too low).',
    'Provide 1–2 practical safety notes (e.g., freeboard/waterline, balancing heavy crates near the center, securing loose catch).',
  ].join(' ');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);

  try {
    const res = await fetch(`${NEER_GEMINI_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: base64Jpeg,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              boatTypeOrItems: { type: 'STRING' },
              estimatedWeightKg: { type: 'NUMBER' },
              crewKg: { type: 'NUMBER' },
              catchKg: { type: 'NUMBER' },
              iceKg: { type: 'NUMBER' },
              gearKg: { type: 'NUMBER' },
              safetyNotes: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
              confidence: {
                type: 'STRING',
                enum: ['low', 'medium', 'high'],
              },
            },
            required: ['boatTypeOrItems', 'estimatedWeightKg', 'safetyNotes', 'confidence'],
          },
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini Vision HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) return null;

    const parsed = JSON.parse(rawJson) as {
      boatTypeOrItems?: string;
      estimatedWeightKg?: number;
      crewKg?: number;
      catchKg?: number;
      iceKg?: number;
      gearKg?: number;
      safetyNotes?: string[];
      confidence?: 'low' | 'medium' | 'high';
    };

    const crewKg = Math.max(0, Math.round(Number(parsed.crewKg) || 0));
    const catchKg = Math.max(0, Math.round(Number(parsed.catchKg) || 0));
    const iceKg = Math.max(0, Math.round(Number(parsed.iceKg) || 0));
    const gearKg = Math.max(0, Math.round(Number(parsed.gearKg) || 0));
    const partsSum = crewKg + catchKg + iceKg + gearKg;
    const total = Math.max(
      0,
      Math.round(Number(parsed.estimatedWeightKg) || partsSum)
    );

    return {
      boatTypeOrItems: String(parsed.boatTypeOrItems || context.boat.name),
      estimatedWeightKg: total,
      breakdown:
        partsSum > 0
          ? { crewKg, catchKg, iceKg, gearKg }
          : { crewKg: 0, catchKg: 0, iceKg: 0, gearKg: total },
      safetyNotes: Array.isArray(parsed.safetyNotes)
        ? parsed.safetyNotes.slice(0, 2).map((n) => String(n))
        : [],
      confidence:
        parsed.confidence === 'high' || parsed.confidence === 'medium'
          ? parsed.confidence
          : 'low',
      source: 'gemini-vision',
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
