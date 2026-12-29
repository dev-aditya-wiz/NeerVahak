/**
 * NeerVahak - Genuine Satellite Marine Weather & 48h Offline Cache
 * Powered by Open-Meteo (ECMWF/NOAA Forecast + NOAA WaveWatch III Marine APIs).
 * Cross-checks wave height & wind gusts against the boat's Wolfson HsAmber / HsRed limits.
 */

import { idbGetKV, idbSetKV } from './neerDB';
import {
  loadLastCoords,
  sendSafetyNotification,
  type GeoCoords,
} from './permissions';
import { t } from '../i18n/translations';

export type SeaCondition = 'calm' | 'moderate' | 'rough';

export interface BoatWaveThresholds {
  HsAmber?: number;
  HsRed?: number;
}

export interface WeatherCachePayload {
  coords: { lat: number; lon: number };
  isDefaultCoords: boolean;
  syncedAt: number;
  weather: {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      wind_speed_10m?: number;
      wind_gusts_10m?: number;
      wind_direction_10m?: number;
      precipitation?: number;
      weather_code?: number;
    };
    hourly?: {
      time?: string[];
      temperature_2m?: number[];
      relative_humidity_2m?: number[];
      wind_speed_10m?: number[];
      wind_gusts_10m?: number[];
      wind_direction_10m?: number[];
      precipitation_probability?: number[];
    };
  };
  marine?: {
    current?: {
      wave_height?: number;
      wave_period?: number;
      swell_wave_height?: number;
      wave_direction?: number;
    };
    hourly?: {
      time?: string[];
      wave_height?: number[];
      wave_period?: number[];
      swell_wave_height?: number[];
      wave_direction?: number[];
    };
  } | null;
}

export interface WeatherDisplayData {
  source: 'live' | 'cache';
  syncedAt: number;
  syncedTimeLabel: string;
  coords: { lat: number; lon: number };
  isDefaultCoords: boolean;
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  windGustsKmh: number | null;
  windDirectionDeg?: number | null;
  precipitationMm: number | null;
  precipitationProbPct: number | null;
  weatherCode: number | null;
  waveHeightM: number | null;
  wavePeriodS: number | null;
  swellWaveHeightM: number | null;
  waveDirectionDeg?: number | null;
  seaCondition: SeaCondition;
  thresholdExceeded: 'none' | 'amber' | 'red';
  windGustAlert: boolean;
}

// Default coastal harbor fallback (Veraval, Gujarat) when GPS is not yet granted
const DEFAULT_HARBOR_COORDS = { lat: 20.9077, lon: 70.3679 };
const CACHE_KEY = 'neervahak_marine_weather_48h_v1';
const CACHE_FRESH_MS = 15 * 60 * 1000; // 15 minutes
const CACHE_MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours

export function buildWeatherUrl(lat: number, lon: number): string {
  return (
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,weather_code` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability` +
    `&forecast_days=2&timezone=auto`
  );
}

export function buildMarineUrl(lat: number, lon: number): string {
  return (
    `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}` +
    `&current=wave_height,wave_period,swell_wave_height,wave_direction` +
    `&hourly=wave_height,wave_period,swell_wave_height,wave_direction` +
    `&forecast_days=2&timezone=auto`
  );
}

