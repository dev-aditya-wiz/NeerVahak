/**
 * NeerVahak - Ultra-Simple Home Page (3 Clear Blocks Only)
 * 1. Your Boat (clean photo + name + 1-tap "Change Boat" button)
 * 2. One Big Primary CTA ("Start Safety Check", 56px) + "How to Use (Voice)" button
 * 3. Simple Traffic Light Bar (Green / Yellow / Red — tap any color to hear meaning)
 */

import { useState, type ReactNode } from 'react';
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
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import {
  SurfaceCard,
  ActionButton,
  ResilientBoatImage,
  WeatherWidget,
  PermissionsSetupCard,
} from '../components';
import type { WeatherDisplayData } from '../utils/weather';
import type { GeoCoords, PermissionsSnapshot } from '../utils/permissions';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';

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
  weather?: WeatherDisplayData | null;
  weatherLoading?: boolean;
  onRefreshWeather?: () => void;
  permissions?: PermissionsSnapshot;
  onPermissionsChange?: (next: PermissionsSnapshot) => void;
  onLocationGranted?: (coords: GeoCoords) => void;
}

export function Home({
  currentLanguage,
  selectedBoat,
  onSelectBoat,
  onStartCheck,
  onOpenGuide,
  onOpenGallery,
  customBoats = [],
  weather = null,
  weatherLoading = false,
  onRefreshWeather,
  permissions,
  onPermissionsChange,
  onLocationGranted,
}: HomeProps): ReactNode {
  const [showPermissions, setShowPermissions] = useState(false);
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
    <div className="max-w-2xl mx-auto space-y-3.5 sm:space-y-5 pt-0.5 sm:pt-2">
      {/* BLOCK 1: Your Boat */}
      <SurfaceCard padding="md" className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-nv-label uppercase text-[#075985] dark:text-[#7DD3FC]">
            {t('yourBoat', currentLanguage)}
          </span>
          {onOpenGallery && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={onOpenGallery}
              className="rounded-full px-3.5 sm:px-4"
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
          className="aspect-[16/9] sm:aspect-[16/10] w-full rounded-xl border border-[#CBD5E1] dark:border-[#263B54]"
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

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('SUCCESS');
              speakPhrase(t('trafficGreen', currentLanguage));
            }}
            className="apple-glass-btn min-h-[76px] w-full px-1.5 sm:px-3 py-2.5 border-2 border-[#15803D] dark:border-[#22C55E] bg-[#DCFCE7] dark:bg-[#0B331E] text-[#14532D] dark:text-[#BBF7D0] flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold leading-tight max-w-full truncate">
              <span aria-hidden="true" className="mr-0.5">{t('symbolSafe', currentLanguage)}</span>
              {t('safe', currentLanguage)}
            </span>
            <Volume2 className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('WARNING');
              speakPhrase(t('trafficYellow', currentLanguage));
            }}
            className="apple-glass-btn min-h-[76px] w-full px-1.5 sm:px-3 py-2.5 border-2 border-[#B45309] dark:border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#3A2308] text-[#78350F] dark:text-[#FDE68A] flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
          >
            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold leading-tight max-w-full truncate">
              <span aria-hidden="true" className="mr-0.5">{t('symbolCaution', currentLanguage)}</span>
              {t('caution', currentLanguage)}
            </span>
            <Volume2 className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('DANGER');
              speakPhrase(t('trafficRed', currentLanguage));
            }}
            className="apple-glass-btn min-h-[76px] w-full px-1.5 sm:px-3 py-2.5 border-2 border-[#B91C1C] dark:border-[#EF4444] bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] flex flex-col items-center justify-center gap-1 text-center cursor-pointer"
          >
            <OctagonX className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold leading-tight max-w-full truncate">
              <span aria-hidden="true" className="mr-0.5">{t('symbolDanger', currentLanguage)}</span>
              {t('danger', currentLanguage)}
            </span>
            <Volume2 className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </SurfaceCard>

      {/* BLOCK 4: Genuine Satellite Marine Weather + 48h Offline Cache */}
      <WeatherWidget
        currentLanguage={currentLanguage}
        weather={weather}
        loading={weatherLoading}
        onRefresh={onRefreshWeather}
        onOpenPermissions={permissions && onPermissionsChange ? () => setShowPermissions(true) : undefined}
      />

      {/* BLOCK 5: Clean Collapsible Phone Permissions Setup Card (Never Auto-Prompts) */}
      {permissions && onPermissionsChange && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('TAP');
              setShowPermissions((v) => !v);
            }}
            aria-expanded={showPermissions}
            data-testid="home-permissions-toggle"
            className="apple-glass-card w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
              <span>{t('permTitle', currentLanguage)}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                {[permissions.location, permissions.camera, permissions.notifications].filter(
                  (s) => s === 'granted'
                ).length}
                /3 {t('permAllowed', currentLanguage)}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-[#475569] dark:text-[#CBD5E1] transition-transform duration-200',
                  showPermissions && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </span>
          </button>

          {showPermissions && (
            <PermissionsSetupCard
              currentLanguage={currentLanguage}
              permissions={permissions}
              onPermissionsChange={onPermissionsChange}
              onLocationGranted={(coords) => {
                onLocationGranted?.(coords);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
