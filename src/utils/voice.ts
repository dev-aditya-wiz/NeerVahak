/**
 * NeerVahak - Voice (TTS) Utilities & Regional Voice Pack Switcher
 * Supports all 7 coastal languages (en, hi, ta, ml, gu, bn, or) with:
 * 1. Pre-generated Neural MP3 voice packs in /public/voices/ (instant, natural, 100% offline)
 * 2. Quality-ranked Web Speech API fallback (prefers Neural/Natural/Google/Enhanced Indian voices)
 * 3. Web Audio safety chime fallback when speech is unavailable
 */

import type { PhraseKey } from '../engine/types';
import { phrases, languages } from '../data/phrases.json';

export type LangCode = 'en' | 'hi' | 'ta' | 'ml' | 'gu' | 'bn' | 'or';

export interface VoicePackInfo {
  langCode: LangCode;
  bcp47: string;
  nativeName: string;
  voiceName: string;
  mode: 'mp3-neural' | 'native-tts' | 'mp3-or-speech' | 'offline-tone';
  nativeVoiceAvailable: boolean;
}

const VOICE_MATCHERS: Record<LangCode, { bcp47: string[]; names: string[] }> = {
  en: { bcp47: ['en-in', 'en-gb', 'en-us', 'en'], names: ['neerja', 'prabhat', 'rishi', 'veena', 'india', 'english'] },
  hi: { bcp47: ['hi-in', 'hi'], names: ['swara', 'madhur', 'lekha', 'neel', 'hindi', 'हिन्दी'] },
  ta: { bcp47: ['ta-in', 'ta-sg', 'ta-lk', 'ta'], names: ['pallavi', 'valluvar', 'vani', 'tamil', 'தமிழ்'] },
  ml: { bcp47: ['ml-in', 'ml'], names: ['sobhana', 'midhun', 'malayalam', 'മലയാളം'] },
  gu: { bcp47: ['gu-in', 'gu'], names: ['dhwani', 'niranjan', 'gujarati', 'ગુજરાતી'] },
  bn: { bcp47: ['bn-in', 'bn-bd', 'bn'], names: ['tanishaa', 'bashkar', 'piya', 'bengali', 'bangla', 'বাংলা'] },
  or: { bcp47: ['or-in', 'od-in', 'or', 'od'], names: ['subhasini', 'sukant', 'odia', 'oriya', 'ଓଡ଼ିଆ'] },
};

const HIGH_QUALITY_KEYWORDS = [
  'natural',
  'neural',
  'google',
  'enhanced',
  'premium',
  'siri',
  'wavenet',
  'studio',
  'neerja',
  'swara',
  'pallavi',
  'sobhana',
  'dhwani',
  'tanishaa',
  'subhasini',
  'rishi',
  'lekha',
  'vani',
];

const LOW_QUALITY_KEYWORDS = [
  'compact',
  'espeak',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'good news',
  'jester',
  'organ',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
];

let voicesLoaded = false;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;
const mp3AvailabilityCache = new Map<string, boolean>();
const MUTE_STORAGE_KEY = 'neervahak_voice_muted';
const muteListeners = new Set<(muted: boolean) => void>();

export function isVoiceMuted(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setVoiceMuted(muted: boolean): boolean {
  if (muted) {
    stopSpeech();
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? 'true' : 'false');
    } catch {
      // Storage unavailable
    }
  }
  muteListeners.forEach((cb) => cb(muted));
  return muted;
}

export function toggleVoiceMuted(): boolean {
  return setVoiceMuted(!isVoiceMuted());
}

export function subscribeVoiceMute(listener: (muted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

export function normalizeLangCode(lang?: string): LangCode {
  const valid: LangCode[] = ['en', 'hi', 'ta', 'ml', 'gu', 'bn', 'or'];
  if (lang && valid.includes(lang as LangCode)) {
    return lang as LangCode;
  }
  return 'en';
}

/**
 * Clean punctuation, dashes, and emojis so speech pauses naturally instead of reading symbols.
 */
export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '') // strip emojis
    .replace(/\s*[—–|•·]\s*/g, ', ')                         // turn dashes/bullets into natural pauses
    .replace(/[*#_`~]/g, '')                                  // strip markdown characters
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Get available speech synthesis voices with a non-blocking timeout.
 */
export async function getAvailableVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }

  if (voicesLoaded && cachedVoices.length > 0) {
    return cachedVoices;
  }

  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    cachedVoices = immediate;
    voicesLoaded = true;
    return immediate;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (voices: SpeechSynthesisVoice[]) => {
      if (settled) return;
      settled = true;
      if (voices.length > 0) {
        cachedVoices = voices;
        voicesLoaded = true;
      }
      resolve(voices);
    };

    const timer = setTimeout(() => {
      finish(window.speechSynthesis.getVoices());
    }, 350);

    const prevHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = (ev) => {
      if (typeof prevHandler === 'function') {
        prevHandler.call(window.speechSynthesis, ev);
      }
      clearTimeout(timer);
      finish(window.speechSynthesis.getVoices());
    };
  });
}

