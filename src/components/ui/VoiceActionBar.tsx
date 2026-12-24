/**
 * VoiceActionBar - Voice-first primary interaction button for low-literacy
 * and outdoor fishermen. Large ≥56px mic button with SpeechRecognition command
 * support (Tamil, Hindi, Malayalam, etc.), spoken TTS fallback, haptics, and
 * an explicit aria-live feedback region.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { languages } from '../../data/phrases.json';
import { speakWithFallback, type LangCode } from '../../utils/voice';
import { triggerHaptic } from '../../utils/accessibility';
import { t } from '../../i18n/translations';
import { cn } from '../../utils/cn';

export type VoiceCommand =
  | 'check'
  | 'guide'
  | 'boats'
  | 'speak_result'
  | 'add_crew'
  | 'add_catch'
  | 'add_ice'
  | 'help';

export interface VoiceActionBarProps {
  currentLanguage: string;
  onCommand: (cmd: VoiceCommand) => void;
  fallbackText?: string;
  className?: string;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function matchVoiceCommand(transcript: string): VoiceCommand {
  const s = transcript.toLowerCase();
  if (/(crew|people|man|men|பணியாளர்|ஆள்|लोग|आदमी|ആൾ|ആളുകൾ)/.test(s)) return 'add_crew';
  if (/(fish|catch|bucket|மீன்|मछली|मत्स्य|മത്സ്യം|മീൻ)/.test(s)) return 'add_catch';
  if (/(ice|water|ஐஸ்|தண்ணீர்|बर्फ|पानी|ഐസ്|വെള്ളം)/.test(s)) return 'add_ice';
  if (/(boat|gallery|change|படகு|नाव|वള്ളം)/.test(s)) return 'boats';
  if (/(safe|danger|caution|result|status|பாதுகாப்|ஆபத்|முடிவு|सुरक्षि|खतरा|सुना|സുരക്ഷ|അപകടം)/.test(s)) {
    return 'speak_result';
  }
  if (/(guide|step|help|how|உதவி|வழி|மદદ|मदद|कैसे|സഹായം)/.test(s)) return 'guide';
  if (/(check|start|சோதனை|தொடங்|जाँच|शुरू|പരിശോധ)/.test(s)) return 'check';
  return 'help';
}

export function VoiceActionBar({
  currentLanguage,
  onCommand,
  fallbackText,
  className,
}: VoiceActionBarProps): ReactNode {
  const [listening, setListening] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const lang = (currentLanguage || 'en') as LangCode;

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const announceAndSpeak = (msg: string) => {
    setLiveMessage(msg);
    void speakWithFallback(msg, lang);
  };

  const handleVoiceTap = () => {
    triggerHaptic('TAP');

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      const msg = fallbackText || t('voiceFallbackMsg', currentLanguage);
      announceAndSpeak(msg);
      onCommand('speak_result');
      return;
    }

    try {
      const rec = new Ctor();
      const langMeta = languages.find((l) => l.code === lang);
      rec.lang = langMeta?.ttsLang || 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        const cmd = matchVoiceCommand(transcript);
        setLiveMessage(`${t('voiceHeardPrefix', currentLanguage)}: "${transcript}"`);
        triggerHaptic('SUCCESS');
        onCommand(cmd);
      };

      rec.onerror = () => {
        setListening(false);
        const msg = fallbackText || t('voiceFallbackMsg', currentLanguage);
        announceAndSpeak(msg);
      };

      rec.onend = () => {
        setListening(false);
      };

      setListening(true);
      setLiveMessage(t('voiceListening', currentLanguage));
      rec.start();
    } catch {
      setListening(false);
      const msg = fallbackText || t('voiceFallbackMsg', currentLanguage);
      announceAndSpeak(msg);
      onCommand('speak_result');
    }
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={handleVoiceTap}
          aria-pressed={listening}
          aria-label={
            listening
              ? t('voiceStopListening', currentLanguage)
              : t('voiceStartButton', currentLanguage)
          }
          className={cn(
            'flex-1 min-h-[60px] px-4 py-3 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 cursor-pointer transition-colors shadow-sm',
            listening
              ? 'bg-[#B91C1C] border-[#7F1D1D] text-white'
              : 'bg-[#075985] hover:bg-[#0C4A6E] border-[#0C4A6E] text-white'
          )}
        >
          {listening ? (
            <>
              <MicOff className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{t('voiceListening', currentLanguage)}</span>
            </>
          ) : (
            <>
              <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{t('voiceStartButton', currentLanguage)}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('TAP');
            const msg = fallbackText || t('voiceFallbackMsg', currentLanguage);
            announceAndSpeak(msg);
          }}
          aria-label={t('speakResult', currentLanguage)}
          title={t('speakResult', currentLanguage)}
          className="min-h-[60px] min-w-[60px] px-3 rounded-2xl border-2 border-[#075985] dark:border-[#7DD3FC] bg-[#FFFFFF] dark:bg-[#132236] hover:bg-[#E0F2FE] dark:hover:bg-[#1B2F48] text-[#075985] dark:text-[#7DD3FC] flex items-center justify-center cursor-pointer transition-colors"
        >
          <Volume2 className="w-6 h-6 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* Accessible aria-live feedback region for screen readers and noisy decks */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={cn(
          'min-h-[24px] px-3 py-1.5 rounded-xl text-sm font-semibold text-center transition-colors',
          liveMessage
            ? 'bg-[#E0F2FE] dark:bg-[#0C2D48] border border-[#075985]/40 dark:border-[#38BDF8]/40 text-[#0C4A6E] dark:text-[#E0F2FE]'
            : 'sr-only'
        )}
      >
        {liveMessage}
      </div>
    </div>
  );
}
