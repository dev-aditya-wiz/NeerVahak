/**
 * AppShell - Ultra-simple, responsive Apple Liquid Glass navigation shell.
 * Keeps only 3 primary items visible (Home, Check, Boats) + a clean More menu
 * for History, Calibration, Hull Studio, FAQ, and About (plus Demo/Region/Contact).
 * Top bar includes an always-accessible "Guide / Steps" button.
 */

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import {
  Ship,
  Home as HomeIcon,
  ClipboardCheck,
  Activity,
  History,
  BookOpen,
  Compass,
  Play,
  HelpCircle,
  Wrench,
  BarChart3,
  Info,
  Mail,
  MoreHorizontal,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  WifiOff,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react';
import { LanguageSelector } from '../LanguageSelector';
import { WaterPhotoBackground } from '../ui/WaterPhotoBackground';
import { InstallPWAPrompt } from '../ui/InstallPWAPrompt';
import { cn } from '../../utils/cn';
import { useTheme } from '../../hooks/useTheme';
import { isVoiceMuted, subscribeVoiceMute, toggleVoiceMuted } from '../../utils/voice';
import { triggerHaptic } from '../../utils/accessibility';
import { t } from '../../i18n/translations';

export type AppRoute =
  | 'home'
  | 'check'
  | 'demo'
  | 'details'
  | 'calibrate'
  | 'advanced'
  | 'studio'
  | 'about'
  | 'gallery'
  | 'faq'
  | 'history'
  | 'contact'
  | 'tutorial'
  | 'region';

interface NavItem {
  id: AppRoute;
  labelKey: string;
  shortLabelKey: string;
  icon: ComponentType<{ className?: string }>;
}

export const ENGINEER_MODE_KEY = 'neervahak_engineer_mode';

export interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  currentLanguage: string;
  onLanguageChange: (lang: string) => void;
  selectedBoatName?: string;
  onOpenGuide?: () => void;
  engineerMode?: boolean;
  onToggleEngineerMode?: () => void;
  neerSlot?: ReactNode;
  children: ReactNode;
}

const ROUTE_TITLE_KEYS: Record<AppRoute, string> = {
  home: 'home',
  check: 'boatSafetyCheck',
  gallery: 'navBoats',
  calibrate: 'navCalibration',
  history: 'history',
  tutorial: 'tutorial',
  region: 'regionGuide',
  demo: 'navDemoScenarios',
  faq: 'faq',
  studio: 'navHullStudio',
  advanced: 'navStabilityCurves',
  details: 'navTechDetails',
  about: 'about',
  contact: 'contact',
};

const PRIMARY_ITEMS: NavItem[] = [
  { id: 'home', labelKey: 'home', shortLabelKey: 'home', icon: HomeIcon },
  { id: 'check', labelKey: 'navSafetyCheck', shortLabelKey: 'navCheck', icon: ClipboardCheck },
  { id: 'gallery', labelKey: 'navBoats', shortLabelKey: 'navBoats', icon: Ship },
];

const MORE_ITEMS: NavItem[] = [
  { id: 'history', labelKey: 'history', shortLabelKey: 'history', icon: History },
  { id: 'calibrate', labelKey: 'navCalibration', shortLabelKey: 'navRollShort', icon: Activity },
  { id: 'studio', labelKey: 'navHullStudio', shortLabelKey: 'navStudioShort', icon: Wrench },
  { id: 'faq', labelKey: 'faq', shortLabelKey: 'faq', icon: HelpCircle },
  { id: 'about', labelKey: 'about', shortLabelKey: 'about', icon: Info },
];

const EXTRA_ITEMS: NavItem[] = [
  { id: 'demo', labelKey: 'navDemoScenarios', shortLabelKey: 'demo', icon: Play },
  { id: 'region', labelKey: 'regionGuide', shortLabelKey: 'navRegionsShort', icon: Compass },
  { id: 'tutorial', labelKey: 'tutorial', shortLabelKey: 'tutorial', icon: BookOpen },
  { id: 'advanced', labelKey: 'navStabilityCurves', shortLabelKey: 'navCurvesShort', icon: BarChart3 },
  { id: 'contact', labelKey: 'contact', shortLabelKey: 'contact', icon: Mail },
];

