/**
 * AppShell - Daylight Maritime Instrument navigation shell.
 * Clean solid #FFFFFF header, left sidebar (desktop), and bottom tab bar (mobile)
 * separated by crisp 1px #E2E8F0 borders. Zero glassmorphism, blur, or neon glows.
 * Keeps only 3 primary items visible in Fisherman Mode (Home, Check, Boats) +
 * More menu in Engineer / Judge Mode.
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
  Volume2,
  VolumeX,
  WifiOff,
  CheckCircle2,
  X,
  AlertCircle,
} from 'lucide-react';
import { LanguageSelector } from '../LanguageSelector';
import { InstallPWAPrompt } from '../ui/InstallPWAPrompt';
import { cn } from '../../utils/cn';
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

const NAV_IDLE =
  'bg-transparent border border-transparent text-[#0B1F3A] hover:bg-[#F1F5F9] hover:border-[#E2E8F0]';

const NAV_ACTIVE =
  'bg-[#0369A1] border border-[#0369A1] text-white shadow-sm';

const UTILITY_BTN =
  'bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] hover:border-[#94A3B8] transition-colors';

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

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.remove('daylight-harbor');
  }, []);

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
    <div className="relative min-h-screen bg-[#F6F8FA] text-[#0B1F3A] overflow-x-clip">
      {/* Desktop Fixed Left Sidebar (224px, >= 1024px) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className="no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-56 bg-white border-r border-[#E2E8F0] z-30"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="h-16 px-4 border-b border-[#E2E8F0] flex items-center gap-2.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer shrink-0"
        >
          <img
            src="/brand-icon.png"
            alt="NeerVahak"
            className="w-8 h-8 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="font-extrabold text-base leading-tight tracking-[-0.02em] truncate whitespace-nowrap text-[#0B1F3A]">
              {currentLanguage === 'en' ? 'NeerVahak' : t('appName', currentLanguage)}
            </div>
            <div className="text-[11px] font-semibold text-[#475569] truncate">
              {t('boatSafetyCheck', currentLanguage)}
            </div>
          </div>
        </button>

        {/* Simplified Navigation: Only 3 Primary + More */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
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
                  'w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-[15px] font-semibold text-left cursor-pointer transition-colors',
                  active ? NAV_ACTIVE : NAV_IDLE
                )}
              >
                <Icon
                  className={cn('w-5 h-5 shrink-0', active ? 'text-white' : 'text-[#0369A1]')}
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
                'w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-[15px] font-semibold text-left cursor-pointer transition-colors',
                isMoreActive || moreOpen ? NAV_ACTIVE : NAV_IDLE
              )}
            >
              <MoreHorizontal
                className={cn(
                  'w-5 h-5 shrink-0',
                  isMoreActive || moreOpen ? 'text-white' : 'text-[#0369A1]'
                )}
              />
              <span className="truncate">{t('more', currentLanguage)}</span>
            </button>
          )}
        </nav>

        {/* Active Boat + Offline Status Footer */}
        <div className="p-3 border-t border-[#E2E8F0] space-y-2 shrink-0">
          {selectedBoatName && (
            <div className="px-3 py-2.5 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                {t('yourBoat', currentLanguage)}
              </div>
              <div className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                {selectedBoatName}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-[#15803D]">
            {isOnline ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0 text-[#D97706]" aria-hidden="true" />
            )}
            <span className={!isOnline ? 'text-[#78350F]' : ''}>
              {isOnline ? t('offlineReady', currentLanguage) : t('offlineMode', currentLanguage)}
            </span>
          </div>
        </div>
      </aside>

      {/* Tablet Left Navigation Rail (80px, 768px-1023px) */}
      <aside
        aria-label="Tablet Navigation Rail"
        className="no-print hidden md:flex lg:hidden md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-20 bg-white border-r border-[#E2E8F0] z-30 items-center"
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="NeerVahak Home"
          className="h-16 w-full border-b border-[#E2E8F0] flex items-center justify-center shrink-0 hover:bg-[#F8FAFC] cursor-pointer"
        >
          <img
            src="/brand-icon.png"
            alt="NeerVahak"
            className="w-8 h-8 object-contain"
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
                  'w-full min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer',
                  active ? NAV_ACTIVE : NAV_IDLE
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
                'w-full min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer',
                isMoreActive || moreOpen ? NAV_ACTIVE : NAV_IDLE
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
        <header className="no-print sticky top-0 z-20 h-14 sm:h-16 bg-white border-b border-[#E2E8F0]">
          <div className="h-full max-w-6xl mx-auto px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2">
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
                  className="w-7 h-7 object-contain shrink-0"
                />
                <span className="font-extrabold text-[15px] tracking-[-0.02em] truncate whitespace-nowrap text-[#0B1F3A] hidden min-[380px]:inline">
                  {currentLanguage === 'en' ? 'NeerVahak' : t('appName', currentLanguage)}
                </span>
              </button>

              <span className="hidden md:inline font-bold text-base tracking-[-0.01em] text-[#0B1F3A] truncate">
                {t(ROUTE_TITLE_KEYS[currentRoute], currentLanguage)}
              </span>
            </div>

            {/* Right: Guide / Voice Mute / Language Selector */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {onOpenGuide && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('TAP');
                    onOpenGuide();
                  }}
                  aria-label="Open Guide / Steps"
                  title={t('guideButton', currentLanguage)}
                  className={cn(
                    'min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-lg inline-flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer',
                    UTILITY_BTN
                  )}
                >
                  <BookOpen className="w-4 h-4 text-[#0369A1] shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('guideButton', currentLanguage)}</span>
                </button>
              )}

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
                  'min-h-[44px] min-w-[44px] sm:px-3 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold cursor-pointer border transition-colors',
                  muted
                    ? 'bg-[#FEE2E2] border-[#DC2626] text-[#7F1D1D] hover:bg-[#FECACA]'
                    : UTILITY_BTN
                )}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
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

        {/* Main Content Container (generous bottom clearance so Ask Neer never overlaps actions) */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-5 lg:px-8 py-5 sm:py-6 pb-24 md:pb-24 space-y-5">
          <InstallPWAPrompt currentLanguage={currentLanguage} />
          {children}
        </main>

        {/* Persistent Disclaimer + Compact Engineer / Judge Mode Toggle */}
        <footer className="no-print border-t border-[#E2E8F0] bg-white pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-20 lg:pb-0">
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm text-[#475569]">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {engineerMode
                  ? t('decisionAidNotice', currentLanguage)
                  : t('decisionAidSimple', currentLanguage)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 font-semibold">
              {engineerMode && (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('about')}
                    className="min-h-[44px] px-3 rounded-lg hover:bg-[#F1F5F9] text-[#0369A1] hover:text-[#075985] cursor-pointer transition-colors"
                  >
                    {t('about', currentLanguage)}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('contact')}
                    className="min-h-[44px] px-3 rounded-lg hover:bg-[#F1F5F9] text-[#0369A1] hover:text-[#075985] cursor-pointer transition-colors"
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
                  'min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border transition-colors',
                  engineerMode
                    ? 'bg-[#0369A1] border-[#0369A1] text-white'
                    : UTILITY_BTN
                )}
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t('engineerMode', currentLanguage)}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded text-[10px] font-bold uppercase leading-none',
                    engineerMode
                      ? 'bg-white/20 text-white'
                      : 'bg-[#E2E8F0] text-[#0B1F3A]'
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
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E2E8F0] pb-[env(safe-area-inset-bottom)]"
      >
        <div className={cn('grid h-[62px] px-2 gap-1 items-center', engineerMode ? 'grid-cols-4' : 'grid-cols-3')}>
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
                  'h-[48px] min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] sm:text-xs font-semibold leading-tight transition-colors cursor-pointer px-1',
                  active
                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                    : 'text-[#475569] hover:bg-[#F1F5F9]'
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
                'h-[48px] min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] sm:text-xs font-semibold leading-tight transition-colors cursor-pointer px-1',
                isMoreActive || moreOpen
                  ? 'bg-[#E0F2FE] text-[#0369A1]'
                  : 'text-[#475569] hover:bg-[#F1F5F9]'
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
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0B1F3A]/45 p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="More Navigation Options"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full md:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-2xl md:rounded-2xl p-5 space-y-4 pb-safe bg-white border border-[#E2E8F0] shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h2 className="text-lg font-bold m-0 text-[#0B1F3A]">
                {t('more', currentLanguage)}
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className={cn('min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center cursor-pointer', UTILITY_BTN)}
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
                      'min-h-[48px] px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold text-left cursor-pointer border transition-colors',
                      active ? NAV_ACTIVE : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B1F3A] hover:bg-[#F1F5F9]'
                    )}
                  >
                    <Icon
                      className={cn('w-5 h-5 shrink-0', active ? 'text-white' : 'text-[#0369A1]')}
                    />
                    <span className="truncate">{t(item.labelKey, currentLanguage)}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#475569] px-1">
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
                        'min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold text-left cursor-pointer border transition-colors',
                        active ? NAV_ACTIVE : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B1F3A] hover:bg-[#F1F5F9]'
                      )}
                    >
                      <Icon
                        className={cn('w-4 h-4 shrink-0', active ? 'text-white' : 'text-[#0369A1]')}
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