function scoreVoice(voice: SpeechSynthesisVoice, langCode: LangCode): number {
  const matcher = VOICE_MATCHERS[langCode] ?? VOICE_MATCHERS.en;
  const vLang = voice.lang.toLowerCase().replace('_', '-');
  const vName = voice.name.toLowerCase();

  let score = 0;

  // Locale accuracy
  const exactIndex = matcher.bcp47.indexOf(vLang);
  if (exactIndex === 0) {
    score += 120; // exact primary locale (e.g. hi-in, en-in)
  } else if (exactIndex > 0) {
    score += 95 - exactIndex * 10;
  } else if (matcher.bcp47.some((tag) => vLang.startsWith(tag.split('-')[0]))) {
    score += 70;
  } else if (matcher.names.some((kw) => vName.includes(kw))) {
    score += 55;
  } else {
    return -1; // unrelated language
  }

  // Quality bonus for natural / neural / enhanced voices
  for (const kw of HIGH_QUALITY_KEYWORDS) {
    if (vName.includes(kw)) {
      score += kw === 'natural' || kw === 'neural' || kw === 'google' ? 40 : 25;
    }
  }

  // Penalize robotic novelty or compact voices
  for (const kw of LOW_QUALITY_KEYWORDS) {
    if (vName.includes(kw)) {
      score -= 60;
    }
  }

  // Slight preference for non-local cloud neural voices in Chrome when online
  if (!voice.localService && typeof navigator !== 'undefined' && navigator.onLine) {
    score += 10;
  }

  return score;
}

/**
 * Find the highest-quality available voice for the given language pack.
 */
export function findBestVoice(langCode: LangCode, voicesInput?: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = voicesInput ?? (cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices());
  if (voices.length === 0) return null;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const s = scoreVoice(voice, langCode);
    if (s > bestScore) {
      bestScore = s;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

/**
 * Returns live status metadata for the selected language's voice pack.
 */
export function getVoicePackInfo(lang: string): VoicePackInfo {
  const langCode = normalizeLangCode(lang);
  const langMeta = languages.find((l) => l.code === langCode) ?? languages[0];
  const voice = findBestVoice(langCode);
  const hasMp3 = mp3AvailabilityCache.get(`${langCode}_greeting`) === true;

  return {
    langCode,
    bcp47: langMeta.ttsLang,
    nativeName: langMeta.nativeName,
    voiceName: hasMp3
      ? `${langMeta.nativeName} Neural Pack (Offline)`
      : voice
      ? voice.name
      : `${langMeta.nativeName} (${langMeta.ttsLang})`,
    mode: hasMp3 ? 'mp3-neural' : voice ? 'native-tts' : 'mp3-or-speech',
    nativeVoiceAvailable: Boolean(voice || hasMp3),
  };
}

/**
 * Stop both HTML5 MP3 playback and Web Speech API synthesis cleanly.
 */
export function stopSpeech(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
}

/**
 * Play pre-recorded neural MP3 from /public/voices/{lang}_{phraseKey}.mp3
 * Uses a single active Audio instance so rapid taps never overlap.
 */
export async function playMP3Fallback(phraseKey: string, langCode: string): Promise<boolean> {
  if (typeof Audio === 'undefined') return false;

  const cacheKey = `${langCode}_${phraseKey}`;
  if (mp3AvailabilityCache.get(cacheKey) === false) {
    return false;
  }

  stopSpeech();

  return new Promise((resolve) => {
    try {
      const audio = new Audio(`/voices/${cacheKey}.mp3`);
      audio.preload = 'auto';
      activeAudio = audio;

      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (activeAudio === audio && !ok) {
          activeAudio = null;
        }
        resolve(ok);
      };

      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        done(true);
      };

      audio.onerror = () => {
        mp3AvailabilityCache.set(cacheKey, false);
        done(false);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            mp3AvailabilityCache.set(cacheKey, true);
          })
          .catch(() => {
            done(false);
          });
      }
    } catch {
      resolve(false);
    }
  });
}

/**
 * Speak text using quality-ranked Web Speech API with punctuation cleanup.
 */
export async function speak(text: string, langCode: LangCode = 'en'): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return false;

  const synth = window.speechSynthesis;
  const voices = await getAvailableVoices();
  const normalized = normalizeLangCode(langCode);
  const langMeta = languages.find((l) => l.code === normalized);
  const targetLocale = langMeta?.ttsLang || (normalized === 'en' ? 'en-IN' : `${normalized}-IN`);

  const hadActive = synth.speaking || synth.pending;
  stopSpeech();
  if (synth.paused) {
    synth.resume();
  }
  if (hadActive) {
    await new Promise((r) => setTimeout(r, 45));
  }

  const utterance = new SpeechSynthesisUtterance(cleaned);
  activeUtterance = utterance;
  const voice = findBestVoice(normalized, voices);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = targetLocale;
  }

  utterance.rate = 0.96;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  const guardMs = Math.max(9000, Math.min(35000, cleaned.length * 150));

  return new Promise((resolve) => {
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      resolve(ok);
    };
    const guard = setTimeout(() => done(true), guardMs);
    utterance.onend = () => {
      clearTimeout(guard);
      done(true);
    };
    utterance.onerror = () => {
      clearTimeout(guard);
      done(false);
    };
    try {
      synth.speak(utterance);
    } catch {
      clearTimeout(guard);
      done(false);
    }
  });
}