export function formatTimeHHMM(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function findMatchingHourIndex(times?: string[], nowMs: number = Date.now()): number {
  if (!times || times.length === 0) return -1;
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const tMs = new Date(times[i]).getTime();
    if (!Number.isFinite(tMs)) continue;
    const diff = Math.abs(nowMs - tMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function evaluateSeaCondition(
  waveHeightM: number | null,
  windGustsKmh: number | null,
  thresholds?: BoatWaveThresholds
): {
  seaCondition: SeaCondition;
  thresholdExceeded: 'none' | 'amber' | 'red';
  windGustAlert: boolean;
} {
  const hsAmber = thresholds?.HsAmber ?? 1.0;
  const hsRed = thresholds?.HsRed ?? 1.8;
  const windGustAlert = windGustsKmh !== null && windGustsKmh >= 35;

  if (
    (waveHeightM !== null && waveHeightM >= hsRed) ||
    (windGustsKmh !== null && windGustsKmh >= 50)
  ) {
    return {
      seaCondition: 'rough',
      thresholdExceeded: waveHeightM !== null && waveHeightM >= hsRed ? 'red' : 'amber',
      windGustAlert,
    };
  }

  if ((waveHeightM !== null && waveHeightM >= hsAmber) || windGustAlert) {
    return {
      seaCondition: 'moderate',
      thresholdExceeded: waveHeightM !== null && waveHeightM >= hsAmber ? 'amber' : 'none',
      windGustAlert,
    };
  }

  return {
    seaCondition: 'calm',
    thresholdExceeded: 'none',
    windGustAlert: false,
  };
}

function toFiniteOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

export function resolveWeatherData(
  payload: WeatherCachePayload,
  source: 'live' | 'cache',
  thresholds?: BoatWaveThresholds,
  nowMs: number = Date.now()
): WeatherDisplayData {
  const wCur = payload.weather.current;
  const wHr = payload.weather.hourly;
  const mCur = payload.marine?.current;
  const mHr = payload.marine?.hourly;

  const wIdx = findMatchingHourIndex(wHr?.time, nowMs);
  const mIdx = findMatchingHourIndex(mHr?.time, nowMs);

  const useHourly = source === 'cache' && wIdx >= 0;

  const temperatureC = useHourly
    ? toFiniteOrNull(wHr?.temperature_2m?.[wIdx]) ?? toFiniteOrNull(wCur?.temperature_2m)
    : toFiniteOrNull(wCur?.temperature_2m) ?? toFiniteOrNull(wHr?.temperature_2m?.[wIdx]);

  const humidityPct = useHourly
    ? toFiniteOrNull(wHr?.relative_humidity_2m?.[wIdx]) ?? toFiniteOrNull(wCur?.relative_humidity_2m)
    : toFiniteOrNull(wCur?.relative_humidity_2m) ?? toFiniteOrNull(wHr?.relative_humidity_2m?.[wIdx]);

  const windSpeedKmh = useHourly
    ? toFiniteOrNull(wHr?.wind_speed_10m?.[wIdx]) ?? toFiniteOrNull(wCur?.wind_speed_10m)
    : toFiniteOrNull(wCur?.wind_speed_10m) ?? toFiniteOrNull(wHr?.wind_speed_10m?.[wIdx]);

  const windGustsKmh = useHourly
    ? toFiniteOrNull(wHr?.wind_gusts_10m?.[wIdx]) ?? toFiniteOrNull(wCur?.wind_gusts_10m) ?? windSpeedKmh
    : toFiniteOrNull(wCur?.wind_gusts_10m) ?? toFiniteOrNull(wHr?.wind_gusts_10m?.[wIdx]) ?? windSpeedKmh;

  const precipitationMm = toFiniteOrNull(wCur?.precipitation);
  const precipitationProbPct = wIdx >= 0 ? toFiniteOrNull(wHr?.precipitation_probability?.[wIdx]) : null;
  const weatherCode = toFiniteOrNull(wCur?.weather_code);

  const useMarineHourly = source === 'cache' && mIdx >= 0;
  const waveHeightM = useMarineHourly
    ? toFiniteOrNull(mHr?.wave_height?.[mIdx]) ?? toFiniteOrNull(mCur?.wave_height)
    : toFiniteOrNull(mCur?.wave_height) ?? toFiniteOrNull(mHr?.wave_height?.[mIdx]);

  const wavePeriodS = useMarineHourly
    ? toFiniteOrNull(mHr?.wave_period?.[mIdx]) ?? toFiniteOrNull(mCur?.wave_period)
    : toFiniteOrNull(mCur?.wave_period) ?? toFiniteOrNull(mHr?.wave_period?.[mIdx]);

  const swellWaveHeightM = useMarineHourly
    ? toFiniteOrNull(mHr?.swell_wave_height?.[mIdx]) ?? toFiniteOrNull(mCur?.swell_wave_height)
    : toFiniteOrNull(mCur?.swell_wave_height) ?? toFiniteOrNull(mHr?.swell_wave_height?.[mIdx]);

  const windDirectionDeg = useHourly
    ? toFiniteOrNull(wHr?.wind_direction_10m?.[wIdx]) ?? toFiniteOrNull(wCur?.wind_direction_10m)
    : toFiniteOrNull(wCur?.wind_direction_10m) ?? toFiniteOrNull(wHr?.wind_direction_10m?.[wIdx]);

  const waveDirectionDeg = useMarineHourly
    ? toFiniteOrNull(mHr?.wave_direction?.[mIdx]) ?? toFiniteOrNull(mCur?.wave_direction)
    : toFiniteOrNull(mCur?.wave_direction) ?? toFiniteOrNull(mHr?.wave_direction?.[mIdx]);

  const evalRes = evaluateSeaCondition(waveHeightM, windGustsKmh, thresholds);

  return {
    source,
    syncedAt: payload.syncedAt,
    syncedTimeLabel: formatTimeHHMM(payload.syncedAt),
    coords: payload.coords,
    isDefaultCoords: payload.isDefaultCoords,
    temperatureC,
    humidityPct,
    windSpeedKmh,
    windGustsKmh,
    windDirectionDeg,
    precipitationMm,
    precipitationProbPct,
    weatherCode,
    waveHeightM,
    wavePeriodS,
    swellWaveHeightM,
    waveDirectionDeg,
    seaCondition: evalRes.seaCondition,
    thresholdExceeded: evalRes.thresholdExceeded,
    windGustAlert: evalRes.windGustAlert,
  };
}

async function saveWeatherCache(payload: WeatherCachePayload): Promise<void> {
  await idbSetKV(CACHE_KEY, payload);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }
}

async function loadWeatherCache(): Promise<WeatherCachePayload | null> {
  const fromIdb = await idbGetKV<WeatherCachePayload>(CACHE_KEY);
  if (fromIdb && Date.now() - fromIdb.syncedAt <= CACHE_MAX_AGE_MS) {
    return fromIdb;
  }
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WeatherCachePayload;
        if (parsed && Date.now() - parsed.syncedAt <= CACHE_MAX_AGE_MS) {
          return parsed;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }
  return null;
}

export async function fetchOrLoadMarineWeather(opts?: {
  coords?: GeoCoords;
  thresholds?: BoatWaveThresholds;
  lang?: string;
  forceRefresh?: boolean;
}): Promise<WeatherDisplayData | null> {
  const savedCoords = opts?.coords ?? loadLastCoords();
  const isDefaultCoords = !savedCoords;
  const coords = savedCoords
    ? { lat: savedCoords.lat, lon: savedCoords.lon }
    : DEFAULT_HARBOR_COORDS;

  const cached = await loadWeatherCache();
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

  if (
    !opts?.forceRefresh &&
    cached &&
    Math.abs(cached.coords.lat - coords.lat) < 0.05 &&
    Math.abs(cached.coords.lon - coords.lon) < 0.05 &&
    Date.now() - cached.syncedAt < CACHE_FRESH_MS
  ) {
    return resolveWeatherData(cached, isOnline ? 'live' : 'cache', opts?.thresholds);
  }

  if (!isOnline) {
    return cached ? resolveWeatherData(cached, 'cache', opts?.thresholds) : null;
  }

  try {
    const [weatherRes, marineRes] = await Promise.all([
      fetch(buildWeatherUrl(coords.lat, coords.lon)),
      fetch(buildMarineUrl(coords.lat, coords.lon)).catch(() => null),
    ]);

    if (!weatherRes.ok) {
      throw new Error(`Open-Meteo forecast HTTP ${weatherRes.status}`);
    }

    const weatherJson = await weatherRes.json();
    const marineJson = marineRes && marineRes.ok ? await marineRes.json() : null;

    const payload: WeatherCachePayload = {
      coords,
      isDefaultCoords,
      syncedAt: Date.now(),
      weather: weatherJson,
      marine: marineJson,
    };

    await saveWeatherCache(payload);
    const display = resolveWeatherData(payload, 'live', opts?.thresholds);

    if (display.seaCondition === 'rough') {
      sendSafetyNotification(
        t('weatherTitle', opts?.lang || 'en'),
        formatWeatherSummaryForSpeech(display, opts?.lang || 'en')
      );
    }

    return display;
  } catch {
    return cached ? resolveWeatherData(cached, 'cache', opts?.thresholds) : null;
  }
}

export function formatWeatherSummaryForSpeech(
  weather: WeatherDisplayData | null,
  lang: string = 'en'
): string {
  if (!weather) {
    return t('weatherUnavailable', lang);
  }

  const condKey =
    weather.seaCondition === 'rough'
      ? 'weatherRough'
      : weather.seaCondition === 'moderate'
      ? 'weatherModerate'
      : 'weatherCalm';

  const parts: string[] = [t(condKey, lang)];
  if (weather.temperatureC !== null) {
    parts.push(`${t('weatherTemp', lang)} ${Math.round(weather.temperatureC)}°C`);
  }
  if (weather.humidityPct !== null) {
    parts.push(`${t('weatherHumidity', lang)} ${Math.round(weather.humidityPct)}%`);
  }
  if (weather.windSpeedKmh !== null) {
    parts.push(`${t('weatherWind', lang)} ${Math.round(weather.windSpeedKmh)} km/h`);
  }
  if (weather.waveHeightM !== null) {
    parts.push(`${t('weatherWaves', lang)} ${weather.waveHeightM.toFixed(1)} m`);
  }
  if (weather.source === 'cache') {
    parts.push(`${t('weatherSyncedAt', lang)} ${weather.syncedTimeLabel}`);
  }

  return `${parts.join(', ')}.`;
}
