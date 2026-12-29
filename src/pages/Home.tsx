/**
 * NeerVahak - Daylight Maritime Instrument Home Page
 * 1. Compact, purposeful hero: single-line "NeerVahak" title + 1-line subtitle +
 *    solid Ocean Blue primary CTA + clean outline "How to Use (Voice)" button
 * 2. Clean 3-column "What the Colors Mean" card strip (Green / Amber / Red)
 * 3. Symmetric 3-column cards (Your Boat / Marine Weather / Live Marine Compass)
 * 4. Collapsible phone permissions setup card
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
  Compass,
  Waves,
  Ruler,
} from 'lucide-react';
import {
  ActionButton,
  ResilientBoatImage,
  WeatherWidget,
  PermissionsSetupCard,
  MarineCompass,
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
  compassSlot?: ReactNode;
}

function getBoatSizeKey(lengthM: number): string {
  if (lengthM < 6.5) return 'boatSizeSmall';
  if (lengthM < 9.5) return 'boatSizeMedium';
  return 'boatSizeBig';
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
  compassSlot,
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

  const handleStart = () => {
    triggerHaptic('TAP');
    if (onStartCheck) onStartCheck();
    else onSelectBoat(activeBoat);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 pt-1 sm:pt-3 pb-4">
      {/* HERO: Compact, purposeful daylight header */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm px-5 py-7 sm:px-8 sm:py-9 text-center space-y-4">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-[#F6F8FA] border border-[#E2E8F0] text-[#0B1F3A]">
          <Ship className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
            {t('yourBoat', currentLanguage)}:
          </span>
          <span className="text-xs sm:text-sm font-bold text-[#0B1F3A]">
            {boatDisplayName(activeBoat)}
          </span>
          {onOpenGallery && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('TAP');
                onOpenGallery();
              }}
              className="ml-1 px-2.5 py-0.5 rounded-md text-xs font-semibold text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer transition-colors"
            >
              {t('changeBoat', currentLanguage)}
            </button>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="m-0 font-extrabold tracking-[-0.02em] leading-tight whitespace-nowrap text-[clamp(2.2rem,6vw,3.5rem)] text-[#0B1F3A]">
            NeerVahak
          </h1>
          <p className="max-w-xl mx-auto text-[15px] sm:text-base font-medium text-[#475569] m-0">
            {t('decisionAidSimple', currentLanguage)} · {boatDisplayName(activeBoat)}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <ActionButton
            variant="primary"
            size="lg"
            onClick={handleStart}
            className="w-full sm:w-auto min-h-[52px] px-7 rounded-xl text-base font-semibold"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('startSafetyCheck', currentLanguage)}</span>
            <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
          </ActionButton>

          <ActionButton
            variant="outline"
            size="lg"
            onClick={handleHowToUse}
            className="w-full sm:w-auto min-h-[52px] px-6 rounded-xl text-base font-semibold"
          >
            <HelpCircle className="w-5 h-5 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span>{t('howToUseVoice', currentLanguage)}</span>
            <Volume2 className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
          </ActionButton>
        </div>
      </section>

      {/* What the Colors Mean — Solid High-Contrast Safety Signals */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#475569] m-0">
            {t('trafficTitle', currentLanguage)}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Volume2 className="w-3.5 h-3.5 text-[#0369A1]" aria-hidden="true" />
            <span>{t('tapToHear', currentLanguage)}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* 01 Safe to Go */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('SUCCESS');
              speakPhrase(t('trafficGreen', currentLanguage));
            }}
            className="group min-h-[104px] p-4 rounded-2xl border-2 border-[#15803D] bg-[#DCFCE7] hover:bg-[#BBF7D0] text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-2xl font-extrabold tracking-tight tabular-nums text-[#14532D]">
                01
              </span>
              <span className="w-8 h-8 rounded-full bg-[#15803D] text-white flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] sm:text-base font-bold leading-tight text-[#14532D]">
                <span aria-hidden="true" className="mr-1">{t('symbolSafe', currentLanguage)}</span>
                {t('safeToGoTitle', currentLanguage)}
              </span>
              <Volume2 className="w-4 h-4 text-[#15803D] shrink-0 transition-transform group-hover:scale-110" aria-hidden="true" />
            </div>
          </button>

          {/* 02 Be Careful */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('WARNING');
              speakPhrase(t('trafficYellow', currentLanguage));
            }}
            className="group min-h-[104px] p-4 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] hover:bg-[#FDE68A] text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-2xl font-extrabold tracking-tight tabular-nums text-[#78350F]">
                02
              </span>
              <span className="w-8 h-8 rounded-full bg-[#D97706] text-white flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] sm:text-base font-bold leading-tight text-[#78350F]">
                <span aria-hidden="true" className="mr-1">{t('symbolCaution', currentLanguage)}</span>
                {t('beCarefulTitle', currentLanguage)}
              </span>
              <Volume2 className="w-4 h-4 text-[#D97706] shrink-0 transition-transform group-hover:scale-110" aria-hidden="true" />
            </div>
          </button>

          {/* 03 Danger — Do Not Sail */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('DANGER');
              speakPhrase(t('trafficRed', currentLanguage));
            }}
            className="group min-h-[104px] p-4 rounded-2xl border-2 border-[#DC2626] bg-[#FEE2E2] hover:bg-[#FECACA] text-left flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-2xl font-extrabold tracking-tight tabular-nums text-[#7F1D1D]">
                03
              </span>
              <span className="w-8 h-8 rounded-full bg-[#DC2626] text-white flex items-center justify-center">
                <OctagonX className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] sm:text-base font-bold leading-tight text-[#7F1D1D]">
                <span aria-hidden="true" className="mr-1">{t('symbolDanger', currentLanguage)}</span>
                {t('dangerDoNotSailTitle', currentLanguage)}
              </span>
              <Volume2 className="w-4 h-4 text-[#DC2626] shrink-0 transition-transform group-hover:scale-110" aria-hidden="true" />
            </div>
          </button>
        </div>
      </section>

      {/* Symmetric 3-Column Instrument Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 items-stretch">
        {/* Your Boat */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
              {t('yourBoat', currentLanguage)}
            </span>
            {onOpenGallery && (
              <button
                type="button"
                onClick={onOpenGallery}
                className="text-xs font-semibold text-[#0369A1] hover:text-[#075985] cursor-pointer transition-colors"
              >
                {t('changeBoat', currentLanguage)} →
              </button>
            )}
          </div>

          <ResilientBoatImage
            src={activeBoat.image || '/boats/hodi.webp?v=5'}
            alt={boatDisplayName(activeBoat)}
            currentLanguage={currentLanguage}
            className="aspect-[16/10] w-full rounded-xl border border-[#E2E8F0] bg-[#F1F5F9]"
          />

          <div className="space-y-3 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#0B1F3A] m-0 leading-snug">
                {boatDisplayName(activeBoat)}
              </h3>
              {activeBoat.region && activeBoat.region.length > 0 && (
                <p className="text-xs font-medium text-[#475569] m-0 mt-0.5 truncate">
                  {activeBoat.region.join(', ')}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 tabular-nums text-center">
              <div className="px-2 py-2 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
                <div className="text-[10px] font-semibold uppercase text-[#475569] flex items-center justify-center gap-0.5">
                  <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>L×B</span>
                </div>
                <div className="text-xs font-bold text-[#0B1F3A] mt-0.5 whitespace-nowrap">
                  {activeBoat.L}×{activeBoat.B}m
                </div>
              </div>
              <div className="px-2 py-2 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
                <div className="text-[10px] font-semibold uppercase text-[#475569]">
                  {t('draftLabel', currentLanguage)}
                </div>
                <div className="text-xs font-bold text-[#0369A1] mt-0.5 whitespace-nowrap">
                  {activeBoat.T}m
                </div>
              </div>
              <div className="px-2 py-2 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
                <div className="text-[10px] font-semibold uppercase text-[#475569]">
                  {activeBoat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                </div>
                <div className="text-xs font-bold text-[#0B1F3A] mt-0.5 truncate">
                  {t(getBoatSizeKey(activeBoat.L), currentLanguage)}
                </div>
              </div>
            </div>

            <ActionButton
              variant="primary"
              size="md"
              fullWidth
              onClick={handleStart}
              className="mt-auto min-h-[46px] rounded-xl text-sm font-semibold"
            >
              <span>{t('checkStability', currentLanguage)}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </ActionButton>
          </div>
        </div>

        {/* Marine Weather */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
              {t('weatherTitle', currentLanguage)}
            </span>
            <Waves className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
          </div>

          <WeatherWidget
            embedded
            currentLanguage={currentLanguage}
            weather={weather}
            loading={weatherLoading}
            onRefresh={onRefreshWeather}
            onOpenPermissions={
              permissions && onPermissionsChange ? () => setShowPermissions(true) : undefined
            }
            className="flex-1 justify-between"
          />
        </div>

        {/* Live Marine Compass */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#475569]">
              {t('regionGuide', currentLanguage) === 'Region Guide' ? 'Live Compass' : 'Compass'}
            </span>
            <Compass className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
          </div>

          {compassSlot ?? (
            <MarineCompass
              currentLanguage={currentLanguage}
              weather={weather}
              compact
              className="flex-1 justify-between"
            />
          )}
        </div>
      </section>

      {/* Collapsible Phone Permissions Setup Card (Never Auto-Prompts) */}
      {permissions && onPermissionsChange && (
        <div className="max-w-2xl mx-auto space-y-2.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('TAP');
              setShowPermissions((v) => !v);
            }}
            aria-expanded={showPermissions}
            data-testid="home-permissions-toggle"
            className="bg-white border border-[#E2E8F0] rounded-2xl shadow-sm w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-bold text-[#0B1F3A] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0369A1] shrink-0" aria-hidden="true" />
              <span>{t('permTitle', currentLanguage)}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-xs font-semibold text-[#475569] tabular-nums">
                {[permissions.location, permissions.camera, permissions.notifications].filter(
                  (s) => s === 'granted'
                ).length}
                /3 {t('permAllowed', currentLanguage)}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-[#475569] transition-transform duration-200',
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
