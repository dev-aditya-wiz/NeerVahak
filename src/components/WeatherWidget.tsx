/**
 * WeatherWidget - Compact outdoor-readable satellite marine weather card for Home.
 * Displays Humidity (%), Temperature (°C), Wind (km/h), Wave Height (m),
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
  className?: string;
}

const SEA_BADGE_MAP = {
  calm: {
    labelKey: 'weatherCalm',
    symbol: '✓',
    boatKey: 'weatherSafeForBoat',
    badgeClass:
      'bg-[#DCFCE7] dark:bg-[#0B331E] text-[#14532D] dark:text-[#BBF7D0] border-[#15803D] dark:border-[#22C55E]',
    Icon: CheckCircle2,
  },
  moderate: {
    labelKey: 'weatherModerate',
    symbol: '⚠',
    boatKey: 'weatherCautionForBoat',
    badgeClass:
      'bg-[#FEF3C7] dark:bg-[#3A2308] text-[#78350F] dark:text-[#FDE68A] border-[#B45309] dark:border-[#F59E0B]',
    Icon: AlertTriangle,
  },
  rough: {
    labelKey: 'weatherRough',
    symbol: '✕',
    boatKey: 'weatherRoughForBoat',
    badgeClass:
      'bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] border-[#B91C1C] dark:border-[#EF4444]',
    Icon: OctagonX,
  },
} as const;

export function WeatherWidget({
  currentLanguage,
  weather,
  loading = false,
  onRefresh,
  onOpenPermissions,
  className,
}: WeatherWidgetProps): ReactNode {
  const lang = currentLanguage as LangCode;

  const handleSpeak = () => {
    triggerHaptic('TAP');
    void speakWithFallback(formatWeatherSummaryForSpeech(weather, currentLanguage), lang);
  };

  if (!weather) {
    return (
      <SurfaceCard padding="md" className={cn('space-y-3', className)} data-testid="weather-widget">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Satellite className="w-5 h-5 text-[#075985] dark:text-[#7DD3FC]" aria-hidden="true" />
            <h2 className="text-nv-label uppercase text-[#0F172A] dark:text-[#F8FAFC] m-0">
              {t('weatherTitle', currentLanguage)}
            </h2>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="apple-glass-pill min-h-[44px] px-3 bg-[#F1F5F9] dark:bg-[#1B2F48] border border-[#CBD5E1] dark:border-[#3B5575] text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
              <span>{t('weatherRefresh', currentLanguage)}</span>
            </button>
          )}
        </div>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
          {loading ? `${t('weatherTitle', currentLanguage)}...` : t('weatherUnavailable', currentLanguage)}
        </p>
      </SurfaceCard>
    );
  }

  const meta = SEA_BADGE_MAP[weather.seaCondition];
  const SeaIcon = meta.Icon;

  return (
    <SurfaceCard padding="md" className={cn('space-y-3', className)} data-testid="weather-widget">
      {/* Header Row 1: Title + Sea Condition Badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Waves className="w-4 h-4 sm:w-5 sm:h-5 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
          <h2 className="text-nv-label uppercase text-[#0F172A] dark:text-[#F8FAFC] m-0 truncate">
            {t('weatherTitle', currentLanguage)}
          </h2>
        </div>

        <span
          className={cn(
            'shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full border-2 text-xs sm:text-sm font-extrabold',
            meta.badgeClass
          )}
          data-testid="sea-condition-badge"
        >
          <SeaIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
          <span aria-hidden="true">{meta.symbol}</span>
          <span>{t(meta.labelKey, currentLanguage)}</span>
        </span>
      </div>

      {/* Header Row 2: Truncated Sync Source Pill + Compact Speak/Refresh Buttons */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'min-w-0 flex-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-bold',
            weather.source === 'cache'
              ? 'bg-[#FEF3C7] dark:bg-[#3A2308] border-[#B45309] text-[#78350F] dark:text-[#FDE68A]'
              : 'bg-[#E0F2FE] dark:bg-[#0C4A6E] border-[#075985]/40 text-[#0C4A6E] dark:text-[#E0F2FE]'
          )}
          data-testid="weather-sync-badge"
        >
          {weather.source === 'cache' ? (
            <>
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {t('weatherOfflineCache', currentLanguage)} • {t('weatherSyncedAt', currentLanguage)}{' '}
                {weather.syncedTimeLabel}
              </span>
            </>
          ) : (
            <>
              <Satellite className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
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
            className="rounded-full min-h-[36px] min-w-[36px] sm:px-2.5 bg-[#E0F2FE] dark:bg-[#0C4A6E] border border-[#075985]/40 text-[#0C4A6E] dark:text-[#E0F2FE] inline-flex items-center justify-center gap-1 text-xs font-bold cursor-pointer transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t('neerSpeak', currentLanguage)}</span>
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="rounded-full min-h-[36px] min-w-[36px] bg-[#F1F5F9] dark:bg-[#1B2F48] border border-[#CBD5E1] dark:border-[#3B5575] text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center justify-center cursor-pointer disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Core Marine Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 tabular-nums">
        <div className="p-2.5 sm:p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
            <Droplets className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
            <span className="truncate">{t('weatherHumidity', currentLanguage)}</span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 sm:mt-1">
            {weather.humidityPct !== null ? `${Math.round(weather.humidityPct)}%` : '—'}
          </div>
        </div>

        <div className="p-2.5 sm:p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
            <Thermometer className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FCD34D] shrink-0" aria-hidden="true" />
            <span className="truncate">{t('weatherTemp', currentLanguage)}</span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 sm:mt-1">
            {weather.temperatureC !== null ? `${Math.round(weather.temperatureC)}°C` : '—'}
          </div>
        </div>

        <div className="p-2.5 sm:p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
            <Wind className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
            <span className="truncate">{t('weatherWind', currentLanguage)}</span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 sm:mt-1">
            {weather.windSpeedKmh !== null ? `${Math.round(weather.windSpeedKmh)}` : '—'}
            <span className="text-xs font-bold ml-0.5 text-[#475569] dark:text-[#CBD5E1]">km/h</span>
          </div>
        </div>

        <div className="p-2.5 sm:p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
            <Waves className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
            <span className="truncate">{t('weatherWaves', currentLanguage)}</span>
          </div>
          <div className="text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 sm:mt-1">
            {weather.waveHeightM !== null ? `${weather.waveHeightM.toFixed(1)}` : '—'}
            <span className="text-xs font-bold ml-0.5 text-[#475569] dark:text-[#CBD5E1]">m</span>
          </div>
        </div>
      </div>

      {/* Boat Wolfson Cross-Check Note & Optional GPS Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
        <span>{t(meta.boatKey, currentLanguage)}</span>
        {weather.isDefaultCoords && onOpenPermissions && (
          <button
            type="button"
            onClick={onOpenPermissions}
            className="inline-flex items-center gap-1 text-[#075985] dark:text-[#7DD3FC] font-bold underline cursor-pointer bg-transparent border-0 p-0"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('weatherDefaultHarbor', currentLanguage)}</span>
          </button>
        )}
      </div>
    </SurfaceCard>
  );
}
