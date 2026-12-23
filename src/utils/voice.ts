/**
 * NeerVahak - Voice (TTS) Utilities & Regional Voice Pack Switcher
 * Supports all 7 coastal languages (en, hi, ta, ml, gu, bn, or) with
 * Web Speech API regional voice selection, MP3 offline fallback, and Web Audio chime fallback.
 */

import type { PhraseKey } from '../engine/types';
import { phrases, languages } from '../data/phrases.json';

export type LangCode = 'en' | 'hi' | 'ta' | 'ml' | 'gu' | 'bn' | 'or';

export interface VoicePackInfo {
  langCode: LangCode;
  bcp47: string;
  nativeName: string;
  voiceName: string;
  mode: 'native-tts' | 'mp3-or-speech' | 'offline-tone';
  nativeVoiceAvailable: boolean;
}

const VOICE_MATCHERS: Record<LangCode, { bcp47: string[]; names: string[] }> = {
  en: { bcp47: ['en-in', 'en-gb', 'en-us', 'en'], names: ['rishi', 'veena', 'india', 'english'] },
  hi: { bcp47: ['hi-in', 'hi'], names: ['lekha', 'neel', 'hindi', 'हिन्दी'] },
  ta: { bcp47: ['ta-in', 'ta-sg', 'ta-lk', 'ta'], names: ['vani', 'valluvar', 'tamil', 'தமிழ்'] },
  ml: { bcp47: ['ml-in', 'ml'], names: ['malayalam', 'മലയാളം'] },
  gu: { bcp47: ['gu-in', 'gu'], names: ['gujarati', 'ગુજરાતી'] },
  bn: { bcp47: ['bn-in', 'bn-bd', 'bn'], names: ['piya', 'bengali', 'bangla', 'বাংলা'] },
  or: { bcp47: ['or-in', 'od-in', 'or', 'od'], names: ['odia', 'oriya', 'ଓଡ଼ିଆ'] },
};

let voicesLoaded = false;
let cachedVoices: SpeechSynthesisVoice[] = [];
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

/**
 * Find the best available voice for the given language pack.
 */
export function findBestVoice(langCode: LangCode, voicesInput?: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = voicesInput ?? (cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices());
  if (voices.length === 0) return null;

  const matcher = VOICE_MATCHERS[langCode] ?? VOICE_MATCHERS.en;

  // 1. Exact BCP-47 locale match (e.g., ta-IN, hi-IN)
  for (const tag of matcher.bcp47) {
    const exact = voices.find((v) => v.lang.toLowerCase() === tag);
    if (exact) return exact;
  }

  // 2. Prefix match (e.g., ta_IN, ta-LK)
  for (const tag of matcher.bcp47) {
    const prefix = tag.split('-')[0];
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (match) return match;
  }

  // 3. Name keyword match
  const byName = voices.find((v) => {
    const nameLower = v.name.toLowerCase();
    return matcher.names.some((kw) => nameLower.includes(kw));
  });

  return byName ?? null;
}

/**
 * Returns live status metadata for the selected language's voice pack.
 */
export function getVoicePackInfo(lang: string): VoicePackInfo {
  const langCode = normalizeLangCode(lang);
  const langMeta = languages.find((l) => l.code === langCode) ?? languages[0];
  const voice = findBestVoice(langCode);

  return {
    langCode,
    bcp47: langMeta.ttsLang,
    nativeName: langMeta.nativeName,
    voiceName: voice ? voice.name : `${langMeta.nativeName} (${langMeta.ttsLang})`,
    mode: voice ? 'native-tts' : 'mp3-or-speech',
    nativeVoiceAvailable: Boolean(voice),
  };
}

let activeUtterance: SpeechSynthesisUtterance | null = null;

/**
 * Speak text using Web Speech API with the active language's voice pack.
 * Handles browser cancel/speak race conditions and Chromium GC of long utterances.
 */
export async function speak(text: string, langCode: LangCode = 'en'): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  const trimmed = text.trim();
  if (!trimmed) return false;

  const synth = window.speechSynthesis;
  const voices = await getAvailableVoices();
  const normalized = normalizeLangCode(langCode);
  const langMeta = languages.find((l) => l.code === normalized);
  const targetLocale = langMeta?.ttsLang || (normalized === 'en' ? 'en-IN' : `${normalized}-IN`);

  const hadActive = synth.speaking || synth.pending;
  synth.cancel();
  if (synth.paused) {
    synth.resume();
  }
  if (hadActive) {
    await new Promise((r) => setTimeout(r, 45));
  }

  const utterance = new SpeechSynthesisUtterance(trimmed);
  activeUtterance = utterance;
  const voice = findBestVoice(normalized, voices);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = targetLocale;
  }

  utterance.rate = 0.94;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  const guardMs = Math.max(9000, Math.min(35000, trimmed.length * 150));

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

/**
 * Play pre-recorded MP3 fallback if available in /public/voices/
 */
export async function playMP3Fallback(phraseKey: string, langCode: string): Promise<boolean> {
  if (typeof Audio === 'undefined') return false;
  try {
    const audio = new Audio(`/voices/${langCode}_${phraseKey}.mp3`);
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

export async function checkMP3Exists(langCode: string, phraseKey: string): Promise<boolean> {
  if (typeof Audio === 'undefined') return false;
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.src = `/voices/${langCode}_${phraseKey}.mp3`;
    audio.addEventListener('error', () => resolve(false));
    audio.addEventListener('loadedmetadata', () => resolve(true));
    audio.load();
  });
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
 * Combined speak: resolves ANY phrase key from phrases.json in the selected language,
 * uses the regional Web Speech voice pack, and falls back to MP3 or safety chime.
 */
export async function speakWithFallback(
  phraseKeyOrText: PhraseKey | string,
  langCode: LangCode = 'en'
): Promise<void> {
  if (isVoiceMuted()) return;

  const normalized = normalizeLangCode(langCode);
  const phraseMap = phrases as Record<string, Record<string, string>>;
  const isKnownKey = typeof phraseKeyOrText === 'string' && phraseKeyOrText in phraseMap;

  const message = isKnownKey
    ? getPhrase(phraseKeyOrText as PhraseKey, normalized)
    : String(phraseKeyOrText);

  const spoken = await speak(message, normalized);
  if (spoken) return;

  if (isKnownKey) {
    const playedMp3 = await playMP3Fallback(phraseKeyOrText, normalized);
    if (playedMp3) return;
  }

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

export function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function pauseSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.resume();
  }
}
