/**
 * NeerVahak - Deep Abyssal Ocean & Daylight Harbor Home Page
 * 1. Dramatic centered stacked display title ("NEER" / "Vahak.") + glowing
 *    circular primary CTA button ("Start Safety Check") + voice guide pill
 * 2. Wide rounded-3xl 01-02-03 glass banner backed by /bg/ocean-card-bg.webp
 *    with a tight symmetric offset ghost frame & tap-to-hear voice triggers
 * 3. Symmetric 3-column offset-frame showcase cards (01 / 02 / 03) with
 *    equal internal padding, visual balance, and zero dead space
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
    <div className="max-w-5xl mx-auto space-y-8 sm:space-y-10 pt-2 sm:pt-5 pb-6">
      {/* HERO: Dramatic Centered Glowing Stacked Display Title + Circular CTA Orb */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex flex-col items-center text-center px-2 pt-2 sm:pt-4 space-y-5 sm:space-y-6"
      >
        {/* Active Boat Pill */}
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 border border-slate-300 shadow-sm dark:bg-[rgba(6,20,42,0.62)] dark:backdrop-blur-lg dark:border-sky-200/28 dark:shadow-[0_0_24px_-8px_rgba(56,189,248,0.35)]">
          <Ship className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0369A1] dark:text-sky-200/90">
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
              className="ml-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#0284C7]/35 text-[#0C4A6E] dark:bg-sky-400/18 dark:hover:bg-sky-400/30 dark:border-sky-300/40 dark:text-[#E0F2FE] cursor-pointer transition-colors"
            >
              {t('changeBoat', currentLanguage)}
            </button>
          )}
        </div>

        {/* Stacked Glowing Display Title */}
        <div className="space-y-1">
          <h1 className="m-0 font-extrabold tracking-[-0.03em] leading-[0.94] abyssal-text-glow">
            <span className="block text-[clamp(3.2rem,9vw,6.2rem)] uppercase text-[#0B1B2B] dark:text-[#F0F9FF] tracking-[0.06em]">
              NEER
            </span>
            <span className="block text-[clamp(2.8rem,7.8vw,5.4rem)] text-transparent bg-clip-text bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0891B2] dark:from-[#E0F2FE] dark:via-[#38BDF8] dark:to-[#22D3EE]">
              Vahak.
            </span>
          </h1>
          <p className="max-w-lg mx-auto text-sm sm:text-base font-medium text-slate-600 dark:text-sky-100/85 pt-2 m-0">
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
            <HelpCircle className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t('howToUseVoice', currentLanguage)}</span>
            <Volume2 className="w-4 h-4 text-[#0369A1] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          </ActionButton>
        </div>
      </motion.section>

      {/* 01-02-03 GLASS BANNER: Tight Symmetric Offset Ghost Frame */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-3xl border border-[#0284C7]/20 bg-[#0284C7]/[0.04] dark:border-sky-200/24 dark:bg-sky-400/[0.03]"
        />

        <div className="relative rounded-3xl overflow-hidden border border-[#0284C7]/25 shadow-[0_14px_34px_-14px_rgba(2,132,199,0.22)] dark:border-sky-200/30 dark:shadow-[0_20px_54px_-18px_rgba(0,0,0,0.78)]">
          <img
            src="/bg/ocean-card-bg.webp"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-15 dark:opacity-58"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/92 via-[#F0F9FF]/90 to-[#E0F2FE]/92 dark:from-[#020814]/84 dark:via-[#04152D]/72 dark:to-[#062844]/78"
          />

          <div className="relative z-10 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.14em] text-[#0369A1] dark:text-[#7DD3FC] m-0">
                {t('trafficTitle', currentLanguage)}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#E0F2FE] border border-[#0284C7]/35 text-[#0C4A6E] dark:bg-sky-400/15 dark:border-sky-300/35 dark:text-[#E0F2FE]">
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
                className="group min-h-[92px] p-4 rounded-2xl border border-[#15803D] bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#14532D] dark:border-emerald-400/45 dark:bg-[rgba(6,44,28,0.72)] dark:hover:bg-[rgba(8,64,38,0.86)] dark:text-[#DCFCE7] dark:backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-[#15803D] dark:text-emerald-300/90">
                    01
                  </span>
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolSafe', currentLanguage)}</span>
                    {t('safeToGoTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 opacity-80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 02 Be Careful */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('WARNING');
                  speakPhrase(t('trafficYellow', currentLanguage));
                }}
                className="group min-h-[92px] p-4 rounded-2xl border border-[#B45309] bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#78350F] dark:border-amber-400/50 dark:bg-[rgba(58,32,6,0.74)] dark:hover:bg-[rgba(78,44,8,0.88)] dark:text-[#FEF3C7] dark:backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-[#B45309] dark:text-amber-300/90">
                    02
                  </span>
                  <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-amber-400" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolCaution', currentLanguage)}</span>
                    {t('beCarefulTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 opacity-80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>

              {/* 03 Danger — Do Not Sail */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('DANGER');
                  speakPhrase(t('trafficRed', currentLanguage));
                }}
                className="group min-h-[92px] p-4 rounded-2xl border border-[#B91C1C] bg-[#FEE2E2] hover:bg-[#FECACA] text-[#7F1D1D] dark:border-red-400/55 dark:bg-[rgba(68,14,19,0.76)] dark:hover:bg-[rgba(92,18,24,0.90)] dark:text-[#FEE2E2] dark:backdrop-blur-md text-left flex flex-col justify-between gap-2 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-xs font-extrabold tracking-widest text-[#B91C1C] dark:text-red-300/90">
                    03
                  </span>
                  <OctagonX className="w-5 h-5 text-[#B91C1C] dark:text-red-400" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold leading-tight">
                    <span aria-hidden="true" className="mr-1">{t('symbolDanger', currentLanguage)}</span>
                    {t('dangerDoNotSailTitle', currentLanguage)}
                  </span>
                  <Volume2 className="w-4 h-4 opacity-80 shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* SYMMETRIC 3-COLUMN SHOWCASE CARDS (01 / 02 / 03) */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 items-stretch"
      >
        {/* 01 — Your Selected Boat (Balanced photo + specs + direct CTA) */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-[#0369A1] dark:text-[#38BDF8]">
                <span>01</span>
                <span className="font-sans uppercase tracking-wider text-slate-600 dark:text-sky-200/80">
                  {t('yourBoat', currentLanguage)}
                </span>
              </span>
              {onOpenGallery && (
                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="text-xs font-bold text-[#0369A1] hover:text-[#0C4A6E] dark:text-[#7DD3FC] dark:hover:text-white cursor-pointer"
                >
                  {t('changeBoat', currentLanguage)} →
                </button>
              )}
            </div>

            <ResilientBoatImage
              src={activeBoat.image || '/boats/hodi.webp?v=5'}
              alt={boatDisplayName(activeBoat)}
              currentLanguage={currentLanguage}
              className="aspect-[16/10] w-full rounded-xl border border-slate-200 bg-slate-100 dark:border-sky-200/20 dark:bg-[#020c1b]/80"
            />

            <div className="space-y-2.5 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-sky-100 m-0 leading-snug">
                  {boatDisplayName(activeBoat)}
                </h3>
                {activeBoat.region && activeBoat.region.length > 0 && (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 m-0 mt-0.5 truncate">
                    {activeBoat.region.join(', ')}
                  </p>
                )}
              </div>

              {/* Quick Boat Specs & Capacity Badges */}
              <div className="grid grid-cols-3 gap-1.5 tabular-nums text-center">
                <div className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-300 flex items-center justify-center gap-0.5">
                    <Ruler className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>L×B</span>
                  </div>
                  <div className="text-xs font-mono font-extrabold text-slate-900 dark:text-sky-100 mt-0.5 whitespace-nowrap">
                    {activeBoat.L}×{activeBoat.B}m
                  </div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-300">
                    {t('draftLabel', currentLanguage)}
                  </div>
                  <div className="text-xs font-mono font-extrabold text-[#0369A1] dark:text-[#38BDF8] mt-0.5 whitespace-nowrap">
                    {activeBoat.T}m
                  </div>
                </div>
                <div className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-300">
                    {activeBoat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-sky-100 mt-0.5 truncate">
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
        </div>

        {/* 02 — Marine Weather (Embedded cleanly with zero double card border) */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-[#0369A1] dark:text-[#38BDF8]">
                <span>02</span>
              </span>
              <Waves className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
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
        </div>

        {/* 03 — Live Marine Compass & Return-to-Shore Navigator */}
        <div className="abyssal-showcase-group">
          <div className="abyssal-showcase-outer" />
          <div className="abyssal-showcase-inner apple-glass-card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold tracking-widest text-[#0369A1] dark:text-[#38BDF8]">
                <span>03</span>
              </span>
              <Compass className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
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
              <ShieldCheck className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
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
