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
import { cn } from '../../utils/cn';
import { useTheme } from '../../hooks/useTheme';
import { isVoiceMuted, subscribeVoiceMute, toggleVoiceMuted } from '../../utils/voice';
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

export interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  currentLanguage: string;
  onLanguageChange: (lang: string) => void;
  selectedBoatName?: string;
  onOpenGuide?: () => void;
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
  { id: 'check', labelKey: 'navCheck', shortLabelKey: 'navCheck', icon: ClipboardCheck },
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
  children,
}: AppShellProps): ReactNode {
  const { isNight, toggleTheme } = useTheme();
  const [muted, setMuted] = useState(() => isVoiceMuted());
  const [moreOpen, setMoreOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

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
    <div className="relative min-h-screen bg-[#E0F2FE] dark:bg-[#0B1522] text-[#0F172A] dark:text-[#F8FAFC] overflow-x-clip">
      {/* Existing PPT Water Background (kept intact) */}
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
                  <span className="text-[#0369A1] dark:text-[#7DD3FC]">Neer</span>
                  <span className="text-[#0F172A] dark:text-[#F8FAFC]">Vahak</span>
                </>
              ) : (
                <span className="text-[#0F172A] dark:text-[#F8FAFC]">
                  {t('appName', currentLanguage)}
                </span>
              )}
            </div>
            <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] truncate">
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
                    ? 'bg-[#0369A1]/95 text-white border-white/30 shadow-[0_6px_18px_rgba(3,105,161,0.28),inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'bg-white/45 dark:bg-white/5 text-[#0F172A] dark:text-[#F8FAFC] border-white/60 dark:border-white/10 hover:bg-white/70 dark:hover:bg-white/10'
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

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={cn(
              'apple-glass-btn w-full min-h-[50px] px-3.5 py-2.5 flex items-center gap-3 text-sm font-bold text-left cursor-pointer border',
              isMoreActive || moreOpen
                ? 'bg-[#0369A1]/95 text-white border-white/30 shadow-[0_6px_18px_rgba(3,105,161,0.28),inset_0_1px_0_rgba(255,255,255,0.45)]'
                : 'bg-white/45 dark:bg-white/5 text-[#0F172A] dark:text-[#F8FAFC] border-white/60 dark:border-white/10 hover:bg-white/70 dark:hover:bg-white/10'
            )}
          >
            <MoreHorizontal
              className={cn(
                'w-5 h-5 shrink-0',
                isMoreActive || moreOpen ? 'text-white' : 'text-[#0369A1] dark:text-[#7DD3FC]'
              )}
            />
            <span className="truncate">{t('more', currentLanguage)}</span>
          </button>
        </nav>

        {/* Active Boat + Offline Status Footer */}
        <div className="p-3 border-t border-white/50 dark:border-white/10 space-y-2 shrink-0">
          {selectedBoatName && (
            <div className="px-3 py-2.5 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/65 dark:border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
                {t('yourBoat', currentLanguage)}
              </div>
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate mt-0.5">
                {selectedBoatName}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-[#14532D] dark:text-[#86EFAC]">
            {isOnline ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0 text-[#B45309] dark:text-[#FCD34D]" aria-hidden="true" />
            )}
            <span className={!isOnline ? 'text-[#78350F] dark:text-[#FCD34D]' : ''}>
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
        </nav>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 md:pl-20 lg:pl-56 flex flex-col min-h-screen">
        {/* Sticky Top Utility Bar (64px) */}
        <header className="no-print sticky top-0 z-20 h-16 apple-glass-nav border-b">
          <div className="h-full max-w-5xl mx-auto px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2">
            {/* Left: Mobile Logo / Desktop Route Title */}
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="md:hidden flex items-center gap-2 min-w-0 cursor-pointer"
                aria-label="NeerVahak Home"
              >
                <img
                  src="/brand-icon.png"
                  alt="NeerVahak"
                  className="w-8 h-8 object-contain shrink-0"
                />
                <span className="font-extrabold text-sm tracking-tight truncate hidden min-[390px]:inline">
                  {currentLanguage === 'en' ? (
                    <>
                      <span className="text-[#0369A1] dark:text-[#7DD3FC]">Neer</span>
                      <span className="text-[#0F172A] dark:text-[#F8FAFC]">Vahak</span>
                    </>
                  ) : (
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">
                      {t('appName', currentLanguage)}
                    </span>
                  )}
                </span>
              </button>

              <span className="hidden md:inline font-extrabold text-base text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {t(ROUTE_TITLE_KEYS[currentRoute], currentLanguage)}
              </span>
            </div>

            {/* Right: Guide / Steps + Theme + Voice Mute + Language */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  aria-label="Open Guide / Steps"
                  title="Guide / Steps"
                  className="apple-glass-pill min-h-[42px] px-2.5 sm:px-3.5 bg-[#0369A1]/15 hover:bg-[#0369A1]/25 dark:bg-[#38BDF8]/15 dark:hover:bg-[#38BDF8]/25 border border-[#0369A1]/40 dark:border-[#7DD3FC]/40 text-[#0C4A6E] dark:text-[#E0F2FE] inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('guideButton', currentLanguage)}</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                title={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                className="apple-glass-pill min-h-[42px] min-w-[42px] sm:px-3 bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 border border-white/80 dark:border-white/20 text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                {isNight ? (
                  <Sun className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">{isNight ? t('nightMode', currentLanguage) : t('dayMode', currentLanguage)}</span>
              </button>

              <button
                type="button"
                onClick={() => setMuted(toggleVoiceMuted())}
                aria-pressed={muted}
                aria-label={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                title={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                className={cn(
                  'apple-glass-pill min-h-[42px] min-w-[42px] sm:px-3 border inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer',
                  muted
                    ? 'bg-[#FEE2E2]/95 dark:bg-[#3F1215]/95 border-[#B91C1C] text-[#7F1D1D] dark:text-[#FECACA]'
                    : 'bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 border-white/80 dark:border-white/20 text-[#0F172A] dark:text-[#F8FAFC]'
                )}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0 text-[#0369A1] dark:text-[#7DD3FC]" aria-hidden="true" />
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
        <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-6 lg:px-8 py-5 sm:py-7 pb-28 md:pb-10">
          {children}
        </main>

        {/* Persistent Honest Decision-Support Disclaimer */}
        <footer className="no-print border-t apple-glass-nav pb-20 md:pb-0">
          <div className="max-w-5xl mx-auto px-4 md:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#334155] dark:text-[#CBD5E1]">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{t('decisionAidNotice', currentLanguage)}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-bold">
              <button
                type="button"
                onClick={() => handleNav('about')}
                className="hover:underline text-[#0369A1] dark:text-[#7DD3FC] cursor-pointer"
              >
                {t('about', currentLanguage)}
              </button>
              <button
                type="button"
                onClick={() => handleNav('contact')}
                className="hover:underline text-[#0369A1] dark:text-[#7DD3FC] cursor-pointer"
              >
                {t('contact', currentLanguage)}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (68px + safe-area) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 apple-glass-nav border-t pb-safe"
      >
        <div className="grid grid-cols-4 h-[68px] px-1.5 gap-1 items-center">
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
                  'h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all duration-150 active:scale-[0.96] cursor-pointer',
                  active
                    ? 'bg-[#0369A1]/95 text-white shadow-[0_4px_14px_rgba(3,105,161,0.28)]'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white/40 dark:hover:bg-white/10'
                )}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{t(item.shortLabelKey, currentLanguage)}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={cn(
              'h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-all duration-150 active:scale-[0.96] cursor-pointer',
              isMoreActive || moreOpen
                ? 'bg-[#0369A1]/95 text-white shadow-[0_4px_14px_rgba(3,105,161,0.28)]'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white/40 dark:hover:bg-white/10'
            )}
          >
            <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
            <span>{t('more', currentLanguage)}</span>
          </button>
        </div>
      </nav>

      {/* More Menu Drawer / Sheet (All Viewports) */}
      {moreOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0B1522]/55 backdrop-blur-sm p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="More Navigation Options"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="apple-glass-card w-full md:max-w-lg max-h-[85vh] overflow-y-auto rounded-b-none md:rounded-3xl p-5 space-y-4 pb-safe bg-white/85 dark:bg-[#0F1E32]/85"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/10 dark:border-white/15">
              <h2 className="text-lg font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                {t('more', currentLanguage)}
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="apple-glass-pill min-h-[44px] min-w-[44px] bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/20 flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-white/95 dark:hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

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
    </div>
  );
}
