/**
 * AppShell - Unified responsive maritime navigation shell.
 * - Mobile (320-767px): Sticky 56px top bar + fixed 64px bottom nav (safe-area aware) + More sheet
 * - Tablet (768-1023px): Fixed 80px left rail (icons + labels) + top utility bar
 * - Laptop/Desktop (1024px+): Fixed 240px grouped left sidebar + top utility bar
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
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface AppShellProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  currentLanguage: string;
  onLanguageChange: (lang: string) => void;
  selectedBoatName?: string;
  children: ReactNode;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: 'Home',
  check: 'Pre-Departure Check',
  gallery: 'Select Boat',
  calibrate: 'Roll Calibration',
  history: 'Saved History',
  tutorial: 'Tutorial',
  region: 'Region Guide',
  demo: 'Demo Scenarios',
  faq: 'FAQ & Safety Guide',
  studio: 'Hull Studio',
  advanced: 'Advanced Stability',
  details: 'Technical Details',
  about: 'About NeerVahak',
  contact: 'Contact & Support',
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Primary',
    items: [
      { id: 'home', label: 'Home', shortLabel: 'Home', icon: HomeIcon },
      { id: 'check', label: 'Pre-Departure Check', shortLabel: 'Check', icon: ClipboardCheck },
      { id: 'gallery', label: 'Select Boat', shortLabel: 'Boats', icon: Ship },
      { id: 'calibrate', label: 'Roll Calibration', shortLabel: 'Roll', icon: Activity },
      { id: 'history', label: 'Saved History', shortLabel: 'History', icon: History },
    ],
  },
  {
    title: 'Guides',
    items: [
      { id: 'tutorial', label: 'Tutorial', shortLabel: 'Tutorial', icon: BookOpen },
      { id: 'region', label: 'Region Guide', shortLabel: 'Regions', icon: Compass },
      { id: 'demo', label: 'Demo Scenarios', shortLabel: 'Demo', icon: Play },
      { id: 'faq', label: 'FAQ', shortLabel: 'FAQ', icon: HelpCircle },
    ],
  },
  {
    title: 'Technical / Naval',
    items: [
      { id: 'studio', label: 'Hull Studio', shortLabel: 'Studio', icon: Wrench },
      { id: 'advanced', label: 'Advanced Stability', shortLabel: 'Curves', icon: BarChart3 },
      { id: 'about', label: 'About', shortLabel: 'About', icon: Info },
      { id: 'contact', label: 'Contact', shortLabel: 'Contact', icon: Mail },
    ],
  },
];

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function AppShell({
  currentRoute,
  onNavigate,
  currentLanguage,
  onLanguageChange,
  selectedBoatName,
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
    return currentRoute === id;
  };

  const isMoreActive = ['history', 'tutorial', 'faq', 'studio', 'advanced', 'about', 'contact', 'demo', 'calibrate'].includes(
    currentRoute
  );

  const handleNav = (route: AppRoute) => {
    setMoreOpen(false);
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] dark:bg-[#0B1522] text-[#0F172A] dark:text-[#F8FAFC] overflow-x-clip">
      {/* Sunlit PPT Water Background with subtle tidal drift & pointer parallax */}
      <WaterPhotoBackground />

      {/* Desktop Fixed Left Sidebar (240px, >= 1024px) */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className="no-print hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-[#FFFFFF]/95 dark:bg-[#132236]/95 backdrop-blur-sm border-r border-[#CBD5E1] dark:border-[#263B54] z-30"
      >
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="h-14 px-4 border-b border-[#CBD5E1] dark:border-[#263B54] flex items-center gap-2.5 text-left hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] transition-colors cursor-pointer shrink-0"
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
                  <span className="text-[#1D4ED8] dark:text-[#F8FAFC]">Neer</span>
                  <span className="text-[#0F172A] dark:text-[#7DD3FC]">Vahak</span>
                </>
              ) : (
                <span className="text-[#0F172A] dark:text-[#F8FAFC]">{t('appName', currentLanguage)}</span>
              )}
            </div>
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] truncate">
              Stability Instrument
            </div>
          </div>
        </button>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
                {group.title}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'w-full min-h-[42px] px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-sm font-semibold text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0C4A6E] dark:text-[#FFFFFF] border border-[#0369A1]/40 dark:border-[#38BDF8]/50'
                        : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] border border-transparent'
                    )}
                  >
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        active
                          ? 'text-[#0369A1] dark:text-[#7DD3FC]'
                          : 'text-[#475569] dark:text-[#94A3B8]'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Active Boat + Offline Status Footer */}
        <div className="p-3 border-t border-[#CBD5E1] dark:border-[#263B54] space-y-2 shrink-0 bg-[#F8FAFC] dark:bg-[#0F1C2E]">
          {selectedBoatName && (
            <div className="px-2.5 py-2 rounded-lg bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
                Active Vessel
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
              {isOnline ? 'Offline Ready (PWA)' : 'Offline Mode Active'}
            </span>
          </div>
        </div>
      </aside>

      {/* Tablet Left Navigation Rail (80px, 768px-1023px) */}
      <aside
        aria-label="Tablet Navigation Rail"
        className="no-print hidden md:flex lg:hidden md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-20 bg-[#FFFFFF] dark:bg-[#132236] border-r border-[#CBD5E1] dark:border-[#263B54] z-30 items-center"
      >
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="NeerVahak Home"
          className="h-14 w-full border-b border-[#CBD5E1] dark:border-[#263B54] flex items-center justify-center shrink-0 hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48]"
        >
          <img
            src="/brand-icon.png"
            alt="NeerVahak"
            className="w-9 h-9 object-contain"
          />
        </button>

        <nav className="flex-1 w-full overflow-y-auto py-3 px-1.5 space-y-1.5">
          {[
            { id: 'home' as AppRoute, label: 'Home', icon: HomeIcon },
            { id: 'check' as AppRoute, label: 'Check', icon: ClipboardCheck },
            { id: 'gallery' as AppRoute, label: 'Boats', icon: Ship },
            { id: 'calibrate' as AppRoute, label: 'Roll', icon: Activity },
            { id: 'history' as AppRoute, label: 'History', icon: History },
            { id: 'region' as AppRoute, label: 'Regions', icon: Compass },
            { id: 'studio' as AppRoute, label: 'Studio', icon: Wrench },
          ].map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'w-full min-h-[54px] rounded-lg flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-bold transition-colors cursor-pointer',
                  active
                    ? 'bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0C4A6E] dark:text-white border border-[#0369A1]/40 dark:border-[#38BDF8]/50'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] border border-transparent'
                )}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              'w-full min-h-[54px] rounded-lg flex flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-bold transition-colors cursor-pointer',
              ['tutorial', 'demo', 'faq', 'advanced', 'about', 'contact'].includes(currentRoute)
                ? 'bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0C4A6E] dark:text-white border border-[#0369A1]/40'
                : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] border border-transparent'
            )}
          >
            <MoreHorizontal className="w-5 h-5 shrink-0" />
            <span>More</span>
          </button>
        </nav>
      </aside>

      {/* Main Column */}
      <div className="relative z-10 md:pl-20 lg:pl-60 flex flex-col min-h-screen">
        {/* Sticky Top Utility Bar (56px) */}
        <header className="no-print sticky top-0 z-20 h-14 bg-[#FFFFFF] dark:bg-[#132236] border-b border-[#CBD5E1] dark:border-[#263B54]">
          <div className="h-full max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2">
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
                <span className="font-extrabold text-sm tracking-tight truncate hidden min-[370px]:inline">
                  {currentLanguage === 'en' ? (
                    <>
                      <span className="text-[#1D4ED8] dark:text-[#F8FAFC]">Neer</span>
                      <span className="text-[#0F172A] dark:text-[#7DD3FC]">Vahak</span>
                    </>
                  ) : (
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">{t('appName', currentLanguage)}</span>
                  )}
                </span>
              </button>

              <div className="hidden md:flex items-center gap-2.5 min-w-0">
                <span className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {ROUTE_TITLES[currentRoute]}
                </span>
              </div>

              {/* Offline Ready indicator */}
              <span
                className={cn(
                  'inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold shrink-0',
                  isOnline
                    ? 'bg-[#DCFCE7] dark:bg-[#0B331E] border-[#15803D]/50 text-[#14532D] dark:text-[#BBF7D0]'
                    : 'bg-[#FEF3C7] dark:bg-[#3A2308] border-[#B45309]/60 text-[#78350F] dark:text-[#FDE68A]'
                )}
                title={isOnline ? 'App cached for offline use' : 'Working offline'}
              >
                {isOnline ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isOnline ? 'Offline Ready' : 'Offline'}</span>
              </span>
            </div>

            {/* Right: Daylight/Night + Voice Mute + Language */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                title={isNight ? 'Switch to Daylight Mode' : 'Switch to Night/Dawn Mode'}
                className="min-h-[40px] min-w-[40px] sm:px-3 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#FFFFFF] dark:bg-[#0F1C2E] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
              >
                {isNight ? (
                  <Sun className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-[#0369A1]" aria-hidden="true" />
                )}
                <span className="hidden lg:inline">{isNight ? 'Night' : 'Daylight'}</span>
              </button>

              <button
                type="button"
                onClick={() => setMuted(toggleVoiceMuted())}
                aria-pressed={muted}
                aria-label={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                title={muted ? 'Unmute voice alerts' : 'Mute voice alerts'}
                className={cn(
                  'min-h-[40px] min-w-[40px] sm:px-3 rounded-lg border inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors',
                  muted
                    ? 'bg-[#FEE2E2] dark:bg-[#3F1215] border-[#B91C1C] text-[#7F1D1D] dark:text-[#FECACA]'
                    : 'bg-[#FFFFFF] dark:bg-[#0F1C2E] border-[#CBD5E1] dark:border-[#263B54] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48]'
                )}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0 text-[#0369A1] dark:text-[#7DD3FC]" aria-hidden="true" />
                )}
                <span className="hidden lg:inline">{muted ? 'Muted' : 'Voice'}</span>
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
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-5 sm:py-6 pb-28 md:pb-8">
          {children}
        </main>

        {/* Persistent Honest Decision-Support Disclaimer */}
        <footer className="no-print border-t border-[#CBD5E1] dark:border-[#263B54] bg-[#FFFFFF] dark:bg-[#132236] pb-20 md:pb-0">
          <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t('decisionAidNotice', currentLanguage)}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-semibold">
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

      {/* Mobile Fixed Bottom Navigation Bar (64px + safe-area) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] dark:bg-[#132236] border-t border-[#CBD5E1] dark:border-[#263B54] pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          <button
            type="button"
            onClick={() => handleNav('home')}
            aria-current={currentRoute === 'home' ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer',
              currentRoute === 'home'
                ? 'text-[#0369A1] dark:text-[#7DD3FC] bg-[#F0F9FF] dark:bg-[#0C2D48]/60'
                : 'text-[#475569] dark:text-[#CBD5E1]'
            )}
          >
            <HomeIcon className="w-5 h-5" aria-hidden="true" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('check')}
            aria-current={isRouteActive('check') ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer',
              isRouteActive('check')
                ? 'text-[#0369A1] dark:text-[#7DD3FC] bg-[#F0F9FF] dark:bg-[#0C2D48]/60'
                : 'text-[#475569] dark:text-[#CBD5E1]'
            )}
          >
            <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            <span>Check</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('gallery')}
            aria-current={currentRoute === 'gallery' || currentRoute === 'region' ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer',
              currentRoute === 'gallery' || currentRoute === 'region'
                ? 'text-[#0369A1] dark:text-[#7DD3FC] bg-[#F0F9FF] dark:bg-[#0C2D48]/60'
                : 'text-[#475569] dark:text-[#CBD5E1]'
            )}
          >
            <Ship className="w-5 h-5" aria-hidden="true" />
            <span>Boats</span>
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer',
              isMoreActive || moreOpen
                ? 'text-[#0369A1] dark:text-[#7DD3FC] bg-[#F0F9FF] dark:bg-[#0C2D48]/60'
                : 'text-[#475569] dark:text-[#CBD5E1]'
            )}
          >
            <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* More Menu Drawer / Sheet (Mobile + Tablet) */}
      {moreOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center bg-[#0B1522]/60"
          role="dialog"
          aria-modal="true"
          aria-label="More Navigation Options"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full md:max-w-lg max-h-[82vh] overflow-y-auto rounded-t-2xl md:rounded-2xl bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] p-4 space-y-4 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#CBD5E1] dark:border-[#263B54]">
              <h2 className="text-base font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                All Navigation
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#263B54] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ALL_NAV_ITEMS.filter((i) => !['home', 'check', 'gallery'].includes(i.id)).map(
                (item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={cn(
                        'min-h-[52px] px-3 py-2.5 rounded-xl border flex items-center gap-2.5 text-sm font-semibold text-left cursor-pointer transition-colors',
                        active
                          ? 'bg-[#E0F2FE] dark:bg-[#0C4A6E] border-[#0369A1] text-[#0C4A6E] dark:text-white'
                          : 'bg-[#F8FAFC] dark:bg-[#0F1C2E] border-[#CBD5E1] dark:border-[#263B54] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0369A1]'
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0 text-[#0369A1] dark:text-[#7DD3FC]" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
