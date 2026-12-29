/**
 * NeerVahak - Deep Abyssal Ocean Glassmorphism Home Page
 * 1. Dramatic centered stacked display title ("NEER" / "Vahak.") + glowing
 *    circular primary CTA button ("Start Safety Check") + voice guide pill
 * 2. Wide rounded-3xl 01-02-03 glass banner backed by /bg/ocean-card-bg.webp
 *    with an offset double-border ghost frame & tap-to-hear voice triggers
 * 3. 3-column offset-frame showcase cards (01 / 02 / 03) with tilted
 *    translucent hairline outer frames that straighten & lift on hover
 * 4. Collapsible phone permissions setup card
 */

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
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
    <div className="max-w-5xl mx-auto space-y-10 sm:space-y-12 pt-3 sm:pt-6 pb-6">
      {/* HERO: Dramatic Centered Glowing Stacked Display Title + Circular CTA Orb */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center text-center px-2 pt-2 sm:pt-4 space-y-5 sm:space-y-6"
      >
        {/* Active Boat Pill */}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[rgba(6,20,42,0.58)] backdrop-blur-lg border border-sky-200/28 shadow-[0_0_24px_-8px_rgba(56,189,248,0.35)] [.daylight-harbor_&]:bg-white/90 [.daylight-harbor_&]:border-sky-700/25">
          <Ship className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-sky-200/90 [.daylight-harbor_&]:text-[#075985]">
            {t('yourBoat', currentLanguage)}:
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[var(--fg)]">
            {boatDisplayName(activeBoat)}
          </span>
          {onOpenGallery && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('TAP');
                onOpenGallery();
              }}
              className="ml-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-400/18 hover:bg-sky-400/30 border border-sky-300/40 text-[#E0F2FE] [.daylight-harbor_&]:bg-sky-100 [.daylight-harbor_&]:text-[#0C4A6E] cursor-pointer transition-colors"
            >
              {t('changeBoat', currentLanguage)}
            </button>
          )}
        </div>

        {/* Stacked Glowing Display Title */}
        <div className="space-y-1">
          <h1 className="m-0 font-extrabold tracking-[-0.03em] leading-[0.94] abyssal-text-glow">
            <span className="block text-[clamp(3.2rem,9vw,6.2rem)] uppercase text-[#F0F9FF] [.daylight-harbor_&]:text-[#0B1B2B] tracking-[0.06em]">
              NEER
            </span>
            <span className="block text-[clamp(2.8rem,7.8vw,5.4rem)] text-transparent bg-clip-text bg-gradient-to-r from-[#E0F2FE] via-[#38BDF8] to-[#22D3EE] [.daylight-harbor_&]:from-[#0369A1] [.daylight-harbor_&]:to-[#0891B2]">
              Vahak.
            </span>
          </h1>
          <p className="max-w-lg mx-auto text-sm sm:text-base font-medium text-sky-100/85 [.daylight-harbor_&]:text-[#334155] pt-2 m-0">
            {t('decisionAidSimple', currentLanguage)} · {boatDisplayName(activeBoat)}
          </p>
        </div>

        {/* Glowing Circular Primary CTA Orb + Secondary Voice Pill */}
        <div className="flex flex-col items-center gap-4 pt-1">
          <motion.button
            type="button"
            onClick={handleStart}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="abyssal-cta-orb w-36 h-36 sm:w-40 sm:h-40 rounded-full text-white flex flex-col items-center justify-center gap-1.5 px-4 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300/80"
          >
            <CheckCircle2 className="w-7 h-7 shrink-0 drop-shadow" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold leading-tight tracking-tight drop-shadow">
              {t('startSafetyCheck', currentLanguage)}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0 opacity-90" aria-hidden="true" />
          </motion.button>

          <ActionButton
            variant="secondary"
            size="md"
            onClick={handleHowToUse}
            className="min-h-[48px] px-5 rounded-full"
          >
            <HelpCircle className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985] shrink-0" aria-hidden="true" />
            <span>{t('howToUseVoice', currentLanguage)}</span>
            <Volume2 className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985] shrink-0" aria-hidden="true" />
          </ActionButton>
        </div>
      </motion.section>

      {/* 01-02-03 GLASS BANNER: Backed by /bg/ocean-card-bg.webp with Offset Double-Border Ghost Frame */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative"
      >
        {/* Offset Double-Border Ghost Frame Underneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 sm:translate-x-3 sm:translate-y-3 rounded-3xl border border-sky-200/28 bg-sky-400/[0.03]"
        />

        <div className="relative rounded-3xl overflow-hidden border border-sky-200/32 shadow-[0_20px_54px_-18px_rgba(0,0,0,0.78)]">
          {/* Card Background Image */}
          <img
            src="/bg/ocean-card-bg.webp"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-60 [.daylight-harbor_&]:opacity-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#020814]/82 via-[#04152D]/68 to-[#062844]/76 [.daylight-harbor_&]:from-white/88 [.daylight-harbor_&]:to-sky-100/90"
          />

          <div className="relative z-10 p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-[#7DD3FC] [.daylight-harbor_&]:text-[#075985] m-0">
                {t('trafficTitle', currentLanguage)}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-400/15 border border-sky-300/35 text-[#E0F2FE] [.daylight-harbor_&]:bg-sky-100 [.daylight-harbor_&]:text-[#0C4A6E]">
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('tapToHear', currentLanguage)}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* 01 Safe to Go */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('SUCCESS');
                  speakPhrase(t('trafficGreen', currentLanguage));
                }}
                className="group min-h-[96px] p-4 rounded-2xl border border-emerald-400/45 bg-[rgba(6,44,28,0.68)] hover:bg-[rgba(8,64,38,0.82)] backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_26px_-8px_rgba(34,197,94,0.55)] cursor-pointer [.daylight-harbor_&]:bg-[#DCFCE7] [.daylight-harbor_&]:text-[#14532D] [.daylight-harbor_&]:border-[#15803D]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-emerald-300/90 [.daylight-harbor_&]:text-[#15803D]">
                    01
                  </span>
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 [.daylight-harbor_&]:text-[#15803D]" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#DCFCE7] [.daylight-harbor_&]:text-[#14532D] leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolSafe', currentLanguage)}</span>
                    {t('safeToGoTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-emerald-300/80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 02 Be Careful */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('WARNING');
                  speakPhrase(t('trafficYellow', currentLanguage));
                }}
                className="group min-h-[96px] p-4 rounded-2xl border border-amber-400/50 bg-[rgba(58,32,6,0.72)] hover:bg-[rgba(78,44,8,0.86)] backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_26px_-8px_rgba(245,158,11,0.55)] cursor-pointer [.daylight-harbor_&]:bg-[#FEF3C7] [.daylight-harbor_&]:text-[#78350F] [.daylight-harbor_&]:border-[#B45309]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-amber-300/90 [.daylight-harbor_&]:text-[#B45309]">
                    02
                  </span>
                  <AlertTriangle className="w-5 h-5 text-amber-400 [.daylight-harbor_&]:text-[#B45309]" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#FEF3C7] [.daylight-harbor_&]:text-[#78350F] leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolCaution', currentLanguage)}</span>
                    {t('beCarefulTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-amber-300/80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 03 Danger — Do Not Sail */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('DANGER');
                  speakPhrase(t('trafficRed', currentLanguage));
                }}
                className="group min-h-[96px] p-4 rounded-2xl border border-red-400/55 bg-[rgba(68,14,19,0.74)] hover:bg-[rgba(92,18,24,0.88)] backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_26px_-8px_rgba(239,68,68,0.6)] cursor-pointer [.daylight-harbor_&]:bg-[#FEE2E2] [.daylight-harbor_&]:text-[#7F1D1D] [.daylight-harbor_&]:border-[#B91C1C]"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-red-300/90 [.daylight-harbor_&]:text-[#B91C1C]">
                    03
                  </span>
                  <OctagonX className="w-5 h-5 text-red-400 [.daylight-harbor_&]:text-[#B91C1C]" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-[#FEE2E2] [.daylight-harbor_&]:text-[#7F1D1D] leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolDanger', currentLanguage)}</span>
                    {t('dangerDoNotSailTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-red-300/80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* OFFSET-FRAME SHOWCASE CARDS (01 / 02 / 03): Tilted Translucent Hairline Outer Frames */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 pt-2"
      >
        {/* 01 — Your Selected Boat */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card h-full p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-extrabold tracking-widest text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">
                01
              </span>
              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="text-xs font-bold text-[#7DD3FC] hover:text-white [.daylight-harbor_&]:text-[#075985] cursor-pointer"
                >
                  {t('changeBoat', currentLanguage)} →
                </button>
              )}
            </div>

            <ResilientBoatImage
              src={activeBoat.image || '/boats/hodi.webp?v=5'}
              alt={boatDisplayName(activeBoat)}
              currentLanguage={currentLanguage}
              className="aspect-[16/10] w-full rounded-xl border border-sky-200/20 bg-[#020c1b]/80"
            />

            <div className="mt-auto space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300/80 [.daylight-harbor_&]:text-[#0369A1]">
                {t('yourBoat', currentLanguage)}
              </div>
              <h3 className="text-lg font-extrabold text-[var(--fg)] m-0 leading-snug">
                {boatDisplayName(activeBoat)}
              </h3>
            </div>
          </div>
        </div>

        {/* 02 — Sea & Wave Check */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card h-full p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-extrabold tracking-widest text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">
                02
              </span>
              <Waves className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]" aria-hidden="true" />
            </div>

            <WeatherWidget
              currentLanguage={currentLanguage}
              weather={weather}
              loading={weatherLoading}
              onRefresh={onRefreshWeather}
              onOpenPermissions={
                permissions && onPermissionsChange ? () => setShowPermissions(true) : undefined
              }
            />
          </div>
        </div>

        {/* 03 — Offline Marine Compass Slot */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card h-full p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-extrabold tracking-widest text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">
                03
              </span>
              <Compass className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]" aria-hidden="true" />
            </div>

            {compassSlot ?? (
              <MarineCompass
                currentLanguage={currentLanguage}
                weather={weather}
                compact
                className="flex-1 justify-center"
              />
            )}
          </div>
        </div>
      </motion.section>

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
            className="apple-glass-card w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-extrabold text-[var(--fg)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985] shrink-0" aria-hidden="true" />
              <span>{t('permTitle', currentLanguage)}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--muted)]">
                {[permissions.location, permissions.camera, permissions.notifications].filter(
                  (s) => s === 'granted'
                ).length}
                /3 {t('permAllowed', currentLanguage)}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-[var(--muted)] transition-transform duration-200',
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
