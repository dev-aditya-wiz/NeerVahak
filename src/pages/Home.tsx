/**
 * NeerVahak - Ultra-Simple Home Page (3 Clear Blocks Only)
 * 1. Your Boat (clean photo + name + 1-tap "Change Boat" button)
 * 2. One Big Primary CTA ("Start Safety Check", 56px) + "How to Use (Voice)" button
 * 3. Simple Traffic Light Bar (Green / Yellow / Red — tap any color to hear meaning)
 */

import type { ReactNode } from 'react';
import type { BoatSpec } from '../engine/types';
import { boats } from '../data/boats.json';
import {
  Ship,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  OctagonX,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import {
  SurfaceCard,
  ActionButton,
  ResilientBoatImage,
} from '../components';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface HomeProps {
  currentLanguage: string;
  selectedBoat?: BoatSpec | null;
  onSelectBoat: (boat: BoatSpec) => void;
  onStartCheck?: () => void;
  onOpenGuide?: () => void;
  onOpenDemo?: () => void;
  onOpenStudio?: () => void;
  onOpenAbout?: () => void;
  onOpenGallery?: () => void;
  onOpenFAQ?: () => void;
  onOpenHistory?: () => void;
  onOpenRegionGuide?: () => void;
  customBoats?: BoatSpec[];
}

export function Home({
  currentLanguage,
  selectedBoat,
  onSelectBoat,
  onStartCheck,
  onOpenGuide,
  onOpenGallery,
  customBoats = [],
}: HomeProps): ReactNode {
  const allBoats = [..._boats, ...customBoats];
  const activeBoat = selectedBoat ?? allBoats[0] ?? _boats[0];
  const lang = currentLanguage as LangCode;

  const speakPhrase = (text: string) => {
    void speakWithFallback(text, lang);
  };

  const boatDisplayName = (boat: BoatSpec) =>
    boat.nameLocal?.[currentLanguage] || boat.name;

  const handleHowToUse = () => {
    if (onOpenGuide) {
      onOpenGuide();
      return;
    }
    speakPhrase(
      `${t('guideStep1Title', currentLanguage)}. ${t('guideStep1Desc', currentLanguage)}. ${t('guideStep2Title', currentLanguage)}. ${t('guideStep2Desc', currentLanguage)}. ${t('guideStep3Title', currentLanguage)}. ${t('guideStep3Desc', currentLanguage)}`
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 sm:space-y-6 pt-1 sm:pt-2">
      {/* BLOCK 1: Your Boat */}
      <SurfaceCard padding="md" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-nv-label uppercase text-[#075985] dark:text-[#7DD3FC]">
            {t('yourBoat', currentLanguage)}
          </span>
          {onOpenGallery && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={onOpenGallery}
              className="rounded-full px-4"
            >
              <Ship className="w-4 h-4 text-[#075985] dark:text-[#7DD3FC]" aria-hidden="true" />
              <span>{t('changeBoat', currentLanguage)}</span>
            </ActionButton>
          )}
        </div>

        <ResilientBoatImage
          src={activeBoat.image || '/boats/hodi.webp?v=5'}
          alt={boatDisplayName(activeBoat)}
          currentLanguage={currentLanguage}
          className="aspect-[16/10] w-full rounded-xl border border-[#CBD5E1] dark:border-[#263B54]"
        />

        <h1 className="text-nv-display text-[#0F172A] dark:text-[#F8FAFC] text-center m-0">
          {boatDisplayName(activeBoat)}
        </h1>
      </SurfaceCard>

      {/* BLOCK 2: ONE Giant Primary CTA + ONE Secondary Voice Button */}
      <SurfaceCard padding="md" className="space-y-3">
        <ActionButton
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => (onStartCheck ? onStartCheck() : onSelectBoat(activeBoat))}
          className="min-h-[60px] text-lg sm:text-xl rounded-xl"
        >
          <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>{t('startSafetyCheck', currentLanguage)}</span>
          <ArrowRight className="w-6 h-6 shrink-0" aria-hidden="true" />
        </ActionButton>

        <ActionButton
          variant="secondary"
          size="md"
          fullWidth
          onClick={handleHowToUse}
          className="min-h-[52px] rounded-xl"
        >
          <HelpCircle className="w-5 h-5 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
          <span>{t('howToUseVoice', currentLanguage)}</span>
          <Volume2 className="w-4 h-4 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
        </ActionButton>
      </SurfaceCard>

      {/* BLOCK 3: Colorblind-Safe Traffic Light Bar (✓ / ⚠ / ✕ + icons + labels + haptics) */}
      <SurfaceCard padding="md" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-nv-label uppercase text-[#0F172A] dark:text-[#F8FAFC] m-0">
            {t('trafficTitle', currentLanguage)}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#075985] dark:text-[#7DD3FC]">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            <span>{t('tapToHear', currentLanguage)}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('SUCCESS');
              speakPhrase(t('trafficGreen', currentLanguage));
            }}
            className="apple-glass-btn min-h-[64px] w-full px-4 py-3 border-2 border-[#15803D] dark:border-[#22C55E] bg-[#DCFCE7] dark:bg-[#0B331E] text-[#14532D] dark:text-[#BBF7D0] flex items-center justify-between sm:justify-center sm:flex-col gap-2 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span aria-hidden="true" className="text-lg font-extrabold">{t('symbolSafe', currentLanguage)}</span>
              <span className="text-base font-extrabold">{t('safe', currentLanguage)}</span>
            </div>
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('WARNING');
              speakPhrase(t('trafficYellow', currentLanguage));
            }}
            className="apple-glass-btn min-h-[64px] w-full px-4 py-3 border-2 border-[#B45309] dark:border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#3A2308] text-[#78350F] dark:text-[#FDE68A] flex items-center justify-between sm:justify-center sm:flex-col gap-2 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span aria-hidden="true" className="text-lg font-extrabold">{t('symbolCaution', currentLanguage)}</span>
              <span className="text-base font-extrabold">{t('caution', currentLanguage)}</span>
            </div>
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('DANGER');
              speakPhrase(t('trafficRed', currentLanguage));
            }}
            className="apple-glass-btn min-h-[64px] w-full px-4 py-3 border-2 border-[#B91C1C] dark:border-[#EF4444] bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] flex items-center justify-between sm:justify-center sm:flex-col gap-2 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <OctagonX className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span aria-hidden="true" className="text-lg font-extrabold">{t('symbolDanger', currentLanguage)}</span>
              <span className="text-base font-extrabold">{t('danger', currentLanguage)}</span>
            </div>
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </SurfaceCard>
    </div>
  );
}
