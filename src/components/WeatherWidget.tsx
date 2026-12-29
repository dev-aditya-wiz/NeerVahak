/**
 * WeatherWidget - Daylight Maritime Instrument satellite marine weather card.
 * Displays Humidity (%), Temperature (°C), Wind (km/h), Wave Height (m) in a
 * clean 2x2 grid with crisp #0B1F3A ink and unclipped values.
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
    badgeClass: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]',
    Icon: CheckCircle2,
  },
  moderate: {
    labelKey: 'weatherModerate',
    symbol: '⚠',
    boatKey: 'weatherCautionForBoat',
    badgeClass: 'bg-[#FEF3C7] text-[#78350F] border-[#D97706]',
    Icon: AlertTriangle,
  },
  rough: {
    labelKey: 'weatherRough',
    symbol: '✕',
    boatKey: 'weatherRoughForBoat',
    badgeClass: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]',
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
            <Satellite className="w-4 h-4 text-[#0369A1] shrink-0" aria-hidden="true" />
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#475569] m-0 truncate">
              {t('weatherTitle', currentLanguage)}
            </h2>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="min-h-[38px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
              <span>{t('weatherRefresh', currentLanguage)}</span>
            </button>
          )}
        </div>
        <p className="text-sm font-medium text-[#475569] m-0">
          {loading ? `${t('weatherTitle', currentLanguage)}...` : t('weatherUnavailable', currentLanguage)}
        </p>
      </>
    );
  }

  const meta = SEA_BADGE_MAP[weather.seaCondition];
  const SeaIcon = meta.Icon;

  return renderWrapper(
    <>
      {/* Header Row: Sea Condition Badge + Sync Source */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            'shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold',
            meta.badgeClass
          )}
          data-testid="sea-condition-badge"
        >
          <SeaIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span aria-hidden="true">{meta.symbol}</span>
          <span>{t(meta.labelKey, currentLanguage)}</span>
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSpeak}
            aria-label={t('weatherListen', currentLanguage)}
            className="rounded-lg min-h-[34px] px-2.5 bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] inline-flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span>{t('neerSpeak', currentLanguage)}</span>
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weatherRefresh', currentLanguage)}
              className="rounded-lg min-h-[34px] min-w-[34px] bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] inline-flex items-center justify-center cursor-pointer disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Sync Source Pill */}
      <div>
        <span
          className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold whitespace-nowrap tabular-nums',
            weather.source === 'cache'
              ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
              : 'bg-[#F0F9FF] border-[#BAE6FD] text-[#0369A1]'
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
      </div>

      {/* 4 Core Marine Metrics — Clean 2x2 Grid with Unclipped Values */}
      <div className="grid grid-cols-2 gap-2.5 tabular-nums">
        <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Droplets className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span className="leading-tight">{t('weatherHumidity', currentLanguage)}</span>
          </div>
          <div className="text-xl font-bold text-[#0B1F3A] mt-1 whitespace-nowrap">
            {weather.humidityPct !== null ? `${Math.round(weather.humidityPct)}%` : '—'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Thermometer className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
            <span className="leading-tight">{t('weatherTemp', currentLanguage)}</span>
          </div>
          <div className="text-xl font-bold text-[#0B1F3A] mt-1 whitespace-nowrap">
            {weather.temperatureC !== null ? `${Math.round(weather.temperatureC)}°C` : '—'}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Wind className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span className="leading-tight">{t('weatherWind', currentLanguage)}</span>
          </div>
          <div className="text-xl font-bold text-[#0B1F3A] mt-1 whitespace-nowrap">
            {weather.windSpeedKmh !== null ? `${Math.round(weather.windSpeedKmh)}` : '—'}
            <span className="text-xs font-semibold ml-1 text-[#475569]">km/h</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <Waves className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span className="leading-tight">{t('weatherWaves', currentLanguage)}</span>
          </div>
          <div className="text-xl font-bold text-[#0B1F3A] mt-1 whitespace-nowrap">
            {weather.waveHeightM !== null ? `${weather.waveHeightM.toFixed(1)}` : '—'}
            <span className="text-xs font-semibold ml-1 text-[#475569]">m</span>
          </div>
        </div>
      </div>

      {/* Boat Wave Limit Note & Optional GPS Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#475569] pt-0.5">
        <span>{t(meta.boatKey, currentLanguage)}</span>
        {weather.isDefaultCoords && onOpenPermissions && (
          <button
            type="button"
            onClick={onOpenPermissions}
            className="inline-flex items-center gap-1 text-[#0369A1] hover:text-[#075985] font-semibold underline cursor-pointer bg-transparent border-0 p-0"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('weatherDefaultHarbor', currentLanguage)}</span>
          </button>
        )}
      </div>
    </>
  );
}
