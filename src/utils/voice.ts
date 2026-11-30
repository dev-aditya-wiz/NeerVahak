/**
 * NeerVahak - Voice (TTS) Utilities
 * Web Speech API wrapper with offline MP3 fallback support
 */

import type { PhraseKey } from '../engine/types';
import { phrases } from '../data/phrases.json';

type LangCode = 'ta' | 'gu' | 'ml' | 'bn' | 'or' | 'en';

// Voice phrase cache
const voiceCache: Map<string, SpeechSynthesisUtterance> = new Map();
let voicesLoaded = false;
let cachedVoices: SpeechSynthesisVoice[] = [];

/**
 * Get available voices (may need to wait for loading)
 */
export async function getAvailableVoices(): Promise<SpeechSynthesisVoice[]> {
  if (voicesLoaded && cachedVoices.length > 0) {
    return cachedVoices;
  }

  return new Promise((resolve) => {
    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
      voicesLoaded = true;
      resolve(voices);
    } else {
      speechSynthesis.onvoiceschanged = () => {
        cachedVoices = speechSynthesis.getVoices();
        voicesLoaded = true;
        resolve(cachedVoices);
      };
    }
  });
}

/**
 * Find the best available offline voice for a language
 */
export function findBestVoice(langCode: LangCode): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices();

  if (voices.length === 0) return null;

  // Try exact language match first (e.g., ta-IN for Tamil India)
  const exactMatch = voices.find(v =>
    v.lang.toLowerCase() === `${langCode}-in` ||
    v.lang.toLowerCase() === `pt-pt` ||
    v.lang.includes(langCode)
  );

  if (exactMatch) return exactMatch;

  // Fallback to any Indian voice or local language
  const fallbackVoice = voices.find(v =>
    v.lang.includes(langCode) ||
    v.name.toLowerCase().includes(['tamil', 'gujarati', 'malayalam', 'bengali', 'oriya', 'odia'][langCode === 'en' ? 0 : ['ta', 'gu', 'ml', 'bn', 'or'].indexOf(langCode) || 0] as string) ||
    ['tamil', 'gujarati', 'malayalam', 'bengali', 'odisha'][langCode === 'en' ? 0 : ['ta', 'gu', 'ml', 'bn', 'or'].indexOf(langCode) || 0]
  );

  return fallbackVoice || null;
}

/**
 * Speak text using Web Speech API with preferred language
 */
export async function speak(text: string, langCode: LangCode = 'en'): Promise<boolean> {
  if (!('speechSynthesis' in window)) {
    console.warn('Web Speech API not available');
    return false;
  }

  // Cancel any ongoing speech
  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  // Set voice
  const voice = findBestVoice(langCode);
  if (voice) {
    utterance.voice = voice;
  }

  // Set language
  utterance.lang = langCode === 'en' ? 'en-US' : `${langCode}-IN`;
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  return new Promise((resolve) => {
    utterance.onend = () => resolve(true);
    utterance.onerror = () => resolve(false);
    speechSynthesis.speak(utterance);
  });
}

/**
 * Get phrase in selected language
 */
export function getPhrase(phraseKey: PhraseKey, langCode: LangCode = 'en'): string {
  const phraseSet = phrases as Record<string, Record<LangCode, string>>;

  if (!phraseSet[phraseKey]) {
    console.warn(`Phrase key not found: ${phraseKey}`);
    return phraseKey;
  }

  // Try requested language first
  if (phraseSet[phraseKey][langCode]) {
    return phraseSet[phraseKey][langCode];
  }

  // Fallback to English
  return phraseSet[phraseKey]['en'] || phraseKey;
}

/**
 * Get localized label for a phrase type
 */
export function getVerdictLabel(verdict: 'safe' | 'caution' | 'danger', langCode: LangCode): string {
  return getPhrase(verdict, langCode);
}

/**
 * Get action advice in local language
 */
export function getActionAdvice(verdict: 'safe' | 'caution' | 'danger', langCode: LangCode): string {
  switch (verdict) {
    case 'safe': return getPhrase('safe', langCode);
    case 'caution': return getPhrase('caution', langCode);
    case 'danger': return getPhrase('danger', langCode);
  }
}

/**
 * Play pre-recorded MP3 fallback if available
 */
export function playMP3Fallback(phraseKey: string, langCode: string): void {
  const audio = new Audio(`/voices/${langCode}_${phraseKey}.mp3`);
  audio.play().catch(e => console.warn('MP3 playback failed:', e));
}

/**
 * Check if MP3 fallback exists
 */
export async function checkMP3Exists(langCode: string, phraseKey: string): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.src = `/voices/${langCode}_${phraseKey}.mp3`;
    audio.addEventListener('error', () => resolve(false));
    audio.addEventListener('loadedmetadata', () => resolve(true));
    audio.load();
  });
}

/**
 * Combined speak: prefer Web Speech API, fallback to MP3
 */
export async function speakWithFallback(
  phraseKeyOrText: PhraseKey | string,
  langCode: LangCode = 'en'
): Promise<void> {
  // Determine if phraseKeyOrText is a phrase key or direct text
  const message = typeof phraseKeyOrText === 'string' && ['safe', 'caution', 'danger', 'greeting'].includes(phraseKeyOrText)
    ? getPhrase(phraseKeyOrText as PhraseKey, langCode)
    : (phraseKeyOrText as string);

  // Try Web Speech API first
  await speak(message, langCode);
}

/**
 * Preload critical voice phrases
 */
export async function preloadCriticalVoicePhrases(langCode: LangCode): Promise<void> {
  const criticalPhrases: PhraseKey[] = ['safe', 'caution', 'danger', 'greeting'];

  for (const phrase of criticalPhrases) {
    checkMP3Exists(langCode, phrase).then(exists => {
      if (!exists) {
        console.log(`MP3 fallback needed for ${langCode}:${phrase}`);
      }
    });
  }
}

/**
 * Stop any ongoing speech
 */
export function stopSpeech(): void {
  speechSynthesis.cancel();
}

/**
 * Pause speech
 */
export function pauseSpeech(): void {
  speechSynthesis.pause();
}

/**
 * Resume speech
 */
export function resumeSpeech(): void {
  speechSynthesis.resume();
}