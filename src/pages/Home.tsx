/**
 * NeerVahak - Landing / Home Page
 * Visual-First & Voice-First Design with Liquid Water UI/UX System,
 * refined maritime typography/palettes, 7-language & voice-pack switching,
 * and interactive 3D GLB boat figures.
 */

import type { ReactNode } from 'react';
import type { BoatSpec } from '../engine/types';
import { boats } from '../data/boats.json';
import {
  Ship, MapPin, BookOpen, HelpCircle, History as HistoryIcon,
  Waves, Compass, Volume2, Sun,
  ChevronDown, Menu
} from 'lucide-react';
import {
  LiquidWaterLayout,
  HeroSection,
  PageContent,
  FooterLayout,
  WaveAccent,
  WaterCard,
  WaterButton,
  WaveDivider,
  AnimatedBoat3D,
} from '../components';
import { LanguageSelector } from '../components/LanguageSelector';
import { speakWithFallback, type LangCode } from '../utils/voice';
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
  const heroBoat = allBoats[0];

  const stats = [
    { value: '8', label: t('statCrafts', currentLanguage) },
    { value: '7', label: t('statLanguages', currentLanguage) },
    { value: '100%', label: t('statOffline', currentLanguage) },
    { value: '₹0', label: t('statHardware', currentLanguage) },
  ];

  const header = (
    <header className="fixed top-3 left-3 right-3 z-50 flex flex-wrap justify-between items-center gap-2 max-w-7xl mx-auto px-3 py-2 rounded-2xl bg-navy-950/55 border border-sea-400/20 backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <div className="w-11 h-11 rounded-xl bg-sea-500/20 border border-sea-400/35 flex items-center justify-center">
          <Ship className="w-5 h-5 text-sea-300" />
        </div>
        <span className="font-display font-extrabold tracking-tight text-white text-base hidden sm:inline">
          {t('appName', currentLanguage)}
        </span>
        {onOpenAbout && (
          <WaterButton
            variant="secondary"
            size="sm"
            onClick={onOpenAbout}
            className="rounded-xl"
          >
            <Menu className="w-4 h-4" />
            <span className="hidden sm:inline">{t('more', currentLanguage)}</span>
            <ChevronDown className="w-3 h-3" />
          </WaterButton>
        )}
      </div>

      <div className="flex items-center gap-2">
        <WaterButton
          variant="secondary"
          size="sm"
          onClick={() => {
            document.documentElement.classList.toggle('high-contrast');
            void speakWithFallback('sunlight_mode', (currentLanguage || 'en') as LangCode);
          }}
          aria-label="Toggle Sunlight Mode"
        >
          <Sun className="w-4 h-4 text-harbor-400" />
          <span className="hidden sm:inline">{t('sunlight', currentLanguage)}</span>
        </WaterButton>

        <WaterButton
          variant="secondary"
          size="sm"
          onClick={() => void speakWithFallback('greeting', (currentLanguage || 'en') as LangCode)}
          aria-label="Play voice greeting"
        >
          <Volume2 className="w-4 h-4 text-sea-300" />
          <span className="hidden sm:inline">{t('listen', currentLanguage)}</span>
        </WaterButton>

        {onLanguageChange && (
          <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
        )}
      </div>
    </header>
  );

  return (
    <LiquidWaterLayout
      backgroundVariant="ocean"
      showHero={true}
      heroBadge={t('preDepartureBadge', currentLanguage)}
      heroTitle={t('safetyCheck', currentLanguage)}
      heroSubtitle={t('description', currentLanguage)}
      header={header}
    >
      <HeroSection>
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-widest text-sea-300 mb-2">
            {t('allCrafts3D', currentLanguage)} • {t('fleetSubtitle', currentLanguage)}
          </p>
          <AnimatedBoat3D model={heroBoat} showFigureSwitcher />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <WaterButton
            variant="primary"
            size="lg"
            haptic
            onClick={() => onSelectBoat(heroBoat)}
          >
            <Ship className="w-5 h-5" />
            {t('getStarted', currentLanguage)}
          </WaterButton>

          {onOpenGallery && (
            <WaterButton
              variant="outline"
              size="lg"
              onClick={onOpenGallery}
              className="border-sea-300/50 text-sea-100 hover:bg-sea-400/15"
            >
              <MapPin className="w-5 h-5" />
              {t('gallery', currentLanguage)}
            </WaterButton>
          )}

          {onOpenStudio && (
            <WaterButton
              variant="secondary"
              size="lg"
              onClick={onOpenStudio}
              className="border-sea-400/35 text-sea-100"
            >
              <Compass className="w-5 h-5" />
              {t('engineerMode', currentLanguage)}
            </WaterButton>
          )}
        </div>
      </HeroSection>

      <WaveDivider color="sky" height="md" />

      <PageContent>
        {/* Traffic-Light Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
            <WaterCard key={idx} className="text-center">
              <div
                className={`text-3xl font-extrabold mb-1.5 tabular-nums ${
                  stat.value === '8'
                    ? 'text-reef-400'
                    : stat.value === '100%' || stat.value === '7'
                    ? 'text-sea-300'
                    : 'text-harbor-400'
                }`}
              >
                {stat.value}
              </div>
              <div className="text-xs text-slate-200 whitespace-pre-line font-semibold">
                {stat.label}
              </div>
            </WaterCard>
          ))}
        </section>

        <WaveDivider color="cyan" height="sm" direction="up" />

        {/* Quick Access Grid (64px+ Glove-Friendly Cards) */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { icon: BookOpen, label: t('about', currentLanguage), onClick: onOpenAbout },
            { icon: Ship, label: t('quickCheck', currentLanguage), onClick: () => onSelectBoat(heroBoat) },
            { icon: MapPin, label: t('gallery', currentLanguage), onClick: onOpenGallery },
            { icon: HelpCircle, label: t('faq', currentLanguage), onClick: onOpenFAQ },
            { icon: HistoryIcon, label: t('history', currentLanguage), onClick: onOpenHistory },
            { icon: Waves, label: t('regionGuide', currentLanguage), onClick: onOpenRegionGuide },
          ]
            .filter((item) => item.onClick)
            .map((item, idx) => (
              <WaterCard
                key={idx}
                onClick={item.onClick}
                interactive
                aria-label={item.label}
                className="text-center flex flex-col items-center justify-center"
              >
                <div className="w-12 h-12 mx-auto rounded-xl bg-sea-500/20 border border-sea-400/30 flex items-center justify-center mb-3">
                  <item.icon className="w-6 h-6 text-sea-300" />
                </div>
                <h3 className="font-bold text-sm text-sea-100 m-0">{item.label}</h3>
                <p className="text-xs text-slate-300 mt-1 mb-0">
                  {t('open', currentLanguage)}
                </p>
              </WaterCard>
            ))}
        </section>

        <WaveDivider color="teal" height="sm" />

        {/* Boat Selector */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-xl font-extrabold text-white m-0">
              {t('selectBoat', currentLanguage)}
            </h2>
            {onOpenDemo && (
              <WaterButton variant="outline" size="sm" onClick={onOpenDemo}>
                {t('demo', currentLanguage)}
              </WaterButton>
            )}
          </div>

          <WaterCard>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allBoats.slice(0, 6).map((boat) => (
                <WaterCard
                  key={boat.id}
                  interactive
                  onClick={() => onSelectBoat(boat)}
                  className="p-4 bg-white/5 dark:bg-navy-900/60 border-white/15 hover:border-sea-400/45"
                >
                  <div className="font-bold text-white">
                    {boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name}
                  </div>
                  <div className="text-xs text-slate-300 mt-1 tabular-nums">
                    {boat.L}m × {boat.B}m •{' '}
                    {boat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                  </div>
                </WaterCard>
              ))}
            </div>
          </WaterCard>
        </section>
      </PageContent>

      <FooterLayout>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-300">
          <span>{t('footerTagline', currentLanguage)}</span>
          <span className="font-mono">MGN 526 (F) Wolfson &amp; IMO</span>
        </div>
        <WaveAccent />
      </FooterLayout>
    </LiquidWaterLayout>
  );
}
