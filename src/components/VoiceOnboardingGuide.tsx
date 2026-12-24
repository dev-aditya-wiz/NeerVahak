/**
 * VoiceOnboardingGuide - Auto-opening multilingual 3-step Voice Guide.
 * - Opens automatically every time the site loads unless localStorage key
 *   `neervahak_hide_voice_guide` is set to 'true'.
 * - Supports all 7 coastal languages (en, hi, ta, ml, gu, bn, or) with big
 *   tappable language pills at the top that immediately switch text & speak aloud.
 * - Provides 3 clear, always-visible exit/mute controls:
 *   1. Stop Voice / Mute
 *   2. Close Steps (✕ / Skip) — silences voice & closes for this visit only
 *   3. Don't show on startup (I'm familiar) — silences voice, closes, saves preference
 */

import { useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Ship,
  PlusCircle,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
  ArrowLeft,
  ArrowRight,
  Check,
} from 'lucide-react';
import { languages } from '../data/phrases.json';
import {
  speak,
  speakWithFallback,
  stopSpeech,
  isVoiceMuted,
  setVoiceMuted,
  subscribeVoiceMute,
  type LangCode,
} from '../utils/voice';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import { ActionButton } from './ui/ActionButton';

export const HIDE_VOICE_GUIDE_KEY = 'neervahak_hide_voice_guide';

export function shouldAutoOpenVoiceGuide(): boolean {
  if (typeof localStorage === 'undefined') return true;
  try {
    return localStorage.getItem(HIDE_VOICE_GUIDE_KEY) !== 'true';
  } catch {
    return true;
  }
}

export interface VoiceOnboardingGuideProps {
  open: boolean;
  currentLanguage: LangCode;
  onLanguageChange: (lang: string, announce?: boolean) => void;
  onClose: () => void;
}