export function AppShell({
  currentRoute,
  onNavigate,
  currentLanguage,
  onLanguageChange,
  selectedBoatName,
  onOpenGuide,
  engineerMode: engineerModeProp,
  onToggleEngineerMode,
  neerSlot,
  children,
}: AppShellProps): ReactNode {
  const { isNight, daylightHarbor, toggleTheme, toggleDaylightHarbor } = useTheme();
  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [moreOpen, setMoreOpen] = useState(false);
  const [internalEngineerMode, setInternalEngineerMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ENGINEER_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const engineerMode = engineerModeProp ?? internalEngineerMode;
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const handleToggleEngineerMode = () => {
    triggerHaptic('TAP');
    setMoreOpen(false);
    if (onToggleEngineerMode) {
      onToggleEngineerMode();
      return;
    }
    setInternalEngineerMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(ENGINEER_MODE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    return subscribeVoiceMute(setMuted);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isRouteActive = (id: AppRoute) => {
    if (id === 'check' && currentRoute === 'details') return true;
    if (id === 'gallery' && currentRoute === 'region') return true;
    return currentRoute === id;
  };

  const isMoreActive = [...MORE_ITEMS, ...EXTRA_ITEMS].some(
    (item) => item.id === currentRoute
  );

  const handleNav = (route: AppRoute) => {
    setMoreOpen(false);
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="relative min-h-screen bg-transparent text-[var(--fg)] overflow-x-clip">
      {/* Deep Abyssal Atmospheric Backdrop (/bg/ocean-hero-bg.webp) */}
      <WaterPhotoBackground />

      {/* Desktop Fixed Left Sidebar (224px, >= 1024px) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className="no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-56 apple-glass-nav border-r z-30"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="h-16 px-4 border-b border-white/50 dark:border-white/10 flex items-center gap-2.5 text-left hover:bg-white/30 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
        >
          <img
            src="/brand-icon.png"
            alt="NeerVahak"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-extrabold text-base leading-tight tracking-tight truncate">
              {currentLanguage === 'en' ? (
                <>
                  <span className="text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">Neer</span>
                  <span className="text-[var(--fg)]">Vahak</span>
                </>
              ) : (
                <span className="text-[var(--fg)]">
                  {t('appName', currentLanguage)}
                </span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-[var(--muted)] truncate">
              {t('boatSafetyCheck', currentLanguage)}
            </div>
          </div>
        </button>

        {/* Simplified Navigation: Only 3 Primary + More */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-2">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'apple-glass-btn w-full min-h-[50px] px-3.5 py-2.5 flex items-center gap-3 text-sm font-bold text-left cursor-pointer border',
                  active
                    ? 'bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white border-sky-300/60 shadow-[0_0_20px_-6px_rgba(56,189,248,0.5)]'
                    : 'apple-glass-btn-surface'
                )}
              >
                <Icon
                  className={cn(
                    'w-5 h-5 shrink-0',
                    active ? 'text-white' : 'text-[#38BDF8] [.daylight-harbor_&]:text-[#075985]'
                  )}
                />
                <span className="truncate">{t(item.labelKey, currentLanguage)}</span>
              </button>
            );
          })}

          {engineerMode && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={cn(
                'apple-glass-btn w-full min-h-[50px] px-3.5 py-2.5 flex items-center gap-3 text-sm font-bold text-left cursor-pointer border',
                isMoreActive || moreOpen
                  ? 'bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white border-sky-300/60 shadow-[0_0_20px_-6px_rgba(56,189,248,0.5)]'
                  : 'apple-glass-btn-surface'
              )}
            >
              <MoreHorizontal
                className={cn(
                  'w-5 h-5 shrink-0',
                  isMoreActive || moreOpen ? 'text-white' : 'text-[#38BDF8] [.daylight-harbor_&]:text-[#075985]'
                )}
              />
              <span className="truncate">{t('more', currentLanguage)}</span>
            </button>
          )}
        </nav>

        {/* Active Boat + Offline Status Footer */}
        <div className="p-3 border-t border-sky-200/15 [.daylight-harbor_&]:border-[#CBD5E1] space-y-2 shrink-0">
          {selectedBoatName && (
            <div className="px-3 py-2.5 rounded-xl bg-[rgba(6,20,42,0.58)] border border-sky-200/22 [.daylight-harbor_&]:bg-[#F1F5F9] [.daylight-harbor_&]:border-[#CBD5E1]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#7DD3FC] [.daylight-harbor_&]:text-[#334155]">
                {t('yourBoat', currentLanguage)}
              </div>
              <div className="text-sm font-bold text-[var(--fg)] truncate mt-0.5">
                {selectedBoatName}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 px-2 py-1 text-xs font-bold text-[#86EFAC] [.daylight-harbor_&]:text-[#14532D]">
            {isOnline ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0 text-[#FDE68A] [.daylight-harbor_&]:text-[#B45309]" aria-hidden="true" />
            )}
            <span className={!isOnline ? 'text-[#FDE68A] [.daylight-harbor_&]:text-[#78350F]' : ''}>
              {isOnline ? t('offlineReady', currentLanguage) : t('offlineMode', currentLanguage)}
            </span>
          </div>
        </div>
      </aside>

      {/* Tablet Left Navigation Rail (80px, 768px-1023px) */}
      <aside
        aria-label="Tablet Navigation Rail"
        className="no-print hidden md:flex lg:hidden md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-20 apple-glass-nav border-r z-30 items-center"
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="NeerVahak Home"
          className="h-16 w-full border-b border-white/50 dark:border-white/10 flex items-center justify-center shrink-0 hover:bg-white/30 dark:hover:bg-white/5 cursor-pointer"
        >
          <img
            src="/brand-icon.png"
            alt="NeerVahak"
            className="w-9 h-9 object-contain"
          />
        </button>

        <nav className="flex-1 w-full overflow-y-auto py-4 px-2 space-y-2">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'w-full min-h-[56px] rounded-2xl flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-bold transition-all duration-150 active:scale-[0.97] cursor-pointer border',
                  active
                    ? 'bg-[#0369A1]/95 text-white border-white/30 shadow-sm'
                    : 'text-[#0F172A] dark:text-[#F8FAFC] bg-white/40 dark:bg-white/5 border-white/50 dark:border-white/10 hover:bg-white/65 dark:hover:bg-white/10'
                )}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate max-w-full">{t(item.shortLabelKey, currentLanguage)}</span>
              </button>
            );
          })}
          {engineerMode && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={cn(
                'w-full min-h-[56px] rounded-2xl flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-bold transition-all duration-150 active:scale-[0.97] cursor-pointer border',
                isMoreActive || moreOpen
                  ? 'bg-[#0369A1]/95 text-white border-white/30 shadow-sm'
                  : 'text-[#0F172A] dark:text-[#F8FAFC] bg-white/40 dark:bg-white/5 border-white/50 dark:border-white/10 hover:bg-white/65 dark:hover:bg-white/10'
              )}
            >
              <MoreHorizontal className="w-5 h-5 shrink-0" />
              <span>{t('more', currentLanguage)}</span>
            </button>
          )}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 md:pl-20 lg:pl-56 flex flex-col min-h-screen">
        {/* Sticky Top Utility Bar (56px mobile, 64px desktop) */}
        <header className="no-print sticky top-0 z-20 h-14 sm:h-16 apple-glass-nav border-b">
          <div className="h-full max-w-6xl mx-auto px-2.5 sm:px-5 lg:px-8 flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Left: Mobile Logo / Desktop Route Title */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="md:hidden flex items-center gap-1.5 sm:gap-2 min-w-0 cursor-pointer"
                aria-label="NeerVahak Home"
              >
                <img
                  src="/brand-icon.png"
                  alt="NeerVahak"
                  className="w-8 h-8 object-contain shrink-0"
                />
                <span className="font-extrabold text-sm tracking-tight truncate hidden min-[420px]:inline">
                  {currentLanguage === 'en' ? (
                    <>
                      <span className="text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">Neer</span>
                      <span className="text-[var(--fg)]">Vahak</span>
                    </>
                  ) : (
                    <span className="text-[var(--fg)]">
                      {t('appName', currentLanguage)}
                    </span>
                  )}
                </span>
              </button>

              <span className="hidden md:inline font-extrabold text-base text-[var(--fg)] truncate">
                {t(ROUTE_TITLE_KEYS[currentRoute], currentLanguage)}
              </span>
            </div>

            {/* Right: Guide / Steps + Daylight Harbor + Theme + Voice Mute + Language */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('TAP');
                    onOpenGuide();
                  }}
                  aria-label="Open Guide / Steps"
                  title={t('guideButton', currentLanguage)}
                  className="apple-glass-pill min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] px-2 sm:px-3.5 bg-sky-500/18 hover:bg-sky-500/28 border border-sky-300/45 text-[#E0F2FE] [.daylight-harbor_&]:bg-[#E0F2FE] [.daylight-harbor_&]:text-[#0C4A6E] [.daylight-harbor_&]:border-[#075985] inline-flex items-center justify-center gap-1.5 text-sm font-bold cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('guideButton', currentLanguage)}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('TAP');
                  toggleDaylightHarbor();
                }}
                aria-pressed={daylightHarbor}
                aria-label="Toggle Daylight Harbor Mode"
                title={daylightHarbor ? 'Switch to Abyssal Ocean Mode' : 'Switch to Daylight Harbor Mode'}
                className={cn(
                  'apple-glass-pill min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:px-3 border inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer',
                  daylightHarbor
                    ? 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]'
                    : 'bg-[rgba(6,20,42,0.58)] text-[#F0F9FF] border-sky-200/30 hover:border-sky-300/60'
                )}
              >
                <Sun className={cn('w-4 h-4 shrink-0', daylightHarbor ? 'text-[#B45309]' : 'text-[#FCD34D]')} aria-hidden="true" />
                <span className="hidden xl:inline">{daylightHarbor ? 'Abyssal' : 'Sun Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('TAP');
                  toggleTheme();
                }}
                aria-label={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                title={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                className="apple-glass-pill min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] sm:px-3 bg-[rgba(6,20,42,0.58)] hover:bg-[rgba(12,34,68,0.75)] border border-sky-200/30 text-[#F0F9FF] [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:text-[#0F172A] [.daylight-harbor_&]:border-[#94A3B8] inline-flex items-center justify-center gap-1.5 text-sm font-bold cursor-pointer"
              >
                {isNight ? (
                  <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-[#FCD34D]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-[#7DD3FC] [.daylight-harbor_&]:text-[#075985]" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">{isNight ? t('nightMode', currentLanguage) : t('dayMode', currentLanguage)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('TAP');
                  setMuted(toggleVoiceMuted());
                }}
                aria-pressed={muted}
                aria-label={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                title={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                className={cn(
                  'apple-glass-pill min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] sm:px-3 border inline-flex items-center justify-center gap-1.5 text-sm font-bold cursor-pointer',
                  muted
                    ? 'bg-red-950/75 border-red-400/60 text-red-100 [.daylight-harbor_&]:bg-[#FEE2E2] [.daylight-harbor_&]:text-[#7F1D1D] [.daylight-harbor_&]:border-[#B91C1C]'
                    : 'bg-[rgba(6,20,42,0.58)] hover:bg-[rgba(12,34,68,0.75)] border-sky-200/30 text-[#F0F9FF] [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:text-[#0F172A] [.daylight-harbor_&]:border-[#94A3B8]'
                )}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985]" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">{muted ? t('voiceMuted', currentLanguage) : t('voiceOn', currentLanguage)}</span>
              </button>

              <LanguageSelector
                currentLanguage={currentLanguage}
                onChange={onLanguageChange}
                compact
              />
            </div>
          </div>
        </header>

        {/* Main Content Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 pb-36 md:pb-12 space-y-4 sm:space-y-5">
          <InstallPWAPrompt currentLanguage={currentLanguage} />
          {children}
        </main>

        {/* Persistent Disclaimer + Compact Engineer / Judge Mode Toggle Pill */}
        <footer className="no-print border-t apple-glass-nav pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-0">
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm text-[var(--muted)]">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 text-[#FCD34D] [.daylight-harbor_&]:text-[#B45309] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {engineerMode
                  ? t('decisionAidNotice', currentLanguage)
                  : t('decisionAidSimple', currentLanguage)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 font-bold">
              {engineerMode && (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('about')}
                    className="min-h-[44px] px-3 rounded-lg hover:bg-sky-400/12 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985] cursor-pointer"
                  >
                    {t('about', currentLanguage)}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('contact')}
                    className="min-h-[44px] px-3 rounded-lg hover:bg-sky-400/12 text-[#38BDF8] [.daylight-harbor_&]:text-[#075985] cursor-pointer"
                  >
                    {t('contact', currentLanguage)}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleToggleEngineerMode}
                aria-pressed={engineerMode}
                data-testid="engineer-mode-toggle"
                className={cn(
                  'apple-glass-pill min-h-[44px] px-3.5 py-1.5 text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-colors',
                  engineerMode
                    ? 'bg-[#0284C7] text-white border-sky-300/60 shadow-[0_0_18px_-6px_rgba(56,189,248,0.5)]'
                    : 'bg-[rgba(6,20,42,0.58)] text-[#CBD5E1] border-sky-200/28 hover:border-sky-300/55 [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:text-[#334155] [.daylight-harbor_&]:border-[#CBD5E1]'
                )}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('engineerMode', currentLanguage)}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase leading-none',
                    engineerMode
                      ? 'bg-white/25 text-white'
                      : 'bg-sky-400/15 text-[#7DD3FC] [.daylight-harbor_&]:bg-[#E2E8F0] [.daylight-harbor_&]:text-[#475569]'
                  )}
                >
                  {engineerMode ? t('engineerModeOn', currentLanguage) : t('engineerModeOff', currentLanguage)}
                </span>
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (62px + safe-area) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 apple-glass-nav border-t pb-[env(safe-area-inset-bottom)]"
      >
        <div className={cn('grid h-[62px] px-1.5 gap-1 items-center', engineerMode ? 'grid-cols-4' : 'grid-cols-3')}>
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'h-[50px] min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] sm:text-xs font-bold leading-tight transition-colors duration-150 active:scale-[0.96] cursor-pointer px-1',
                  active
                    ? 'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] text-white shadow-[0_0_18px_-6px_rgba(56,189,248,0.6)]'
                    : 'text-[var(--fg)] hover:bg-sky-400/12'
                )}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate whitespace-nowrap max-w-full">{t(item.shortLabelKey, currentLanguage)}</span>
              </button>
            );
          })}

          {engineerMode && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={cn(
                'h-[50px] min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] sm:text-xs font-bold leading-tight transition-colors duration-150 active:scale-[0.96] cursor-pointer px-1',
                isMoreActive || moreOpen
                  ? 'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] text-white shadow-[0_0_18px_-6px_rgba(56,189,248,0.6)]'
                  : 'text-[var(--fg)] hover:bg-sky-400/12'
              )}
            >
              <MoreHorizontal className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate whitespace-nowrap max-w-full">{t('more', currentLanguage)}</span>
            </button>
          )}
        </div>
      </nav>

      {/* More Menu Drawer / Sheet (Engineer / Judge Mode) */}
      {engineerMode && moreOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0B1522]/55 backdrop-blur-sm p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="More Navigation Options"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="apple-glass-card w-full md:max-w-lg max-h-[85vh] overflow-y-auto rounded-b-none md:rounded-2xl p-5 space-y-4 pb-safe bg-[#FFFFFF] dark:bg-[#132236]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5E1] dark:border-[#263B54]">
              <h2 className="text-lg font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                {t('more', currentLanguage)}
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="apple-glass-pill min-h-[44px] min-w-[44px] bg-[#F1F5F9] dark:bg-[#1B2F48] border-[1.5px] border-[#94A3B8] dark:border-[#3B5575] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E2E8F0] dark:hover:bg-[#263B54] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <InstallPWAPrompt currentLanguage={currentLanguage} compact />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={cn(
                      'apple-glass-btn min-h-[54px] px-4 py-3 flex items-center gap-3 text-sm font-bold text-left cursor-pointer border',
                      active
                        ? 'bg-[#0369A1]/95 text-white border-white/30'
                        : 'apple-glass-btn-surface'
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-5 h-5 shrink-0',
                        active ? 'text-white' : 'text-[#0369A1] dark:text-[#7DD3FC]'
                      )}
                    />
                    <span className="truncate">{t(item.labelKey, currentLanguage)}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-900/10 dark:border-white/15 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] px-1">
                {t('toolsAndGuides', currentLanguage)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {EXTRA_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={cn(
                        'min-h-[46px] px-3 py-2 rounded-2xl border flex items-center gap-2 text-xs font-bold text-left cursor-pointer transition-all duration-150 active:scale-[0.98]',
                        active
                          ? 'bg-[#0369A1]/95 text-white border-white/30'
                          : 'bg-white/55 dark:bg-white/5 border-white/70 dark:border-white/15 text-[#0F172A] dark:text-[#F8FAFC] hover:bg-white/80 dark:hover:bg-white/15'
                      )}
                    >
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0',
                          active ? 'text-white' : 'text-[#0369A1] dark:text-[#7DD3FC]'
                        )}
                      />
                      <span className="truncate">{t(item.labelKey, currentLanguage)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {neerSlot}
    </div>
  );
}
