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
        className="apple-glass-card w-full max-w-lg max-h-[94vh] overflow-y-auto bg-white/85 dark:bg-[#0F1E32]/88 p-4 sm:p-6 space-y-4"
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
            className="apple-glass-pill min-h-[44px] min-w-[44px] bg-white/75 dark:bg-white/10 border border-white/85 dark:border-white/20 flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-white dark:hover:bg-white/20 cursor-pointer shrink-0"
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
                  'apple-glass-pill min-h-[44px] px-3.5 py-2 text-sm font-bold border cursor-pointer',
                  active
                    ? 'bg-[#0369A1] text-white border-white/40 shadow-[0_4px_14px_rgba(3,105,161,0.3)]'
                    : 'bg-white/65 dark:bg-white/10 text-[#0F172A] dark:text-[#F8FAFC] border-white/80 dark:border-white/20 hover:bg-white/90 dark:hover:bg-white/20'
                )}
              >
                {lang.nativeName}
              </button>
            );
          })}
        </div>

        {/* Step Indicator Dots */}
        <div className="flex items-center justify-center gap-2" aria-label="Guide progress">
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
              className={cn(
                'h-2.5 rounded-full transition-all duration-200 cursor-pointer',
                idx === stepIndex
                  ? 'w-8 bg-[#0369A1] dark:bg-[#38BDF8]'
                  : 'w-2.5 bg-slate-400/50 dark:bg-white/25 hover:bg-slate-400'
              )}
            />
          ))}
        </div>

        {/* Active Visual Step Card */}
        <div className="rounded-3xl bg-white/65 dark:bg-white/5 border border-white/80 dark:border-white/15 p-5 sm:p-6 text-center space-y-4">
          <div
            className={cn(
              'mx-auto w-20 h-20 rounded-3xl border-2 flex items-center justify-center shadow-sm',
              activeStep.accentClass
            )}
          >
            <StepIcon className="w-10 h-10" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
              {activeStep.num} / 3
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
              {activeStep.title}
            </h3>
            <p className="text-base sm:text-lg font-semibold m-0 text-[#334155] dark:text-[#E2E8F0] leading-snug">
              {activeStep.desc}
            </p>
          </div>

          {/* Traffic Light Visual Preview on Step 3 */}
          {stepIndex === 2 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="py-2 px-2 rounded-2xl bg-[#DCFCE7] dark:bg-[#0B331E] border border-[#15803D] text-[#14532D] dark:text-[#BBF7D0] text-xs font-extrabold">
                {t('safe', currentLanguage)}
              </div>
              <div className="py-2 px-2 rounded-2xl bg-[#FEF3C7] dark:bg-[#3A2308] border border-[#B45309] text-[#78350F] dark:text-[#FDE68A] text-xs font-extrabold">
                {t('caution', currentLanguage)}
              </div>
              <div className="py-2 px-2 rounded-2xl bg-[#FEE2E2] dark:bg-[#3F1215] border border-[#B91C1C] text-[#7F1D1D] dark:text-[#FECACA] text-xs font-extrabold">
                {t('danger', currentLanguage)}
              </div>
            </div>
          )}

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
