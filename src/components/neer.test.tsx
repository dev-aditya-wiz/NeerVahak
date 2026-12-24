/**
 * Tests for Neer Assistant, Satellite Marine Weather + 48h Cache,
 * Permissions Manager, Quick Weight Guesser, and 7-language i18n coverage.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import { translations } from '../i18n/translations';
import {
  getPermissionsSnapshot,
  loadLastCoords,
  normalizePermissionState,
  saveLastCoords,
  sendSafetyNotification,
} from '../utils/permissions';
import {
  buildMarineUrl,
  buildWeatherUrl,
  evaluateSeaCondition,
  findMatchingHourIndex,
  resolveWeatherData,
  type WeatherCachePayload,
} from '../utils/weather';
import {
  askNeerOffline,
  buildLoadStateFromBreakdown,
  calculateQuickWeight,
} from '../utils/neerAI';
import { PermissionsSetupCard } from './PermissionsSetupCard';
import { WeatherWidget } from './WeatherWidget';
import { NeerAssistant } from './NeerAssistant';
import { boats } from '../data/boats.json';
import { calculatePhysics } from '../engine/physics';
import type { BoatSpec, LoadState } from '../engine/types';

const SAMPLE_BOAT = (boats as unknown as BoatSpec[])[0];
const EMPTY_LOAD: LoadState = {
  items: [],
  totalWeight: 0,
  totalCatchWeight: 0,
  totalCrewWeight: 0,
  totalFuelWeight: 0,
  totalGearWeight: 0,
  totalIceWeight: 0,
  freeSurfaceOptions: { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 },
};

describe('Neer i18n Coverage (all 7 languages)', () => {
  const REQUIRED_KEYS = [
    'permTitle',
    'permAllowed',
    'permNeeded',
    'permBlocked',
    'permLocationLabel',
    'permCameraLabel',
    'permNotifLabel',
    'weatherTitle',
    'weatherHumidity',
    'weatherTemp',
    'weatherWind',
    'weatherWaves',
    'weatherCalm',
    'weatherModerate',
    'weatherRough',
    'weatherOfflineCache',
    'weatherSyncedAt',
    'neerAskButton',
    'neerTabChat',
    'neerTabLens',
    'neerTabWeight',
    'neerChipWeather',
    'neerChipHowTo',
    'neerChipWeight',
    'neerChipSafe',
    'lensCapturePhoto',
    'lensApplyWeight',
    'weightQuizTitle',
    'weightApplyBtn',
  ];

  it('defines every Neer, Lens, Weather, and Permissions key across all 7 languages', () => {
    const langs = ['en', 'hi', 'ta', 'ml', 'gu', 'bn', 'or'] as const;
    for (const lang of langs) {
      for (const key of REQUIRED_KEYS) {
        expect(translations[lang][key], `Missing ${lang}.${key}`).toBeTruthy();
      }
    }
  });
});

describe('Permissions Manager Utils', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('normalizes browser permission states cleanly', () => {
    expect(normalizePermissionState('granted')).toBe('granted');
    expect(normalizePermissionState('denied')).toBe('denied');
    expect(normalizePermissionState('prompt')).toBe('prompt');
    expect(normalizePermissionState(undefined)).toBe('prompt');
  });

  it('persists and loads last known GPS coordinates', () => {
    saveLastCoords({ lat: 13.0827, lon: 80.2707, capturedAt: 1000 });
    const loaded = loadLastCoords();
    expect(loaded?.lat).toBeCloseTo(13.0827, 4);
    expect(loaded?.lon).toBeCloseTo(80.2707, 4);
  });

  it('reads permissions passively without throwing when navigator.permissions is missing', async () => {
    const snap = await getPermissionsSnapshot();
    expect(['granted', 'prompt', 'denied']).toContain(snap.location);
    expect(['granted', 'prompt', 'denied']).toContain(snap.camera);
    expect(['granted', 'prompt', 'denied']).toContain(snap.notifications);
  });

  it('respects Notification permission before sending alerts', () => {
    expect(sendSafetyNotification('Alert', 'Waves high')).toBe(false);
  });
});

describe('Satellite Marine Weather & 48h Cache', () => {
  it('builds exact Open-Meteo weather and marine URLs', () => {
    const wUrl = buildWeatherUrl(13.08, 80.27);
    const mUrl = buildMarineUrl(13.08, 80.27);
    expect(wUrl).toContain('https://api.open-meteo.com/v1/forecast?latitude=13.08&longitude=80.27');
    expect(wUrl).toContain('relative_humidity_2m');
    expect(wUrl).toContain('forecast_days=2');
    expect(mUrl).toContain('https://marine-api.open-meteo.com/v1/marine?latitude=13.08&longitude=80.27');
    expect(mUrl).toContain('wave_height,wave_period,swell_wave_height');
    expect(mUrl).toContain('forecast_days=2');
  });

  it('cross-checks wave height and wind gusts against boat Wolfson thresholds', () => {
    const calm = evaluateSeaCondition(0.4, 15, { HsAmber: 0.9, HsRed: 1.6 });
    expect(calm.seaCondition).toBe('calm');
    expect(calm.thresholdExceeded).toBe('none');

    const amber = evaluateSeaCondition(1.0, 20, { HsAmber: 0.9, HsRed: 1.6 });
    expect(amber.seaCondition).toBe('moderate');
    expect(amber.thresholdExceeded).toBe('amber');

    const gusty = evaluateSeaCondition(0.4, 38, { HsAmber: 0.9, HsRed: 1.6 });
    expect(gusty.seaCondition).toBe('moderate');
    expect(gusty.windGustAlert).toBe(true);

    const rough = evaluateSeaCondition(1.8, 25, { HsAmber: 0.9, HsRed: 1.6 });
    expect(rough.seaCondition).toBe('rough');
    expect(rough.thresholdExceeded).toBe('red');
  });

  it('matches current hour from cached 48-hour forecast when offline', () => {
    const t0 = new Date('2026-12-24T10:00:00Z');
    const t1 = new Date('2026-12-24T11:00:00Z');
    const t2 = new Date('2026-12-24T12:00:00Z');
    const payload: WeatherCachePayload = {
      coords: { lat: 13.08, lon: 80.27 },
      isDefaultCoords: false,
      syncedAt: t0.getTime(),
      weather: {
        current: { temperature_2m: 28, relative_humidity_2m: 70, wind_speed_10m: 12, wind_gusts_10m: 18 },
        hourly: {
          time: [t0.toISOString(), t1.toISOString(), t2.toISOString()],
          temperature_2m: [28, 30, 31],
          relative_humidity_2m: [70, 78, 82],
          wind_speed_10m: [12, 18, 22],
          precipitation_probability: [10, 20, 40],
        },
      },
      marine: {
        current: { wave_height: 0.5, wave_period: 7 },
        hourly: {
          time: [t0.toISOString(), t1.toISOString(), t2.toISOString()],
          wave_height: [0.5, 1.1, 1.9],
          wave_period: [7, 8, 9],
        },
      },
    };

    expect(findMatchingHourIndex(payload.weather.hourly?.time, t1.getTime() + 10 * 60 * 1000)).toBe(1);
    const offline = resolveWeatherData(payload, 'cache', { HsAmber: 1.0, HsRed: 1.8 }, t1.getTime());
    expect(offline.source).toBe('cache');
    expect(offline.temperatureC).toBe(30);
    expect(offline.humidityPct).toBe(78);
    expect(offline.waveHeightM).toBe(1.1);
    expect(offline.seaCondition).toBe('moderate');
    expect(offline.syncedTimeLabel).toMatch(/^\d{2}:\d{2}$/);
  });
});

describe('Neer AI Offline Engine & Quick Weight Guesser', () => {
  it('calculates quick weight quiz totals accurately and builds valid LoadState', () => {
    const q = calculateQuickWeight({
      adults: 4,
      build: 'average',
      catchLevel: 'full',
      iceLevel: 'oneTwo',
      gearLevel: 'engineAndFuel',
    });
    expect(q.crewKg).toBe(280);
    expect(q.catchKg).toBe(75);
    expect(q.iceKg).toBe(50);
    expect(q.gearKg).toBe(75);
    expect(q.totalKg).toBe(480);

    const nextLoad = buildLoadStateFromBreakdown(
      { ...EMPTY_LOAD, freeSurfaceOptions: { looseCatchOnDeck: true, bilgeWaterDepthCm: 5 } },
      {
        crewKg: q.crewKg,
        catchKg: q.catchKg,
        iceKg: q.iceKg,
        gearKg: q.gearKg,
        crewCount: q.adults,
        crewWeightPerUnit: q.weightPerAdult,
        catchCrates: q.catchCrates,
        iceBoxes: q.iceBoxes,
      },
      'en'
    );
    expect(nextLoad.totalWeight).toBe(480);
    expect(nextLoad.freeSurfaceOptions?.looseCatchOnDeck).toBe(true);
    expect(nextLoad.freeSurfaceOptions?.bilgeWaterDepthCm).toBe(5);
  });

  it('answers offline intents for weather, how-to, weight, and safety', () => {
    const physics = calculatePhysics(SAMPLE_BOAT, EMPTY_LOAD);
    const ctx = {
      language: 'en',
      boat: SAMPLE_BOAT,
      load: EMPTY_LOAD,
      physics,
      weather: {
        source: 'cache' as const,
        syncedAt: Date.now(),
        syncedTimeLabel: '14:20',
        coords: { lat: 13.08, lon: 80.27 },
        isDefaultCoords: false,
        temperatureC: 29,
        humidityPct: 76,
        windSpeedKmh: 16,
        windGustsKmh: 22,
        precipitationMm: 0,
        precipitationProbPct: 10,
        weatherCode: 1,
        waveHeightM: 0.7,
        wavePeriodS: 7,
        swellWaveHeightM: 0.4,
        seaCondition: 'calm' as const,
        thresholdExceeded: 'none' as const,
        windGustAlert: false,
      },
    };

    const w = askNeerOffline("Today's Weather & Humidity", ctx);
    expect(w.source).toBe('offline');
    expect(w.text).toContain('76%');
    expect(w.text).toContain('14:20');

    const wt = askNeerOffline('Estimate my boat weight', ctx);
    expect(wt.suggestedTab).toBe('weight');

    const how = askNeerOffline('How to use this app', ctx);
    expect(how.text).toContain('1)');
    expect(how.text).toContain('3)');

    const safe = askNeerOffline('Is my boat safe?', ctx);
    expect(safe.text).toContain(SAMPLE_BOAT.name);
  });
});

describe('Neer UI Components', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it('renders PermissionsSetupCard with Allowed / Needed / Blocked pills', () => {
    act(() => {
      root.render(
        <PermissionsSetupCard
          currentLanguage="en"
          permissions={{ location: 'granted', camera: 'prompt', notifications: 'denied' }}
          onPermissionsChange={vi.fn()}
        />
      );
    });

    expect(container.querySelector('[data-testid="perm-status-location"]')?.textContent).toContain('Allowed');
    expect(container.querySelector('[data-testid="perm-status-camera"]')?.textContent).toContain('Needed');
    expect(container.querySelector('[data-testid="perm-status-notifications"]')?.textContent).toContain('Blocked');
    expect(container.querySelector('[data-testid="perm-allow-location"]')).toBeNull();
    expect(container.querySelector('[data-testid="perm-allow-camera"]')).not.toBeNull();
  });

  it('renders WeatherWidget with Offline Cache timestamp badge and sea condition', () => {
    act(() => {
      root.render(
        <WeatherWidget
          currentLanguage="en"
          weather={{
            source: 'cache',
            syncedAt: Date.now(),
            syncedTimeLabel: '09:45',
            coords: { lat: 13.08, lon: 80.27 },
            isDefaultCoords: false,
            temperatureC: 30,
            humidityPct: 81,
            windSpeedKmh: 19,
            windGustsKmh: 28,
            precipitationMm: 0,
            precipitationProbPct: 20,
            weatherCode: 2,
            waveHeightM: 1.2,
            wavePeriodS: 8,
            swellWaveHeightM: 0.6,
            seaCondition: 'moderate',
            thresholdExceeded: 'amber',
            windGustAlert: false,
          }}
        />
      );
    });

    expect(container.querySelector('[data-testid="weather-sync-badge"]')?.textContent).toContain('Offline Cache');
    expect(container.querySelector('[data-testid="weather-sync-badge"]')?.textContent).toContain('09:45');
    expect(container.querySelector('[data-testid="sea-condition-badge"]')?.textContent).toContain('Moderate');
    expect(container.textContent).toContain('81%');
    expect(container.textContent).toContain('1.2');
  });

  it('opens Neer drawer, switches to Weight Quiz, and applies calculated weight', () => {
    const onApplyLoad = vi.fn();
    const onNavigateToCheck = vi.fn();
    const physics = calculatePhysics(SAMPLE_BOAT, EMPTY_LOAD);

    act(() => {
      root.render(
        <NeerAssistant
          currentLanguage="en"
          boat={SAMPLE_BOAT}
          load={EMPTY_LOAD}
          physics={physics}
          weather={null}
          permissions={{ location: 'prompt', camera: 'prompt', notifications: 'prompt' }}
          onPermissionsChange={vi.fn()}
          onApplyLoad={onApplyLoad}
          onNavigateToCheck={onNavigateToCheck}
        />
      );
    });

    const fab = container.querySelector('[data-testid="neer-fab-button"]') as HTMLButtonElement;
    expect(fab).not.toBeNull();
    act(() => {
      fab.click();
    });

    const weightTab = document.body.querySelector('[data-testid="neer-tab-weight"]') as HTMLButtonElement;
    expect(weightTab).not.toBeNull();
    act(() => {
      weightTab.click();
    });

    // Default: 3 avg adults (210) + half catch (30) + 1-2 ice boxes (50) + nets (20) = 310 kg
    const totalEl = document.body.querySelector('[data-testid="weight-quiz-total"]');
    expect(totalEl?.textContent).toContain('310');

    const applyBtn = document.body.querySelector('[data-testid="weight-quiz-apply"]') as HTMLButtonElement;
    act(() => {
      applyBtn.click();
    });

    expect(onApplyLoad).toHaveBeenCalledTimes(1);
    expect(onApplyLoad.mock.calls[0][0].totalWeight).toBe(310);
    expect(onNavigateToCheck).toHaveBeenCalledTimes(1);
  });
});
