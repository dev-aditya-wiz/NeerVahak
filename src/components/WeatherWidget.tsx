/**
 * WeatherWidget - Compact outdoor-readable satellite marine weather card.
 * Displays Humidity (%), Temperature (°C), Wind (km/h), Wave Height (m) in a
 * clean 2x2 grid with full unclipped units, adaptive high-contrast ink,
 * Sea Condition Badge (Calm / Moderate / Rough), and Offline Cache timestamp.
 */

import type { ReactNode } from 'react';
import {
  Waves,
  Wind,
  Droplets,
  Thermometer,
  RefreshCw,
  Volume2,
  Satellite,
  WifiOff,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  OctagonX,
} from 'lucide-react';
import {
  formatWeatherSummaryForSpeech,
  type WeatherDisplayData,
} from '../utils/weather';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import { t } from '../i18n/translations';
import { SurfaceCard } from './ui/SurfaceCard';
import { cn } from '../utils/cn';

export interface WeatherWidgetProps {
  currentLanguage: string;
  weather: WeatherDisplayData | null;
  loading?: boolean;
  onRefresh?: () => void;
  onOpenPermissions?: () => void;
  embedded?: boolean;
  className?: string;
}

const SEA_BADGE_MAP = {
  calm: {
    labelKey: 'weatherCalm',
    symbol: '✓',
    boatKey: 'weatherSafeForBoat',
    badgeClass:
      'bg-[#DCFCE7] text-[#14532D] border-[#15803D] dark:bg-[#0B331E] dark:text-[#BBF7D0] dark:border-[#22C55E]',
    Icon: CheckCircle2,
  },
  moderate: {
    labelKey: 'weatherModerate',
    symbol: '⚠',
    boatKey: 'weatherCautionForBoat',
    badgeClass:
      'bg-[#FEF3C7] text-[#78350F] border-[#B45309] dark:bg-[#3A2308] dark:text-[#FDE68A] dark:border-[#F59E0B]',
    Icon: AlertTriangle,
  },
  rough: {
    labelKey: 'weatherRough',
    symbol: '✕',
    boatKey: 'weatherRoughForBoat',
    badgeClass:
      'bg-[#FEE2E2] text-[#7F1D1D] border-[#B91C1C] dark:bg-[#3F1215] dark:text-[#FECACA] dark:border-[#EF4444]',
    Icon: OctagonX,
  },
} as const;