export function VoiceOnboardingGuide({
  open,
  currentLanguage,
  onLanguageChange,
  onClose,
}: VoiceOnboardingGuideProps): ReactNode {
  const [stepIndex, setStepIndex] = useState(0);
  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [needsTapToHear, setNeedsTapToHear] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenLine, setSpokenLine] = useState('');
  const autoPlayedRef = useRef(false);

  const steps = [
    {
      num: 1,
      title: t('guideStep1Title', currentLanguage),
      desc: t('guideStep1Desc', currentLanguage),
      icon: Ship,
      accentClass:
        'bg-[#E0F2FE]/90 dark:bg-[#0C4A6E]/80 text-[#0369A1] dark:text-[#7DD3FC] border-[#0369A1]/30 dark:border-[#38BDF8]/40',
    },
    {
      num: 2,
      title: t('guideStep2Title', currentLanguage),
      desc: t('guideStep2Desc', currentLanguage),
      icon: PlusCircle,
      accentClass:
        'bg-[#FEF3C7]/90 dark:bg-[#3A2308]/85 text-[#B45309] dark:text-[#FCD34D] border-[#B45309]/40 dark:border-[#F59E0B]/40',
    },
    {
      num: 3,
      title: t('guideStep3Title', currentLanguage),
      desc: t('guideStep3Desc', currentLanguage),
      icon: ShieldCheck,
      accentClass:
        'bg-[#DCFCE7]/90 dark:bg-[#0B331E]/85 text-[#15803D] dark:text-[#86EFAC] border-[#15803D]/40 dark:border-[#22C55E]/40',
    },
  ];

  const activeStep = steps[stepIndex] ?? steps[0];
  const StepIcon = activeStep.icon;

  useEffect(() => {
    return subscribeVoiceMute(setMuted);
  }, []);

  const readStepText = useCallback(
    async (index: number, lang: LangCode, fromUserTap: boolean) => {
      if (isVoiceMuted()) return;
      const titleKey = index === 0 ? 'guideStep1Title' : index === 1 ? 'guideStep2Title' : 'guideStep3Title';
      const descKey = index === 0 ? 'guideStep1Desc' : index === 1 ? 'guideStep2Desc' : 'guideStep3Desc';
      const text = `${index + 1}. ${t(titleKey, lang)}. ${t(descKey, lang)}`;

      setIsSpeaking(true);
      setSpokenLine(text);
      if (fromUserTap) {
        setNeedsTapToHear(false);
        await speakWithFallback(text, lang);
        setIsSpeaking(false);
        return;
      }

      const ok = await speak(text, lang);
      setIsSpeaking(false);
      if (!ok) {
        // Autoplay likely blocked before user interaction on mobile browsers
        setNeedsTapToHear(true);
      }
    },
    []
  );

  // Keep latest language in a ref for initial autoplay without cancelling speech on language switch
  const langRef = useRef<LangCode>(currentLanguage);
  useEffect(() => {
    langRef.current = currentLanguage;
  }, [currentLanguage]);

  // Reset to step 1 and attempt autoplay when guide opens
  useEffect(() => {
    if (!open) {
      autoPlayedRef.current = false;
      setIsSpeaking(false);
      return;
    }

    setStepIndex(0);
    setDontShowAgain(!shouldAutoOpenVoiceGuide());

    if (!autoPlayedRef.current) {
      autoPlayedRef.current = true;
      if (!isVoiceMuted()) {
        void readStepText(0, langRef.current, false);
      } else {
        setNeedsTapToHear(false);
      }
    }

    return () => {
      stopSpeech();
    };
  }, [open, readStepText]);

  const handleCloseThisVisit = () => {
    stopSpeech();
    setIsSpeaking(false);
    if (dontShowAgain) {
      try {
        localStorage.setItem(HIDE_VOICE_GUIDE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    }
    onClose();
  };

  const handleToggleDontShowCheckbox = () => {
    const next = !dontShowAgain;
    setDontShowAgain(next);
    try {
      if (next) {
        localStorage.setItem(HIDE_VOICE_GUIDE_KEY, 'true');
      } else {
        localStorage.removeItem(HIDE_VOICE_GUIDE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
    if (next) {
      stopSpeech();
      setIsSpeaking(false);
      onClose();
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setVoiceMuted(nextMuted);
    setMuted(nextMuted);
    if (nextMuted) {
      stopSpeech();
      setIsSpeaking(false);
    } else {
      void readStepText(stepIndex, currentLanguage, true);
    }
  };

  const handleTapToHear = () => {
    if (muted) {
      setVoiceMuted(false);
      setMuted(false);
    }
    setNeedsTapToHear(false);
    void readStepText(stepIndex, currentLanguage, true);
  };

  const handleSelectLanguage = (code: string) => {
    stopSpeech();
    onLanguageChange(code, false);
    if (muted) {
      setVoiceMuted(false);
      setMuted(false);
    }
    setNeedsTapToHear(false);
    void readStepText(stepIndex, code as LangCode, true);
  };

  const handlePrev = () => {
    const next = Math.max(0, stepIndex - 1);
    setStepIndex(next);
    void readStepText(next, currentLanguage, true);
  };

  const handleNext = () => {
    if (stepIndex >= steps.length - 1) {
      handleCloseThisVisit();
      return;
    }
    const next = stepIndex + 1;
    setStepIndex(next);
    void readStepText(next, currentLanguage, true);
  };

  if (!open) return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1522]/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-guide-title"
      data-testid="voice-onboarding-guide"
    >
      <div
        className="apple-glass-card w-full max-w-lg max-h-[94vh] overflow-y-auto bg-[#FFFFFF] dark:bg-[#132236] p-4 sm:p-6 space-y-4 border-2 border-[#CBD5E1] dark:border-[#3B5575]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Title + Close (✕) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand-icon.png"
              alt="NeerVahak"
              className="w-8 h-8 object-contain shrink-0"
            />
            <h2
              id="voice-guide-title"
              className="text-lg sm:text-xl font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC] truncate"
            >
              {t('guideHeading', currentLanguage)}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCloseThisVisit}
            aria-label="Close guide"
            className="apple-glass-pill min-h-[44px] min-w-[44px] bg-[#F1F5F9] dark:bg-[#1B2F48] border-[1.5px] border-[#94A3B8] dark:border-[#3B5575] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#263B54] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Big Tappable Language Selector Pills (All 7 Languages) */}
        <div
          className="flex flex-wrap justify-center gap-2"
          role="group"
          aria-label="Select Language"
        >
          {languages.map((lang) => {
            const active = currentLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelectLanguage(lang.code)}
                aria-pressed={active}
                className={cn(
                  'apple-glass-pill min-h-[44px] px-4 py-2 text-sm font-bold border-[1.5px] cursor-pointer',
                  active
                    ? 'bg-[#075985] text-white border-[#0C4A6E]'
                    : 'bg-[#F8FAFC] dark:bg-[#1B2F48] text-[#0F172A] dark:text-[#F8FAFC] border-[#94A3B8] dark:border-[#3B5575] hover:bg-[#E0F2FE] dark:hover:bg-[#263B54]'
                )}
              >
                {lang.nativeName}
              </button>
            );
          })}
        </div>

        {/* Step Indicator Dots (≥44px hit targets) */}
        <div className="flex items-center justify-center gap-1" aria-label="Guide progress">
          {steps.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                setStepIndex(idx);
                void readStepText(idx, currentLanguage, true);
              }}
              aria-label={`Step ${s.num}`}
              aria-current={idx === stepIndex ? 'step' : undefined}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full cursor-pointer"
            >
              <span
                className={cn(
                  'block h-3 rounded-full transition-all duration-200',
                  idx === stepIndex
                    ? 'w-8 bg-[#075985] dark:bg-[#38BDF8]'
                    : 'w-3 bg-[#94A3B8] dark:bg-white/35'
                )}
              />
            </button>
          ))}
        </div>

        {/* Active Visual Step Card (with offline inline SVG walkthrough) */}
        <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border-[1.5px] border-[#CBD5E1] dark:border-[#263B54] p-5 sm:p-6 text-center space-y-4">
          <div
            className={cn(
              'mx-auto w-20 h-20 rounded-2xl border-2 flex items-center justify-center shadow-sm',
              activeStep.accentClass
            )}
          >
            <StepIcon className="w-10 h-10" aria-hidden="true" />
          </div>

          {/* Step-specific inline SVG illustration (works 100% offline) */}
          <div className="mx-auto max-w-[240px]" aria-hidden="true">
            {stepIndex === 0 && (
              <svg viewBox="0 0 220 72" className="w-full h-16">
                <rect x="6" y="6" width="208" height="60" rx="12" fill="#E0F2FE" stroke="#075985" strokeWidth="2" />
                <path d="M40 40 L178 36 L160 52 Q108 58 58 52 Z" fill="#075985" />
                <path d="M170 36 L186 22 L178 38 Z" fill="#0C4A6E" />
                <rect x="108" y="16" width="5" height="22" rx="2" fill="#0C4A6E" />
                <path d="M113 18 L142 30 L113 32 Z" fill="#0284C7" />
              </svg>
            )}
            {stepIndex === 1 && (
              <svg viewBox="0 0 220 72" className="w-full h-16">
                <rect x="6" y="6" width="208" height="60" rx="12" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
                <rect x="34" y="22" width="44" height="28" rx="6" fill="#B91C1C" />
                <text x="56" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">−</text>
                <rect x="92" y="20" width="36" height="32" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <text x="110" y="42" textAnchor="middle" fill="#0F172A" fontSize="18" fontWeight="800">3</text>
                <rect x="142" y="22" width="44" height="28" rx="6" fill="#15803D" />
                <text x="164" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">+</text>
              </svg>
            )}
            {stepIndex === 2 && (
              <svg viewBox="0 0 220 72" className="w-full h-16">
                <rect x="6" y="6" width="208" height="60" rx="12" fill="#F1F5F9" stroke="#475569" strokeWidth="2" />
                <circle cx="52" cy="36" r="18" fill="#15803D" />
                <text x="52" y="43" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">✓</text>
                <circle cx="110" cy="36" r="18" fill="#B45309" />
                <text x="110" y="43" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="800">⚠</text>
                <circle cx="168" cy="36" r="18" fill="#B91C1C" />
                <text x="168" y="43" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="800">✕</text>
              </svg>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-nv-label uppercase text-[#075985] dark:text-[#7DD3FC]">
              {activeStep.num} / 3
            </div>
            <h3 className="text-nv-heading m-0 text-[#0F172A] dark:text-[#F8FAFC]">
              {activeStep.title}
            </h3>
            <p className="text-base sm:text-lg font-semibold m-0 text-[#334155] dark:text-[#E2E8F0] leading-snug">
              {activeStep.desc}
            </p>
          </div>

          {/* Traffic Light Visual Preview on Step 3 (with ✓ / ⚠ / ✕ symbols) */}
          {stepIndex === 2 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="py-2.5 px-2 rounded-xl bg-[#DCFCE7] dark:bg-[#0B331E] border-2 border-[#15803D] text-[#14532D] dark:text-[#BBF7D0] text-xs font-extrabold">
                ✓ {t('safe', currentLanguage)}
              </div>
              <div className="py-2.5 px-2 rounded-xl bg-[#FEF3C7] dark:bg-[#3A2308] border-2 border-[#B45309] text-[#78350F] dark:text-[#FDE68A] text-xs font-extrabold">
                ⚠ {t('caution', currentLanguage)}
              </div>
              <div className="py-2.5 px-2 rounded-xl bg-[#FEE2E2] dark:bg-[#3F1215] border-2 border-[#B91C1C] text-[#7F1D1D] dark:text-[#FECACA] text-xs font-extrabold">
                ✕ {t('danger', currentLanguage)}
              </div>
            </div>
          )}

          {/* Live accessible voice transcript */}
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {spokenLine}
          </div>

          {/* Prominent Tap to Hear Steps button if autoplay blocked or ready to replay */}
          {(needsTapToHear || !isSpeaking) && !muted && (
            <ActionButton
              variant="primary"
              size="md"
              fullWidth
              onClick={handleTapToHear}
              className="rounded-2xl"
            >
              <Volume2 className="w-5 h-5 shrink-0" />
              <span>{t('guideTapToHear', currentLanguage)}</span>
            </ActionButton>
          )}
        </div>

        {/* Previous / Next Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <ActionButton
            variant="secondary"
            size="md"
            onClick={handlePrev}
            disabled={stepIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t('guidePrev', currentLanguage)}</span>
          </ActionButton>

          <ActionButton
            variant={stepIndex === steps.length - 1 ? 'safe' : 'primary'}
            size="md"
            onClick={handleNext}
          >
            {stepIndex === steps.length - 1 ? (
              <>
                <Check className="w-5 h-5 shrink-0" />
                <span>{t('guideDone', currentLanguage)}</span>
              </>
            ) : (
              <>
                <span>{t('guideNext', currentLanguage)}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </ActionButton>
        </div>

        {/* 3 Clear Always-Visible Exit / Mute Controls */}
        <div className="pt-3 border-t border-slate-900/10 dark:border-white/15 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            {/* Control 1: Stop Voice / Mute */}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={muted}
              className={cn(
                'apple-glass-btn min-h-[48px] px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border cursor-pointer',
                muted
                  ? 'bg-[#DCFCE7]/90 dark:bg-[#0B331E]/90 border-[#15803D] text-[#14532D] dark:text-[#BBF7D0]'
                  : 'bg-[#FEE2E2]/90 dark:bg-[#3F1215]/90 border-[#B91C1C]/70 text-[#7F1D1D] dark:text-[#FECACA]'
              )}
            >
              {muted ? (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('guideUnmute', currentLanguage)}</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('guideMute', currentLanguage)}</span>
                </>
              )}
            </button>

            {/* Control 2: Skip / Close for this visit */}
            <button
              type="button"
              onClick={handleCloseThisVisit}
              className="apple-glass-btn apple-glass-btn-surface min-h-[48px] px-3 py-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4 shrink-0" />
              <span>{t('guideSkip', currentLanguage)}</span>
            </button>
          </div>

          {/* Control 3: Don't show on startup (I'm familiar) */}
          <label className="min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/75 dark:border-white/15 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer hover:bg-white/80 dark:hover:bg-white/10 transition-colors">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={handleToggleDontShowCheckbox}
              className="w-4 h-4 accent-[#0369A1] cursor-pointer shrink-0"
            />
            <span>{t('guideDontShow', currentLanguage)}</span>
          </label>
        </div>
      </div>
    </div>,
    document.body
  );
}