/**
 * Get phrase in selected language from phrases.json
 */
export function getPhrase(phraseKey: PhraseKey, langCode: LangCode = 'en'): string {
  const phraseSet = phrases as Record<string, Record<string, string>>;
  const normalized = normalizeLangCode(langCode);

  if (!phraseSet[phraseKey]) {
    return phraseKey;
  }

  return phraseSet[phraseKey][normalized] || phraseSet[phraseKey].en || phraseKey;
}

export function getVerdictLabel(verdict: 'safe' | 'caution' | 'danger', langCode: LangCode): string {
  return getPhrase(verdict, langCode);
}

export function getActionAdvice(verdict: 'safe' | 'caution' | 'danger', langCode: LangCode): string {
  return getPhrase(verdict, langCode);
}

export async function checkMP3Exists(langCode: string, phraseKey: string): Promise<boolean> {
  const cacheKey = `${langCode}_${phraseKey}`;
  if (mp3AvailabilityCache.has(cacheKey)) {
    return mp3AvailabilityCache.get(cacheKey)!;
  }
  if (typeof fetch === 'undefined') return false;
  try {
    const res = await fetch(`/voices/${cacheKey}.mp3`, { method: 'HEAD' });
    const ok = res.ok && (res.headers.get('content-type') || '').includes('audio');
    mp3AvailabilityCache.set(cacheKey, ok);
    return ok;
  } catch {
    return false;
  }
}

function playSafetyTone(verdict: 'safe' | 'caution' | 'danger'): void {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = verdict === 'danger' ? 'sawtooth' : 'sine';
    osc.frequency.value = verdict === 'safe' ? 660 : verdict === 'caution' ? 480 : 320;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch {
    // AudioContext blocked before user gesture
  }
}

/**
 * Combined speak:
 * 1. If a known phrase key has a pre-generated neural MP3 in /public/voices/, play it FIRST (instant, natural, offline).
 * 2. Otherwise (or for dynamic text), speak using the highest-quality ranked Web Speech API voice.
 * 3. If both fail on a safety verdict, play an audible safety chime.
 */
export async function speakWithFallback(
  phraseKeyOrText: PhraseKey | string,
  langCode: LangCode = 'en'
): Promise<void> {
  if (isVoiceMuted()) return;

  const normalized = normalizeLangCode(langCode);
  const phraseMap = phrases as Record<string, Record<string, string>>;
  const isKnownKey = typeof phraseKeyOrText === 'string' && phraseKeyOrText in phraseMap;

  // Tier 1: Pre-generated neural MP3 (highest quality, works 100% offline on every OS/browser)
  if (isKnownKey) {
    const playedMp3 = await playMP3Fallback(phraseKeyOrText, normalized);
    if (playedMp3) return;
  }

  // Tier 2: Ranked Web Speech API
  const message = isKnownKey
    ? getPhrase(phraseKeyOrText as PhraseKey, normalized)
    : String(phraseKeyOrText);

  const spoken = await speak(message, normalized);
  if (spoken) return;

  // Tier 3: Safety chime fallback
  if (phraseKeyOrText === 'safe' || phraseKeyOrText === 'caution' || phraseKeyOrText === 'danger') {
    playSafetyTone(phraseKeyOrText);
  }
}

/**
 * Switches the active language + voice pack globally, persists preference,
 * updates <html lang="...">, and optionally announces the switch in the new voice pack.
 */
export async function switchVoicePack(lang: string, announce = true): Promise<VoicePackInfo> {
  const normalized = normalizeLangCode(lang);
  stopSpeech();

  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('neervahak_lang', normalized);
    } catch {
      // Storage unavailable
    }
  }

  await getAvailableVoices();
  const info = getVoicePackInfo(normalized);

  if (announce) {
    void speakWithFallback('language_switched', normalized);
  }

  return info;
}

export function loadSavedLanguage(): LangCode {
  if (typeof localStorage === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem('neervahak_lang');
    return normalizeLangCode(saved ?? 'en');
  } catch {
    return 'en';
  }
}

export async function preloadCriticalVoicePhrases(langCode: LangCode): Promise<void> {
  const criticalPhrases: PhraseKey[] = ['safe', 'caution', 'danger', 'greeting'];
  await Promise.all(criticalPhrases.map((phrase) => checkMP3Exists(langCode, phrase)));
}

export function pauseSpeech(): void {
  if (activeAudio && !activeAudio.paused) {
    activeAudio.pause();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech(): void {
  if (activeAudio && activeAudio.paused) {
    void activeAudio.play();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
}