export function WeatherWidget({
  currentLanguage,
  weather,
  loading = false,
  onRefresh,
  onOpenPermissions,
  embedded = false,
  className,
}: WeatherWidgetProps): ReactNode {
  const lang = currentLanguage as LangCode;

  const handleSpeak = () => {
    triggerHaptic('TAP');
    void speakWithFallback(formatWeatherSummaryForSpeech(weather, currentLanguage), lang);
  };

  const renderWrapper = (content: ReactNode) => {
    if (embedded) {
      return (
        <div
          className={cn('flex flex-col gap-3', className)}
          data-testid="weather-widget"
        >
          {content}
        </div>
      );
    }
    return (
      <SurfaceCard
        padding="md"
        className={cn('space-y-3', className)}
        data-testid="weather-widget"
      >
        {content}
      </SurfaceCard>
    );
  };

  if (!weather) {
    return renderWrapper(
      <>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Satellite className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-sky-100 m-0 truncate">
              {t('weatherTitle', currentLanguage)}
            </h2>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="apple-glass-pill min-h-[38px] px-3 bg-slate-100 hover:bg-sky-50 border border-slate-300 text-xs font-bold text-slate-900 dark:bg-[#0B203B] dark:hover:bg-[#102B4F] dark:border-sky-300/30 dark:text-sky-100 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
              <span>{t('weatherRefresh', currentLanguage)}</span>
            </button>
          )}
        </div>
        <p className="text-sm font-medium text-slate-600 dark:text-slate-200 m-0">
          {loading ? `${t('weatherTitle', currentLanguage)}...` : t('weatherUnavailable', currentLanguage)}
        </p>
      </>
    );
  }

  const meta = SEA_BADGE_MAP[weather.seaCondition];
  const SeaIcon = meta.Icon;

  return renderWrapper(
    <>
      {/* Header Row 1: Title + Sea Condition Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Waves className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-sky-100 m-0">
            {t('weatherTitle', currentLanguage)}
          </h2>
        </div>

        <span
          className={cn(
            'shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-extrabold',
            meta.badgeClass
          )}
          data-testid="sea-condition-badge"
        >
          <SeaIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span aria-hidden="true">{meta.symbol}</span>
          <span>{t(meta.labelKey, currentLanguage)}</span>
        </span>
      </div>

      {/* Header Row 2: Unclipped Sync Source Pill + Aligned Listen / Refresh Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap',
            weather.source === 'cache'
              ? 'bg-[#FEF3C7] border-[#B45309] text-[#78350F] dark:bg-[#3A2308] dark:border-[#F59E0B]/70 dark:text-[#FDE68A]'
              : 'bg-[#E0F2FE] border-[#0284C7]/40 text-[#0C4A6E] dark:bg-[#082B4A] dark:border-sky-300/40 dark:text-sky-100'
          )}
          data-testid="weather-sync-badge"
        >
          {weather.source === 'cache' ? (
            <>
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t('weatherOfflineCache', currentLanguage)} • {weather.syncedTimeLabel}
              </span>
            </>
          ) : (
            <>
              <Satellite className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t('weatherLiveSatellite', currentLanguage)} • {weather.syncedTimeLabel}
              </span>
            </>
          )}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSpeak}
            aria-label={t('weatherListen', currentLanguage)}
            className="rounded-full min-h-[34px] px-2.5 bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#0284C7]/40 text-[#0C4A6E] dark:bg-[#082B4A] dark:hover:bg-[#0D3A61] dark:border-sky-300/35 dark:text-sky-100 inline-flex items-center justify-center gap-1 text-xs font-bold cursor-pointer transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('neerSpeak', currentLanguage)}</span>
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="rounded-full min-h-[34px] min-w-[34px] bg-slate-100 hover:bg-sky-50 border border-slate-300 text-slate-800 dark:bg-[#0B203B] dark:hover:bg-[#112C50] dark:border-sky-300/30 dark:text-sky-100 inline-flex items-center justify-center cursor-pointer disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Core Marine Metrics — Clean 2x2 Grid with Full Unclipped Units */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="p-3 rounded-xl bg-slate-50/95 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-200">
            <Droplets className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t('weatherHumidity', currentLanguage)}</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-sky-100 mt-1 whitespace-nowrap">
            {weather.humidityPct !== null ? `${Math.round(weather.humidityPct)}%` : '—'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50/95 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-200">
            <Thermometer className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D] shrink-0" aria-hidden="true" />
            <span>{t('weatherTemp', currentLanguage)}</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-sky-100 mt-1 whitespace-nowrap">
            {weather.temperatureC !== null ? `${Math.round(weather.temperatureC)}°C` : '—'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50/95 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-200">
            <Wind className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t('weatherWind', currentLanguage)}</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-sky-100 mt-1 whitespace-nowrap">
            {weather.windSpeedKmh !== null ? `${Math.round(weather.windSpeedKmh)}` : '—'}
            <span className="text-xs font-bold ml-1 text-slate-600 dark:text-slate-200">km/h</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50/95 border border-slate-200 dark:bg-[#041226]/75 dark:border-sky-300/20">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-200">
            <Waves className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t('weatherWaves', currentLanguage)}</span>
          </div>
          <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-sky-100 mt-1 whitespace-nowrap">
            {weather.waveHeightM !== null ? `${weather.waveHeightM.toFixed(1)}` : '—'}
            <span className="text-xs font-bold ml-1 text-slate-600 dark:text-slate-200">m</span>
          </div>
        </div>
      </div>

      {/* Boat Wave Limit Note & Optional GPS Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-200 pt-1">
        <span>{t(meta.boatKey, currentLanguage)}</span>
        {weather.isDefaultCoords && onOpenPermissions && (
          <button
            type="button"
            onClick={onOpenPermissions}
            className="inline-flex items-center gap-1 text-[#0369A1] dark:text-[#7DD3FC] font-bold underline cursor-pointer bg-transparent border-0 p-0"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('weatherDefaultHarbor', currentLanguage)}</span>
          </button>
        )}
      </div>
    </>
  );
}
