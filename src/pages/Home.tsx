/**
 * NeerVahak - Home Page
 * Unified frosted ocean glass UI crafted simultaneously for kids, low-literacy
 * fishermen (big icons, 3D craft images, traffic-light audio cues, 64px targets),
 * and coastal engineers.
 */

import { useEffect, useState, type ReactNode } from 'react';
import type { BoatSpec } from '../engine/types';
import { boats } from '../data/boats.json';
import {
  Ship,
  Scale,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  OctagonX,
  Compass,
  History,
  HelpCircle,
  Wrench,
  BookOpen,
  Play,
  Images,
  Sparkles,
  WifiOff,
  Languages,
  Smartphone,
} from 'lucide-react';
import {
  LiquidWaterLayout,
  HeroSection,
  PageContent,
  FooterLayout,
  WaterCard,
  WaterButton,
  AnimatedBoat3D,
  VesselDeckSection,
} from '../components';
import { LanguageSelector } from '../components/LanguageSelector';
import {
  isVoiceMuted,
  speakWithFallback,
  subscribeVoiceMute,
  toggleVoiceMuted,
  type LangCode,
} from '../utils/voice';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface HomeProps {
  currentLanguage: string;
  onLanguageChange?: (lang: string) => void;
  onSelectBoat: (boat: BoatSpec) => void;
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
  onLanguageChange,
  onSelectBoat,
  onOpenDemo,
  onOpenStudio,
  onOpenAbout,
  onOpenGallery,
  onOpenFAQ,
  onOpenHistory,
  onOpenRegionGuide,
  customBoats = [],
}: HomeProps): ReactNode {
  const allBoats = [..._boats, ...customBoats];
  const defaultBoat = allBoats[0] ?? _boats[0];
  const lang = currentLanguage as LangCode;
  const [muted, setMuted] = useState(() => isVoiceMuted());

  useEffect(() => {
    return subscribeVoiceMute(setMuted);
  }, []);

  const speakPhrase = (text: string) => {
    void speakWithFallback(text, lang);
  };

  const scrollToDeck = () => {
    document.getElementById('vessel-deck-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <LiquidWaterLayout backgroundVariant="ocean" className="text-white">
      {/* Unified Floating Ocean Glass Navbar (Zero Day/Night Toggle) */}
      <header className="sticky top-3 z-40 max-w-6xl mx-auto px-4 pt-3">
        <nav
          aria-label="Primary Navigation"
          className="liquid-glass-ocean rounded-full px-3 sm:px-5 py-2 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-cyan-600 flex items-center justify-center shadow-lg shadow-sky-500/25 shrink-0">
              <Ship className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-white block truncate">
                {t('appName', currentLanguage)}
              </span>
              <span className="hidden md:block text-[11px] font-medium text-sky-200/80 truncate">
                {t('preDepartureBadge', currentLanguage)}
              </span>
            </div>
          </div>

          {/* Desktop Quick Links */}
          <div className="hidden lg:flex items-center gap-1">
            {onOpenGallery && (
              <button
                type="button"
                onClick={onOpenGallery}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-sky-100/90 hover:text-white hover:bg-white/10 transition-colors"
              >
                {t('gallery', currentLanguage)}
              </button>
            )}
            {onOpenRegionGuide && (
              <button
                type="button"
                onClick={onOpenRegionGuide}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-sky-100/90 hover:text-white hover:bg-white/10 transition-colors"
              >
                {t('regionGuide', currentLanguage)}
              </button>
            )}
            {onOpenHistory && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-sky-100/90 hover:text-white hover:bg-white/10 transition-colors"
              >
                {t('history', currentLanguage)}
              </button>
            )}
            {onOpenFAQ && (
              <button
                type="button"
                onClick={onOpenFAQ}
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-sky-100/90 hover:text-white hover:bg-white/10 transition-colors"
              >
                {t('faq', currentLanguage)}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted(toggleVoiceMuted())}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute audio alerts' : 'Mute audio alerts'}
              title={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
              className={`min-h-[44px] px-3.5 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all backdrop-blur-xl ${
                muted
                  ? 'bg-red-500/20 hover:bg-red-500/30 border-red-400/45 text-red-100'
                  : 'bg-white/10 hover:bg-white/18 border-white/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
              }`}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-red-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-300" />
              )}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
            </button>

            {onLanguageChange && (
              <LanguageSelector
                currentLanguage={currentLanguage}
                onChange={onLanguageChange}
              />
            )}
          </div>
        </nav>
      </header>

      {/* Spacious Interactive 3D Hero */}
      <HeroSection className="pt-8 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy & Big Touch CTAs */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-100 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>{t('preDepartureBadge', currentLanguage)}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]">
              {t('safetyCheck', currentLanguage)}
            </h1>

            <p className="text-base sm:text-lg text-sky-100/85 max-w-xl mx-auto lg:mx-0">
              {t('description', currentLanguage)}
            </p>

            {/* Primary 64px Glove-Friendly CTA Row */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <WaterButton
                variant="primary"
                size="lg"
                haptic
                onClick={() => onSelectBoat(defaultBoat)}
                className="shadow-xl shadow-sky-500/30"
              >
                <Ship className="w-5 h-5" />
                <span>{t('checkStability', currentLanguage)}</span>
              </WaterButton>

              <WaterButton
                variant="outline"
                size="lg"
                onClick={() =>
                  speakPhrase(
                    `${t('howItWorks', currentLanguage)}. ${t('stepGuide1Title', currentLanguage)}. ${t('stepGuide2Title', currentLanguage)}. ${t('stepGuide3Title', currentLanguage)}`
                  )
                }
                className="text-white border-white/30 bg-white/10"
              >
                <Volume2 className="w-5 h-5 text-sky-300" />
                <span>{t('listen', currentLanguage)}</span>
              </WaterButton>

              {onOpenDemo && (
                <WaterButton
                  variant="secondary"
                  size="lg"
                  onClick={onOpenDemo}
                  className="bg-white/12 text-white border-white/25"
                >
                  <Play className="w-4 h-4 text-emerald-300" />
                  <span>{t('demo', currentLanguage)}</span>
                </WaterButton>
              )}
            </div>

            {/* Clean Trust Badges (Icons + Short Labels) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="liquid-glass-ocean rounded-2xl p-3 text-left">
                <Ship className="w-4 h-4 text-sky-300 mb-1" />
                <div className="text-lg font-extrabold text-white tabular-nums">
                  {allBoats.length}
                </div>
                <div className="text-[11px] text-sky-100/75 leading-tight whitespace-pre-line">
                  {t('statCrafts', currentLanguage)}
                </div>
              </div>
              <div className="liquid-glass-ocean rounded-2xl p-3 text-left">
                <Languages className="w-4 h-4 text-emerald-300 mb-1" />
                <div className="text-lg font-extrabold text-white tabular-nums">7</div>
                <div className="text-[11px] text-sky-100/75 leading-tight whitespace-pre-line">
                  {t('statLanguages', currentLanguage)}
                </div>
              </div>
              <div className="liquid-glass-ocean rounded-2xl p-3 text-left">
                <WifiOff className="w-4 h-4 text-amber-300 mb-1" />
                <div className="text-lg font-extrabold text-white tabular-nums">100%</div>
                <div className="text-[11px] text-sky-100/75 leading-tight whitespace-pre-line">
                  {t('statOffline', currentLanguage)}
                </div>
              </div>
              <div className="liquid-glass-ocean rounded-2xl p-3 text-left">
                <Smartphone className="w-4 h-4 text-cyan-300 mb-1" />
                <div className="text-lg font-extrabold text-white tabular-nums">0</div>
                <div className="text-[11px] text-sky-100/75 leading-tight whitespace-pre-line">
                  {t('statHardware', currentLanguage)}
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive 3D Craft Stage (4 User-Uploaded GLB Models) */}
          <div className="lg:col-span-6">
            <WaterCard className="liquid-glass-ocean p-3 sm:p-4 text-white border-white/20">
              <div className="flex items-center justify-between px-2 pb-2">
                <div>
                  <div className="text-sm font-bold text-white">
                    {t('allCrafts3D', currentLanguage)}
                  </div>
                  <div className="text-xs text-sky-200/80">
                    {t('fleetSubtitle', currentLanguage)}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-400/20 border border-sky-300/30 text-sky-100">
                  3D
                </span>
              </div>
              <AnimatedBoat3D model={defaultBoat} figureId="fishing-boat" showFigureSwitcher />
            </WaterCard>
          </div>
        </div>
      </HeroSection>

      {/* Main Content */}
      <PageContent className="space-y-14">
        {/* Kid & Illiterate-First 3-Tap Visual Guide */}
        <section aria-labelledby="how-it-works-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="how-it-works-heading"
              className="text-2xl sm:text-3xl font-extrabold text-white"
            >
              {t('howItWorks', currentLanguage)}
            </h2>
            <button
              type="button"
              onClick={() =>
                speakPhrase(
                  `${t('stepGuide1Title', currentLanguage)}. ${t('stepGuide1Desc', currentLanguage)}. ${t('stepGuide2Title', currentLanguage)}. ${t('stepGuide2Desc', currentLanguage)}. ${t('stepGuide3Title', currentLanguage)}. ${t('stepGuide3Desc', currentLanguage)}`
                )
              }
              className="min-h-[48px] px-4 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              <Volume2 className="w-4 h-4 text-sky-300" />
              <span>{t('listen', currentLanguage)}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <WaterCard
              interactive
              onClick={scrollToDeck}
              className="liquid-glass-ocean text-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl bg-sky-400/25 border border-sky-300/40 flex items-center justify-center">
                  <Ship className="w-7 h-7 text-sky-200" />
                </div>
                <span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-sm tabular-nums">
                  1
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-white mb-1">
                {t('stepGuide1Title', currentLanguage)}
              </h3>
              <p className="text-sm text-sky-100/80 mb-0">
                {t('stepGuide1Desc', currentLanguage)}
              </p>
            </WaterCard>

            <WaterCard
              interactive
              onClick={() => onSelectBoat(defaultBoat)}
              className="liquid-glass-ocean text-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/25 border border-amber-300/40 flex items-center justify-center">
                  <Scale className="w-7 h-7 text-amber-200" />
                </div>
                <span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-sm tabular-nums">
                  2
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-white mb-1">
                {t('stepGuide2Title', currentLanguage)}
              </h3>
              <p className="text-sm text-sky-100/80 mb-0">
                {t('stepGuide2Desc', currentLanguage)}
              </p>
            </WaterCard>

            <WaterCard
              interactive
              onClick={() => (onOpenDemo ? onOpenDemo() : onSelectBoat(defaultBoat))}
              className="liquid-glass-ocean text-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-400/25 border border-emerald-300/40 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-200" />
                </div>
                <span className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-extrabold text-sm tabular-nums">
                  3
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-white mb-1">
                {t('stepGuide3Title', currentLanguage)}
              </h3>
              <p className="text-sm text-sky-100/80 mb-0">
                {t('stepGuide3Desc', currentLanguage)}
              </p>
            </WaterCard>
          </div>
        </section>

        {/* Interactive 3D Fan Deck -> Spread Grid of Real Boat Pictures */}
        <div id="vessel-deck-section">
          <VesselDeckSection
            boats={allBoats}
            currentLanguage={currentLanguage}
            onSelectBoat={onSelectBoat}
            onOpenDemo={onOpenDemo}
          />
        </div>

        {/* Universal Traffic Light Guide (Tap Any Light to Hear Audio) */}
        <section aria-labelledby="traffic-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="traffic-heading"
              className="text-2xl sm:text-3xl font-extrabold text-white"
            >
              {t('trafficTitle', currentLanguage)}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <WaterCard
              interactive
              onClick={() => speakPhrase(t('trafficGreen', currentLanguage))}
              className="liquid-glass-ocean text-white border-emerald-400/35 hover:border-emerald-300/70 p-5"
            >
              <div className="flex items-center gap-3.5 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/25 border border-emerald-400/50 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7 text-emerald-300" />
                </div>
                <div className="w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.9)]" />
                <Volume2 className="w-4 h-4 text-emerald-200/80 ml-auto" />
              </div>
              <p className="text-sm sm:text-base font-bold text-white mb-0">
                {t('trafficGreen', currentLanguage)}
              </p>
            </WaterCard>

            <WaterCard
              interactive
              onClick={() => speakPhrase(t('trafficYellow', currentLanguage))}
              className="liquid-glass-ocean text-white border-amber-400/35 hover:border-amber-300/70 p-5"
            >
              <div className="flex items-center gap-3.5 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/25 border border-amber-400/50 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-7 h-7 text-amber-300" />
                </div>
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.9)]" />
                <Volume2 className="w-4 h-4 text-amber-200/80 ml-auto" />
              </div>
              <p className="text-sm sm:text-base font-bold text-white mb-0">
                {t('trafficYellow', currentLanguage)}
              </p>
            </WaterCard>

            <WaterCard
              interactive
              onClick={() => speakPhrase(t('trafficRed', currentLanguage))}
              className="liquid-glass-ocean text-white border-red-400/35 hover:border-red-300/70 p-5"
            >
              <div className="flex items-center gap-3.5 mb-3">
                <div className="w-12 h-12 rounded-2xl bg-red-500/25 border border-red-400/50 flex items-center justify-center shrink-0">
                  <OctagonX className="w-7 h-7 text-red-300" />
                </div>
                <div className="w-3.5 h-3.5 rounded-full bg-red-400 shadow-[0_0_14px_rgba(248,113,113,0.9)]" />
                <Volume2 className="w-4 h-4 text-red-200/80 ml-auto" />
              </div>
              <p className="text-sm sm:text-base font-bold text-white mb-0">
                {t('trafficRed', currentLanguage)}
              </p>
            </WaterCard>
          </div>
        </section>

        {/* Clean Tools & Coastal Safety Hub */}
        <section aria-label="Coastal Safety Tools" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {onOpenGallery && (
            <WaterCard
              interactive
              onClick={onOpenGallery}
              className="liquid-glass-ocean text-white p-4 flex flex-col items-center text-center gap-2"
            >
              <Images className="w-6 h-6 text-sky-300" />
              <span className="text-sm font-bold">{t('gallery', currentLanguage)}</span>
            </WaterCard>
          )}
          {onOpenRegionGuide && (
            <WaterCard
              interactive
              onClick={onOpenRegionGuide}
              className="liquid-glass-ocean text-white p-4 flex flex-col items-center text-center gap-2"
            >
              <Compass className="w-6 h-6 text-cyan-300" />
              <span className="text-sm font-bold">{t('regionGuide', currentLanguage)}</span>
            </WaterCard>
          )}
          {onOpenHistory && (
            <WaterCard
              interactive
              onClick={onOpenHistory}
              className="liquid-glass-ocean text-white p-4 flex flex-col items-center text-center gap-2"
            >
              <History className="w-6 h-6 text-emerald-300" />
              <span className="text-sm font-bold">{t('history', currentLanguage)}</span>
            </WaterCard>
          )}
          {onOpenFAQ && (
            <WaterCard
              interactive
              onClick={onOpenFAQ}
              className="liquid-glass-ocean text-white p-4 flex flex-col items-center text-center gap-2"
            >
              <HelpCircle className="w-6 h-6 text-amber-300" />
              <span className="text-sm font-bold">{t('faq', currentLanguage)}</span>
            </WaterCard>
          )}
          {onOpenStudio && (
            <WaterCard
              interactive
              onClick={onOpenStudio}
              className="liquid-glass-ocean text-white p-4 flex flex-col items-center text-center gap-2 col-span-2 sm:col-span-1"
            >
              <Wrench className="w-6 h-6 text-indigo-300" />
              <span className="text-sm font-bold">{t('engineerMode', currentLanguage)}</span>
            </WaterCard>
          )}
        </section>
      </PageContent>

      {/* Clean Minimal Footer */}
      <FooterLayout className="text-center space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-sky-100/80">
          <span>{t('footerTagline', currentLanguage)}</span>
          {onOpenAbout && (
            <button
              type="button"
              onClick={onOpenAbout}
              className="inline-flex items-center gap-1 underline hover:text-white"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('about', currentLanguage)}</span>
            </button>
          )}
        </div>
        <p className="text-[11px] text-sky-200/60 max-w-2xl mx-auto">
          {t('decisionAidNotice', currentLanguage)}
        </p>
      </FooterLayout>
    </LiquidWaterLayout>
  );
}
