/**
 * NeerVahak - Deep Abyssal Ocean Glassmorphism Home Page
 * 1. Centered single-line "NeerVahak" editorial display title with cyan glow,
 *    clearly visible volumetric ocean rays backdrop, sleek frosted circular CTA
 *    trigger ("Start Safety Check"), and frosted glass "How to Use (Voice)" pill
 * 2. Wide rounded-3xl 01-02-03 frosted ocean banner backed by /bg/ocean-card-bg.webp
 *    with crisp border-white/35 hairline border + offset translucent ghost border
 * 3. Symmetric 3-column frosted showcase cards (01 Your Boat / 02 Marine Weather /
 *    03 Marine Compass) with subtle tilted ghost outer frames that straighten on hover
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
    <div className="max-w-5xl mx-auto space-y-9 sm:space-y-12 pt-3 sm:pt-7 pb-8">
      {/* HERO: Single-Line Glowing "NeerVahak" Title + Visible Ocean Backdrop + Frosted Circular CTA */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center text-center px-2 pt-4 sm:pt-8 pb-2 space-y-6 sm:space-y-7"
      >
        {/* Active Boat Frosted Glass Pill */}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-[#071B33]/55 backdrop-blur-md border border-sky-200/30 text-white shadow-[0_0_24px_-8px_rgba(56,189,248,0.35)]">
          <Ship className="w-4 h-4 text-sky-300" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-sky-200/90">
            {t('yourBoat', currentLanguage)}:
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-white">
            {boatDisplayName(activeBoat)}
          </span>
          {onOpenGallery && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('TAP');
                onOpenGallery();
              }}
              className="ml-1 px-3 py-1 rounded-full text-[11px] font-bold bg-[#071B33]/70 backdrop-blur-md border border-sky-200/40 text-white hover:bg-sky-400/25 hover:border-sky-300/70 hover:shadow-[0_0_16px_rgba(56,189,248,0.32)] cursor-pointer transition-all"
            >
              {t('changeBoat', currentLanguage)}
            </button>
          )}
        </div>

        {/* Single-Line Editorial Display Title: NeerVahak */}
        <div className="space-y-2">
          <h1 className="m-0 font-extrabold tracking-[-0.025em] leading-none whitespace-nowrap text-[clamp(2.55rem,8.6vw,6rem)] text-white drop-shadow-[0_0_32px_rgba(56,189,248,0.55)]">
            NeerVahak
          </h1>
          <p className="max-w-lg mx-auto text-sm sm:text-base font-medium text-sky-100/90 drop-shadow-[0_2px_10px_rgba(2,8,20,0.85)] pt-1 m-0">
            {t('decisionAidSimple', currentLanguage)} · {boatDisplayName(activeBoat)}
          </p>
        </div>

        {/* Sleek Frosted Circular CTA Trigger + Frosted Voice Guide Pill */}
        <div className="flex flex-col items-center gap-4 pt-1">
          <motion.button
            type="button"
            onClick={handleStart}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="abyssal-cta-orb w-36 h-36 sm:w-40 sm:h-40 rounded-full text-white flex flex-col items-center justify-center gap-1.5 px-4 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-300/80 transition-all"
          >
            <CheckCircle2 className="w-7 h-7 shrink-0 text-sky-200 drop-shadow" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold leading-tight tracking-tight drop-shadow">
              {t('startSafetyCheck', currentLanguage)}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0 text-sky-200" aria-hidden="true" />
          </motion.button>

          <ActionButton
            variant="secondary"
            size="md"
            onClick={handleHowToUse}
            className="min-h-[48px] px-5 rounded-full"
          >
            <HelpCircle className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
            <span>{t('howToUseVoice', currentLanguage)}</span>
            <Volume2 className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
          </ActionButton>
        </div>
      </motion.section>

      {/* 01-02-03 FROSTED OCEAN BANNER: Backed by /bg/ocean-card-bg.webp + Offset Ghost Border */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative pb-2"
      >
        {/* Subtle Offset Translucent Ghost Border Underneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-y-2 scale-[0.985] rounded-3xl border border-white/20 bg-white/[0.02]"
        />

        <div className="relative rounded-3xl overflow-hidden border border-white/35 bg-[#04152D]/35 backdrop-blur-md shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75)]">
          <img
            src="/bg/ocean-card-bg.webp"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          {/* Light translucent tint so sunlit ocean rays & boat silhouette shine right through */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#021229]/45 via-[#031A38]/40 to-[#020B18]/[0.72]"
          />

          <div className="relative z-10 p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-sky-100 drop-shadow-[0_1px_6px_rgba(2,8,20,0.85)] m-0">
                {t('trafficTitle', currentLanguage)}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#071B33]/55 backdrop-blur-md border border-sky-200/35 text-white">
                <Volume2 className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                <span>{t('tapToHear', currentLanguage)}</span>
              </span>
            </div>

            {/* Vivid Frosted Traffic-Light 01 / 02 / 03 Cards over sunlit ocean glass */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* 01 Safe to Go */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('SUCCESS');
                  speakPhrase(t('trafficGreen', currentLanguage));
                }}
                className="group min-h-[108px] p-4 rounded-2xl border-2 border-emerald-400/85 bg-gradient-to-br from-emerald-500/45 via-emerald-600/35 to-emerald-950/65 backdrop-blur-md shadow-[0_0_24px_-6px_rgba(16,185,129,0.55),inset_0_1px_0_rgba(167,243,208,0.4)] hover:from-emerald-500/60 hover:via-emerald-600/45 hover:border-emerald-300 hover:shadow-[0_0_32px_rgba(52,211,153,0.65)] text-left flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow">
                    01
                  </span>
                  <span className="w-8 h-8 rounded-full bg-emerald-400/25 border border-emerald-300/70 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-emerald-200 drop-shadow" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight text-white drop-shadow">
                    <span aria-hidden="true" className="mr-1 text-emerald-200">{t('symbolSafe', currentLanguage)}</span>
                    {t('safeToGoTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-emerald-100 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 02 Be Careful */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('WARNING');
                  speakPhrase(t('trafficYellow', currentLanguage));
                }}
                className="group min-h-[108px] p-4 rounded-2xl border-2 border-amber-400/85 bg-gradient-to-br from-amber-500/45 via-amber-600/35 to-amber-950/65 backdrop-blur-md shadow-[0_0_24px_-6px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(253,230,138,0.4)] hover:from-amber-500/60 hover:via-amber-600/45 hover:border-amber-300 hover:shadow-[0_0_32px_rgba(251,191,36,0.65)] text-left flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow">
                    02
                  </span>
                  <span className="w-8 h-8 rounded-full bg-amber-400/25 border border-amber-300/70 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-amber-200 drop-shadow" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight text-white drop-shadow">
                    <span aria-hidden="true" className="mr-1 text-amber-200">{t('symbolCaution', currentLanguage)}</span>
                    {t('beCarefulTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-amber-100 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 03 Danger — Do Not Sail */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('DANGER');
                  speakPhrase(t('trafficRed', currentLanguage));
                }}
                className="group min-h-[108px] p-4 rounded-2xl border-2 border-rose-500/85 bg-gradient-to-br from-rose-500/[0.48] via-red-600/[0.38] to-rose-950/70 backdrop-blur-md shadow-[0_0_24px_-6px_rgba(244,63,94,0.6),inset_0_1px_0_rgba(254,205,211,0.4)] hover:from-rose-500/65 hover:via-red-600/50 hover:border-rose-300 hover:shadow-[0_0_32px_rgba(251,113,133,0.7)] text-left flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow">
                    03
                  </span>
                  <span className="w-8 h-8 rounded-full bg-rose-500/30 border border-rose-300/75 flex items-center justify-center">
                    <OctagonX className="w-5 h-5 text-rose-200 drop-shadow" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight text-white drop-shadow">
                    <span aria-hidden="true" className="mr-1 text-rose-200">{t('symbolDanger', currentLanguage)}</span>
                    {t('dangerDoNotSailTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 text-rose-100 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* SYMMETRIC 3-COLUMN SHOWCASE CARDS (01 / 02 / 03) with Tilted Translucent Ghost Outer Frames */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 items-stretch"
      >
        {/* 01 — Your Selected Boat */}
        <motion.div
          className="group relative h-full"
          initial="rest"
          whileHover="hover"
        >
          <motion.div
            aria-hidden="true"
            variants={{ rest: { rotate: -3 }, hover: { rotate: 0 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-white/[0.18] bg-sky-300/[0.03]"
          />
          <div className="relative h-full rounded-2xl border border-white/30 bg-[#071B33]/55 backdrop-blur-xl shadow-[0_16px_42px_-14px_rgba(0,0,0,0.72)] p-4 sm:p-5 flex flex-col gap-3 transition-colors duration-200 group-hover:border-sky-200/55">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-sky-300">
                <span>01</span>
                <span className="font-sans uppercase tracking-wider text-sky-100/85">
                  {t('yourBoat', currentLanguage)}
                </span>
              </span>
              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="text-xs font-bold text-sky-200 hover:text-white cursor-pointer transition-colors"
                >
                  {t('changeBoat', currentLanguage)} →
                </button>
              )}
            </div>

            <ResilientBoatImage
              src={activeBoat.image || '/boats/hodi.webp?v=5'}
              alt={boatDisplayName(activeBoat)}
              currentLanguage={currentLanguage}
              className="aspect-[16/10] w-full rounded-xl border border-white/20 bg-[#020C1B]/75"
            />

            <div className="space-y-2.5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white m-0 leading-snug">
                  {boatDisplayName(activeBoat)}
                </h3>
                {activeBoat.region && activeBoat.region.length > 0 && (
                  <p className="text-xs font-medium text-sky-100/75 m-0 mt-0.5 truncate">
                    {activeBoat.region.join(', ')}
                  </p>
                )}
              </div>

              {/* Quick Boat Specs & Capacity Badges */}
              <div className="grid grid-cols-3 gap-1.5 tabular-nums text-center">
                <div className="px-2 py-2 rounded-xl bg-[#041226]/65 border border-sky-200/20">
                  <div className="text-[10px] font-bold uppercase text-sky-200/80 flex items-center justify-center gap-0.5">
                    <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>L×B</span>
                  </div>
                  <div className="text-xs font-mono font-extrabold text-white mt-0.5 whitespace-nowrap">
                    {activeBoat.L}×{activeBoat.B}m
                  </div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-[#041226]/65 border border-sky-200/20">
                  <div className="text-[10px] font-bold uppercase text-sky-200/80">
                    {t('draftLabel', currentLanguage)}
                  </div>
                  <div className="text-xs font-mono font-extrabold text-sky-300 mt-0.5 whitespace-nowrap">
                    {activeBoat.T}m
                  </div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-[#041226]/65 border border-sky-200/20">
                  <div className="text-[10px] font-bold uppercase text-sky-200/80">
                    {activeBoat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                  </div>
                  <div className="text-xs font-extrabold text-white mt-0.5 truncate">
                    {t(getBoatSizeKey(activeBoat.L), currentLanguage)}
                  </div>
                </div>
              </div>

              <ActionButton
                variant="primary"
                size="md"
                fullWidth
                onClick={handleStart}
                className="mt-auto min-h-[46px] rounded-xl text-sm font-extrabold"
              >
                <span>{t('checkStability', currentLanguage)}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </ActionButton>
            </div>
          </div>
        </motion.div>

        {/* 02 — Marine Weather */}
        <motion.div
          className="group relative h-full"
          initial="rest"
          whileHover="hover"
        >
          <motion.div
            aria-hidden="true"
            variants={{ rest: { rotate: -3 }, hover: { rotate: 0 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-white/[0.18] bg-sky-300/[0.03]"
          />
          <div className="relative h-full rounded-2xl border border-white/30 bg-[#071B33]/55 backdrop-blur-xl shadow-[0_16px_42px_-14px_rgba(0,0,0,0.72)] p-4 sm:p-5 flex flex-col gap-3 transition-colors duration-200 group-hover:border-sky-200/55">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-sky-300">
                <span>02</span>
              </span>
              <Waves className="w-4 h-4 text-sky-300" aria-hidden="true" />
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
        </motion.div>

        {/* 03 — Live Marine Compass & Return-to-Shore Navigator */}
        <motion.div
          className="group relative h-full"
          initial="rest"
          whileHover="hover"
        >
          <motion.div
            aria-hidden="true"
            variants={{ rest: { rotate: -3 }, hover: { rotate: 0 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-white/[0.18] bg-sky-300/[0.03]"
          />
          <div className="relative h-full rounded-2xl border border-white/30 bg-[#071B33]/55 backdrop-blur-xl shadow-[0_16px_42px_-14px_rgba(0,0,0,0.72)] p-4 sm:p-5 flex flex-col gap-3 transition-colors duration-200 group-hover:border-sky-200/55">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-sky-300">
                <span>03</span>
              </span>
              <Compass className="w-4 h-4 text-sky-300" aria-hidden="true" />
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
        </motion.div>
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
            className="apple-glass-card w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-extrabold text-white hover:border-sky-300/60 cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-sky-300 shrink-0" aria-hidden="true" />
              <span>{t('permTitle', currentLanguage)}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="text-xs font-bold text-sky-100/80">
                {[permissions.location, permissions.camera, permissions.notifications].filter(
                  (s) => s === 'granted'
                ).length}
                /3 {t('permAllowed', currentLanguage)}
              </span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-sky-200 transition-transform duration-200',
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
