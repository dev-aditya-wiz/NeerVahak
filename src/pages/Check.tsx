/**
 * NeerVahak - Ultra-Simple 3-Step Safety Check Page
 * Fisherman Mode (default):
 *  - 4 big visual +/- cards (56px touch targets): People, Fish Crates, Ice Boxes, Water in Boat Bottom (Dry/Little/Medium/High)
 *  - Simple 3-button side strip: Left Side | Middle (Best) | Right Side
 *  - Usual Load persistence ("Save My Normal Load" / "Load Saved")
 *  - Optional "Check Rocking with Phone" secondary button
 *  - Giant high-contrast GREEN / YELLOW / RED verdict card with <=2 localized plain tips,
 *    "Hear Result" (speaks verdict + top tip), and "Share Safety Check"
 *  - ZERO naval jargon (no GM, KB, BM, KG, FSE, FFT, Wolfson, HsAmber, Freeboard cm, PORT/STBD)
 *
 * Engineer / Judge Mode:
 *  - Reveals the full "Technical Details (For Engineers)" accordion with all naval metrics,
 *    3D Hull Inspection, CSV export, StabilityGauge, Balance Diagram, and Fuel/Gear/Loose Catch controls.
 */

import { lazy, Suspense, useState, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Volume2,
  Eye,
  Activity,
  Download,
  ChevronDown,
  Ship,
  ArrowLeft,
  X,
  Plus,
  Minus,
  Users,
  Fish,
  Snowflake,
  Droplets,
  CheckCircle2,
  Waves,
  Bookmark,
  RotateCcw,
  Share2,
  PackagePlus,
} from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { generateActionAdvice } from '../engine/physics';
import { saveSession } from '../utils/storage';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import { t } from '../i18n/translations';
import {
  SurfaceCard,
  ActionButton,
  StabilityGauge,
  VerdictIcon,
  getVerdictSymbol,
  BoatBalanceVisual,
  LiveBoatSensorVisual,
  ResilientBoatImage,
  BoatLoadingSkeleton,
  MarineCompass,
} from '../components';
import type { WeatherDisplayData } from '../utils/weather';
import { cn } from '../utils/cn';

const LazyBoat3DViewer = lazy(() =>
  import('../components/Boat3DViewer').then((m) => ({ default: m.Boat3DViewer }))
);

export const USUAL_LOAD_KEY = 'neervahak_usual_load';

const WATER_LEVELS = [
  { cm: 0, labelKey: 'waterLevelDry' },
  { cm: 5, labelKey: 'waterLevelLittle' },
  { cm: 15, labelKey: 'waterLevelMedium' },
  { cm: 25, labelKey: 'waterLevelHigh' },
] as const;

interface CheckProps {
  currentLanguage: string;
  onLanguageChange?: (lang: string) => void;
  onBack: () => void;
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  showCalibration: boolean;
  calibrationComplete: boolean;
  onCalibrationStart: () => void;
  onCalibrationStop: () => void;
  showDemoMode: () => void;
  onLoadChange: (load: LoadState) => void;
  showDetails?: () => void;
  showAdvanced?: () => void;
  showCalibratePage?: () => void;
  onChangeBoat?: () => void;
  engineerMode?: boolean;
  weather?: WeatherDisplayData | null;
}

const ZONE_MAP: Record<'PORT' | 'CENTER' | 'STBD', number> = {
  PORT: -0.7,
  CENTER: 0,
  STBD: 0.7,
};

type UnitAdjustableType = 'crew' | 'catch' | 'ice';

const UNIT_WEIGHT_PRESETS: Record<UnitAdjustableType, number[]> = {
  crew: [55, 70, 85],
  catch: [10, 15, 25],
  ice: [15, 25, 40],
};

const DEFAULT_UNIT_WEIGHTS: Record<UnitAdjustableType, number> = {
  crew: 70,
  catch: 15,
  ice: 25,
};

const MAX_ITEM_COUNTS: Record<'crew' | 'catch' | 'ice' | 'fuel' | 'gear', number> = {
  crew: 30,
  catch: 120,
  ice: 60,
  fuel: 40,
  gear: 50,
};

function recomputeLoadTotals(items: LoadState['items']) {
  const totals = {
    totalWeight: 0,
    totalCatchWeight: 0,
    totalCrewWeight: 0,
    totalFuelWeight: 0,
    totalGearWeight: 0,
    totalIceWeight: 0,
  };
  for (const item of items) {
    totals.totalWeight += item.totalWeight;
    if (item.type === 'catch') totals.totalCatchWeight += item.totalWeight;
    if (item.type === 'crew') totals.totalCrewWeight += item.totalWeight;
    if (item.type === 'fuel') totals.totalFuelWeight += item.totalWeight;
    if (item.type === 'gear' || item.type === 'custom') totals.totalGearWeight += item.totalWeight;
    if (item.type === 'ice') totals.totalIceWeight += item.totalWeight;
  }
  return totals;
}

function getWaterLevelIndex(cm: number): number {
  if (cm <= 0) return 0;
  if (cm <= 8) return 1;
  if (cm <= 20) return 2;
  return 3;
}

function readSavedUsualLoad(): LoadState | null {
  try {
    const raw = localStorage.getItem(USUAL_LOAD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LoadState;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function Check({
  currentLanguage,
  onBack,
  boat,
  load,
  physics,
  onLoadChange,
  showDetails,
  showAdvanced,
  showCalibratePage,
  onChangeBoat,
  engineerMode = false,
  weather = null,
}: CheckProps): ReactNode {
  const [saved, setSaved] = useState(false);
  const [deckZone, setDeckZone] = useState<'PORT' | 'CENTER' | 'STBD'>('CENTER');
  const [show3DModal, setShow3DModal] = useState(false);
  const [techOpen, setTechOpen] = useState(false);
  const [hasUsualLoad, setHasUsualLoad] = useState<boolean>(() => readSavedUsualLoad() !== null);
  const [usualFeedback, setUsualFeedback] = useState(false);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [unitWeights, setUnitWeights] = useState<Record<UnitAdjustableType, number>>(() => ({
    crew: load.items.find((i) => i.type === 'crew')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.crew,
    catch: load.items.find((i) => i.type === 'catch')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.catch,
    ice: load.items.find((i) => i.type === 'ice')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.ice,
  }));
  const verdictCardRef = useRef<HTMLDivElement | null>(null);

  const lang = (currentLanguage || 'en') as LangCode;
  const fseOptions = load.freeSurfaceOptions ?? { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 };
  const waterLevelIdx = getWaterLevelIndex(fseOptions.bilgeWaterDepthCm);
  const currentWaterLevel = WATER_LEVELS[waterLevelIdx];

  // Quietly auto-save check offline
  useEffect(() => {
    const saveRecord = async () => {
      try {
        await saveSession(boat.id, { load, physics });
        setSaved(true);
      } catch (e) {
        console.error('Local save failed:', e);
      }
    };
    if (physics) void saveRecord();
  }, [physics, boat.id, load]);

  // Haptic feedback when stability verdict transitions (strong pulse on danger)
  const prevVerdictRef = useRef<PhysicsResult['verdict'] | null>(null);
  useEffect(() => {
    if (prevVerdictRef.current !== null && prevVerdictRef.current !== physics.verdict) {
      triggerHaptic(
        physics.verdict === 'safe'
          ? 'SUCCESS'
          : physics.verdict === 'caution'
          ? 'WARNING'
          : 'DANGER'
      );
    }
    prevVerdictRef.current = physics.verdict;
  }, [physics.verdict]);

  // Hide mobile sticky verdict pill when the full verdict card is already on screen
  const [verdictInView, setVerdictInView] = useState(false);
  useEffect(() => {
    const el = verdictCardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setVerdictInView(entry.isIntersecting),
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getItemCount = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): number =>
    load.items.find((i) => i.type === typeId)?.count || 0;

  const getDefaultWeight = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): number => {
    switch (typeId) {
      case 'crew':
        return unitWeights.crew;
      case 'catch':
        return unitWeights.catch;
      case 'ice':
        return unitWeights.ice;
      case 'fuel':
        return 8.5;
      case 'gear':
        return 20;
    }
  };

  const getCustomWeight = (): number =>
    load.items.find((i) => i.type === 'custom')?.totalWeight ?? 0;

  const setUnitWeight = (typeId: UnitAdjustableType, nextUnitKg: number) => {
    const safeKg = Math.max(1, Math.min(250, Math.round(nextUnitKg)));
    setUnitWeights((prev) => ({ ...prev, [typeId]: safeKg }));
    const existingIdx = load.items.findIndex((i) => i.type === typeId);
    if (existingIdx === -1) return;
    const items = load.items.map((item, idx) =>
      idx === existingIdx
        ? {
            ...item,
            weightPerUnit: safeKg,
            totalWeight: item.count * safeKg,
          }
        : { ...item, position: { ...item.position } }
    );
    onLoadChange({ ...load, items, ...recomputeLoadTotals(items) });
  };

  const setCustomWeight = (nextTotalKg: number) => {
    const safeKg = Math.max(0, Math.min(2000, Math.round(nextTotalKg)));
    const items = load.items.map((item) => ({ ...item, position: { ...item.position } }));
    const existing = items.find((i) => i.type === 'custom');
    if (existing) {
      existing.count = safeKg > 0 ? 1 : 0;
      existing.weightPerUnit = safeKg;
      existing.totalWeight = safeKg;
      if (safeKg > 0) {
        existing.position.y = ZONE_MAP[deckZone];
      }
    } else if (safeKg > 0) {
      items.push({
        id: `custom_${Date.now()}`,
        type: 'custom',
        name: t('customGearWeight', currentLanguage),
        count: 1,
        weightPerUnit: safeKg,
        totalWeight: safeKg,
        position: { x: 0, y: ZONE_MAP[deckZone], z: 0 },
      });
    }
    onLoadChange({ ...load, items, ...recomputeLoadTotals(items) });
  };

  const getLabel = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): string => {
    switch (typeId) {
      case 'crew':
        return t('peopleOnBoat', currentLanguage);
      case 'catch':
        return t('fishCratesBuckets', currentLanguage);
      case 'ice':
        return t('iceWaterBoxes', currentLanguage);
      case 'fuel':
        return t('fuel', currentLanguage);
      case 'gear':
        return t('gearNets', currentLanguage);
    }
  };

  const updateCount = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear', delta: number) => {
    triggerHaptic('TAP');
    const items = load.items.map((item) => ({ ...item, position: { ...item.position } }));
    const existing = items.find((i) => i.type === typeId);

    if (delta < 0 && (!existing || existing.count <= 0)) return;

    const maxCount = MAX_ITEM_COUNTS[typeId];
    if (existing) {
      existing.count = Math.max(0, Math.min(maxCount, existing.count + delta));
      if (typeId === 'crew' || typeId === 'catch' || typeId === 'ice') {
        existing.weightPerUnit = unitWeights[typeId];
      }
      existing.totalWeight = existing.count * existing.weightPerUnit;
      if (delta > 0) {
        existing.position.y = ZONE_MAP[deckZone];
      }
    } else if (delta > 0) {
      const count = Math.min(maxCount, delta);
      const weightPerUnit = getDefaultWeight(typeId);
      items.push({
        id: `${typeId}_${Date.now()}`,
        type: typeId,
        name: getLabel(typeId),
        count,
        weightPerUnit,
        totalWeight: count * weightPerUnit,
        position: { x: 0, y: ZONE_MAP[deckZone], z: 0 },
      });
    }

    onLoadChange({ ...load, items, ...recomputeLoadTotals(items) });
  };

  const setWaterLevelByIndex = (nextIdx: number) => {
    triggerHaptic('TAP');
    const clampedIdx = Math.max(0, Math.min(WATER_LEVELS.length - 1, nextIdx));
    const nextCm = WATER_LEVELS[clampedIdx].cm;
    const wasDry = fseOptions.bilgeWaterDepthCm === 0;
    onLoadChange({
      ...load,
      freeSurfaceOptions: {
        ...fseOptions,
        bilgeWaterDepthCm: nextCm,
      },
    });
    if (wasDry && nextCm > 0) {
      void speakWithFallback(t('tipRemoveWater', currentLanguage), lang);
    }
  };

  const toggleLooseCatch = () => {
    const nextLoose = !fseOptions.looseCatchOnDeck;
    onLoadChange({
      ...load,
      freeSurfaceOptions: {
        ...fseOptions,
        looseCatchOnDeck: nextLoose,
      },
    });
    if (nextLoose) {
      void speakWithFallback('free_surface_warning', lang);
    }
  };

  const handleSaveUsualLoad = () => {
    triggerHaptic('SUCCESS');
    try {
      localStorage.setItem(USUAL_LOAD_KEY, JSON.stringify(load));
      setHasUsualLoad(true);
      setUsualFeedback(true);
      window.setTimeout(() => setUsualFeedback(false), 2000);
    } catch {
      // Ignore storage failures
    }
  };

  const handleLoadUsual = () => {
    triggerHaptic('TAP');
    const savedLoad = readSavedUsualLoad();
    if (!savedLoad) return;
    setUnitWeights({
      crew: savedLoad.items.find((i) => i.type === 'crew')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.crew,
      catch: savedLoad.items.find((i) => i.type === 'catch')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.catch,
      ice: savedLoad.items.find((i) => i.type === 'ice')?.weightPerUnit ?? DEFAULT_UNIT_WEIGHTS.ice,
    });
    onLoadChange({
      ...savedLoad,
      items: savedLoad.items.map((item) => ({ ...item, position: { ...item.position } })),
      freeSurfaceOptions: {
        looseCatchOnDeck: savedLoad.freeSurfaceOptions?.looseCatchOnDeck ?? false,
        bilgeWaterDepthCm: savedLoad.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0,
      },
    });
  };

  const handleExportSessionCSV = () => {
    const wolfson = physics.wolfson;
    const rows = [
      'metric,value',
      `boat,${boat.name}`,
      `deckType,${boat.deckType}`,
      `totalLoadKg,${load.totalWeight}`,
      `looseCatchOnDeck,${fseOptions.looseCatchOnDeck}`,
      `bilgeWaterDepthCm,${fseOptions.bilgeWaterDepthCm}`,
      `GM_m,${physics.GM.toFixed(3)}`,
      `FSE_m,${(physics.freeSurface?.correctionM ?? 0).toFixed(3)}`,
      `rollPeriod_s,${Number.isFinite(physics.rollPeriod) ? physics.rollPeriod.toFixed(2) : 'Infinity'}`,
      `verdict,${physics.verdict}`,
      `wolfsonZone,${wolfson?.wolfsonZone ?? 'n/a'}`,
      `freeboard_cm,${wolfson?.freeboardCm.toFixed(1) ?? 'n/a'}`,
      `HsAmber_m,${wolfson?.HsAmber.toFixed(2) ?? 'n/a'}`,
      `HsRed_m,${wolfson?.HsRed.toFixed(2) ?? 'n/a'}`,
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neervahak-check-${boat.id}-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Plain-language tips localized into the active language (max 2 tips)
  const plainTips = generateActionAdvice(load, physics, currentLanguage).slice(0, 2);
  const boatDisplayName = boat.nameLocal?.[currentLanguage] || boat.name;
  const gmMaxScale = Math.max(0.6, boat.GM_safe * 1.4);

  const verdictTone = physics.verdict;
  const verdictSymbol = getVerdictSymbol(physics.verdict);
  const verdictPlainLabel =
    physics.verdict === 'safe'
      ? t('safeToGoTitle', currentLanguage)
      : physics.verdict === 'caution'
      ? t('beCarefulTitle', currentLanguage)
      : t('dangerDoNotSailTitle', currentLanguage);

  const verdictHeading = verdictPlainLabel;

  const handleHearResult = () => {
    triggerHaptic(
      physics.verdict === 'safe'
        ? 'SUCCESS'
        : physics.verdict === 'caution'
        ? 'WARNING'
        : 'DANGER'
    );
    const topTip = plainTips[0] ?? '';
    const spokenText = topTip ? `${verdictPlainLabel}. ${topTip}` : verdictPlainLabel;
    void speakWithFallback(spokenText, lang);
  };

  const handleShareSafetyCheck = async () => {
    triggerHaptic('TAP');
    const nowText = new Date().toLocaleString(currentLanguage === 'en' ? 'en-IN' : currentLanguage, {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    });
    const statusText = `${verdictSymbol} ${verdictPlainLabel}`;
    const topTip = plainTips[0] ?? '';
    const shareText = [
      t('shareMessageHeader', currentLanguage),
      `${t('shareBoatLabel', currentLanguage)}: ${boatDisplayName}`,
      `${t('shareTimeLabel', currentLanguage)}: ${nowText}`,
      `${t('shareStatusLabel', currentLanguage)}: ${statusText}`,
      topTip,
    ]
      .filter(Boolean)
      .join('\n');

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t('shareMessageHeader', currentLanguage),
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share failed — fall through silently if AbortError
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareFeedback(true);
        window.setTimeout(() => setShareFeedback(false), 2500);
        return;
      } catch {
        // Fall through to WhatsApp link
      }
    }

    if (typeof window !== 'undefined') {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const primaryCards = [
    {
      id: 'crew' as const,
      label: t('peopleOnBoat', currentLanguage),
      displayValue: String(getItemCount('crew')),
      subText: `${getItemCount('crew')} ${t('countPeople', currentLanguage)} · ${getItemCount('crew') * unitWeights.crew} ${t('unitKg', currentLanguage)}`,
      icon: Users,
      onMinus: () => updateCount('crew', -1),
      onPlus: () => updateCount('crew', 1),
      minusDisabled: getItemCount('crew') <= 0,
      plusDisabled: false,
    },
    {
      id: 'catch' as const,
      label: t('fishCratesBuckets', currentLanguage),
      displayValue: String(getItemCount('catch')),
      subText: `${getItemCount('catch')} ${t('countCrates', currentLanguage)} · ${getItemCount('catch') * unitWeights.catch} ${t('unitKg', currentLanguage)}`,
      icon: Fish,
      onMinus: () => updateCount('catch', -1),
      onPlus: () => updateCount('catch', 1),
      minusDisabled: getItemCount('catch') <= 0,
      plusDisabled: false,
    },
    {
      id: 'ice' as const,
      label: t('iceWaterBoxes', currentLanguage),
      displayValue: String(getItemCount('ice')),
      subText: `${getItemCount('ice')} ${t('countBoxes', currentLanguage)} · ${getItemCount('ice') * unitWeights.ice} ${t('unitKg', currentLanguage)}`,
      icon: Snowflake,
      onMinus: () => updateCount('ice', -1),
      onPlus: () => updateCount('ice', 1),
      minusDisabled: getItemCount('ice') <= 0,
      plusDisabled: false,
    },
    {
      id: 'water' as const,
      label: t('waterInBoatBottom', currentLanguage),
      displayValue: t(currentWaterLevel.labelKey, currentLanguage),
      subText: null,
      icon: Droplets,
      onMinus: () => setWaterLevelByIndex(waterLevelIdx - 1),
      onPlus: () => setWaterLevelByIndex(waterLevelIdx + 1),
      minusDisabled: waterLevelIdx <= 0,
      plusDisabled: waterLevelIdx >= WATER_LEVELS.length - 1,
    },
  ];

  const customWeightKg = getCustomWeight();

  const zoneButtons: Array<{ id: 'PORT' | 'CENTER' | 'STBD'; label: string }> = [
    { id: 'PORT', label: t('leftSide', currentLanguage) },
    { id: 'CENTER', label: t('middleBest', currentLanguage) },
    { id: 'STBD', label: t('rightSide', currentLanguage) },
  ];

  const scrollToVerdict = () => {
    verdictCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const stickyPillClasses =
    physics.verdict === 'safe'
      ? 'bg-[#15803D] text-white border-[#14532D]'
      : physics.verdict === 'caution'
      ? 'bg-[#B45309] text-white border-[#92400E]'
      : 'bg-[#B91C1C] text-white border-[#7F1D1D]';

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Compact Boat Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <ResilientBoatImage
            src={boat.image || '/boats/hodi.webp?v=5'}
            alt={boatDisplayName}
            currentLanguage={currentLanguage}
            compact
            className="w-16 h-12 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] shrink-0"
          />
          <h1 className="text-nv-heading m-0 text-[var(--fg)] abyssal-text-glow leading-tight truncate">
            {boatDisplayName}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onChangeBoat && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={onChangeBoat}
              aria-label={t('changeBoat', currentLanguage)}
              className="rounded-full"
            >
              <Ship className="w-4 h-4 text-[#075985] dark:text-[#7DD3FC]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('changeBoat', currentLanguage)}</span>
            </ActionButton>
          )}
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={onBack}
            aria-label={t('home', currentLanguage)}
            className="rounded-full"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t('home', currentLanguage)}</span>
          </ActionButton>
        </div>
      </div>

      {/* Responsive Cockpit Grid:
          - Mobile (<1024px): single column (LiveBoatSensor -> Load Controls -> Verdict -> Calibrate -> Engineer)
          - Desktop (>=1024px): 2-column cockpit (Left 7: Load Controls + Engineer | Right sticky 5: LiveBoatSensor + Verdict + Calibrate) */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
        {/* LEFT COLUMN (Desktop) */}
        <div className="contents lg:block lg:col-span-7 lg:space-y-5">
          {/* Load Your Boat Card */}
          <SurfaceCard padding="md" className="order-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold m-0 text-[var(--fg)]">
                {t('addWeightOnBoat', currentLanguage)}
              </h2>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/18 border border-sky-300/40 text-xs sm:text-sm font-extrabold text-[#E0F2FE] [.daylight-harbor_&]:bg-[#E0F2FE] [.daylight-harbor_&]:text-[#0C4A6E] tabular-nums"
                data-testid="total-weight-badge"
              >
                {t('totalEstimatedWeight', currentLanguage)}: {Math.round(load.totalWeight)} {t('unitKg', currentLanguage)}
              </span>
            </div>

            {/* Simple 3-Button Visual Side Strip (Left / Middle / Right) */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#7DD3FC] [.daylight-harbor_&]:text-[#334155]">
                {t('wherePuttingLoad', currentLanguage)}
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('wherePuttingLoad', currentLanguage)}>
                {zoneButtons.map((zone) => {
                  const active = deckZone === zone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('TAP');
                        setDeckZone(zone.id);
                      }}
                      aria-pressed={active}
                      className={cn(
                        'min-h-[48px] px-2 py-2 rounded-xl border text-xs sm:text-sm font-extrabold leading-tight cursor-pointer transition-all',
                        active
                          ? zone.id === 'CENTER'
                            ? 'bg-[#15803D] text-white border-emerald-300/60 shadow-[0_0_18px_-6px_rgba(34,197,94,0.5)]'
                            : 'bg-[#0284C7] text-white border-sky-300/60 shadow-[0_0_18px_-6px_rgba(56,189,248,0.5)]'
                          : 'bg-[rgba(6,20,42,0.55)] text-[var(--fg)] border-sky-200/24 hover:border-sky-300/55 [.daylight-harbor_&]:bg-white/85 [.daylight-harbor_&]:border-[#CBD5E1]'
                      )}
                    >
                      {zone.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Clean Horizontal Load Cards + Tidy Unit-Weight Row */}
            <div className="space-y-3">
              {primaryCards.map((row) => {
                const Icon = row.icon;
                const isWater = row.id === 'water';
                const adjustableType = !isWater ? (row.id as UnitAdjustableType) : null;
                return (
                  <div
                    key={row.id}
                    className="flex flex-col gap-2.5 p-3 sm:p-4 rounded-2xl bg-[rgba(4,16,36,0.58)] backdrop-blur-lg border border-sky-200/25 [.daylight-harbor_&]:bg-[#F8FAFC] [.daylight-harbor_&]:border-[#CBD5E1] shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-sky-400/16 border border-sky-300/25 text-[#38BDF8] [.daylight-harbor_&]:bg-[#0369A1]/12 [.daylight-harbor_&]:text-[#0369A1] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-extrabold text-sm sm:text-base text-[var(--fg)] leading-tight">
                            {row.label}
                          </div>
                          {row.subText && (
                            <div className="text-[11px] sm:text-xs font-semibold text-[var(--muted)] mt-0.5 tabular-nums truncate">
                              {row.subText}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={row.onMinus}
                          disabled={row.minusDisabled}
                          aria-label={`Decrease ${row.label}`}
                          className="apple-glass-btn min-h-[44px] min-w-[44px] sm:min-h-[52px] sm:min-w-[52px] rounded-xl sm:rounded-2xl bg-red-950/75 border-2 border-red-400/65 text-red-100 [.daylight-harbor_&]:bg-[#FEE2E2] [.daylight-harbor_&]:text-[#7F1D1D] [.daylight-harbor_&]:border-[#B91C1C]/70 flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <Minus className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                        </button>

                        <span
                          className={cn(
                            'text-center font-extrabold text-[var(--fg)] tabular-nums',
                            isWater ? 'min-w-[48px] sm:min-w-[68px] text-xs sm:text-base leading-tight' : 'w-7 sm:w-10 text-lg sm:text-xl font-mono'
                          )}
                        >
                          {row.displayValue}
                        </span>

                        <button
                          type="button"
                          onClick={row.onPlus}
                          disabled={row.plusDisabled}
                          aria-label={`Increase ${row.label}`}
                          className="apple-glass-btn min-h-[44px] min-w-[44px] sm:min-h-[52px] sm:min-w-[52px] rounded-xl sm:rounded-2xl bg-[#15803D] border-2 border-emerald-300/60 text-white flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Tidy unit weight presets + compact editable kg input */}
                    {adjustableType && (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 pt-2 border-t border-sky-200/15 [.daylight-harbor_&]:border-[#CBD5E1]/70">
                        <span className="text-[11px] font-bold text-[var(--muted)] shrink-0 whitespace-nowrap leading-none sm:leading-normal">
                          {t('weightPerItem', currentLanguage)}:
                        </span>
                        <div className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0">
                          {UNIT_WEIGHT_PRESETS[adjustableType].map((presetKg) => {
                            const active = unitWeights[adjustableType] === presetKg;
                            return (
                              <button
                                key={presetKg}
                                type="button"
                                onClick={() => {
                                  triggerHaptic('TAP');
                                  setUnitWeight(adjustableType, presetKg);
                                }}
                                aria-pressed={active}
                                className={cn(
                                  'min-h-[34px] sm:min-h-[32px] px-1.5 sm:px-2 rounded-lg border text-[11px] sm:text-xs font-bold tabular-nums cursor-pointer transition-colors whitespace-nowrap shrink-0',
                                  active
                                    ? 'bg-[#0284C7] text-white border-sky-300/60'
                                    : 'bg-[rgba(6,20,42,0.58)] text-[var(--muted)] border-sky-200/24 hover:border-sky-300/55 [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:text-[#334155] [.daylight-harbor_&]:border-[#CBD5E1]'
                                )}
                              >
                                {presetKg} {t('unitKg', currentLanguage)}
                              </button>
                            );
                          })}
                          <label className="inline-flex items-center gap-1 ml-auto shrink-0 text-[11px] font-bold text-[var(--muted)]">
                            <input
                              type="number"
                              min={1}
                              max={250}
                              step={1}
                              value={unitWeights[adjustableType]}
                              onChange={(e) => {
                                const parsed = Number(e.target.value);
                                if (Number.isFinite(parsed) && parsed > 0) {
                                  setUnitWeight(adjustableType, parsed);
                                }
                              }}
                              aria-label={`${row.label} ${t('weightPerItem', currentLanguage)}`}
                              className="w-11 sm:w-14 min-h-[34px] sm:min-h-[32px] px-1 rounded-lg border border-sky-200/30 bg-[rgba(2,10,24,0.72)] text-[var(--fg)] [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:border-[#CBD5E1] text-xs font-mono font-bold text-center tabular-nums"
                            />
                            <span className="whitespace-nowrap">{t('unitKg', currentLanguage)}</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Quick visual level pills for Water in Boat Bottom (Dry / Little / Medium / High) */}
                    {isWater && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="group" aria-label={t('waterInBoatBottom', currentLanguage)}>
                        {WATER_LEVELS.map((level, idx) => {
                          const active = waterLevelIdx === idx;
                          return (
                            <button
                              key={level.labelKey}
                              type="button"
                              onClick={() => setWaterLevelByIndex(idx)}
                              aria-pressed={active}
                              className={cn(
                                'min-h-[44px] px-2 rounded-xl border text-xs font-bold leading-tight whitespace-nowrap cursor-pointer transition-colors',
                                active
                                  ? idx === 0
                                    ? 'bg-[#15803D] text-white border-emerald-300/60'
                                    : idx <= 2
                                    ? 'bg-[#B45309] text-white border-amber-300/60'
                                    : 'bg-[#B91C1C] text-white border-red-300/60'
                                  : 'bg-[rgba(6,20,42,0.52)] text-[var(--muted)] border-sky-200/22 [.daylight-harbor_&]:bg-white/80 [.daylight-harbor_&]:text-[#334155] [.daylight-harbor_&]:border-[#CBD5E1]'
                              )}
                            >
                              {t(level.labelKey, currentLanguage)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Custom Gear / Weight Row (±10 kg or direct kg input) */}
              <div className="flex flex-col gap-2.5 p-3 sm:p-4 rounded-2xl bg-[rgba(6,34,64,0.56)] backdrop-blur-lg border border-dashed border-sky-300/45 [.daylight-harbor_&]:bg-[#F0F9FF] [.daylight-harbor_&]:border-[#0369A1]/50 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-sky-400/18 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1] flex items-center justify-center shrink-0">
                      <PackagePlus className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold text-sm sm:text-base text-[var(--fg)] leading-tight">
                        {t('customGearWeight', currentLanguage)}
                      </div>
                      <div className="text-[11px] sm:text-xs font-semibold text-[var(--muted)] mt-0.5">
                        {t('customGearHint', currentLanguage)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('TAP');
                        setCustomWeight(customWeightKg - 10);
                      }}
                      disabled={customWeightKg <= 0}
                      aria-label={`Decrease ${t('customGearWeight', currentLanguage)}`}
                      className="apple-glass-btn min-h-[44px] px-3.5 rounded-xl bg-red-950/75 border-2 border-red-400/65 text-red-100 [.daylight-harbor_&]:bg-[#FEE2E2] [.daylight-harbor_&]:text-[#7F1D1D] font-extrabold text-sm cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                    >
                      −10
                    </button>

                    <label className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        step={5}
                        value={customWeightKg}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed) && parsed >= 0) {
                            setCustomWeight(parsed);
                          }
                        }}
                        aria-label={t('customGearWeight', currentLanguage)}
                        className="w-20 min-h-[44px] px-2 rounded-xl border border-sky-200/35 bg-[rgba(2,10,24,0.72)] text-[var(--fg)] [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:border-[#CBD5E1] text-base font-mono font-extrabold text-center tabular-nums"
                      />
                      <span className="text-xs font-bold text-[var(--muted)]">
                        {t('unitKg', currentLanguage)}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('TAP');
                        setCustomWeight(customWeightKg + 10);
                      }}
                      aria-label={`Increase ${t('customGearWeight', currentLanguage)}`}
                      className="apple-glass-btn min-h-[44px] px-3.5 rounded-xl bg-[#15803D] border-2 border-emerald-300/60 text-white font-extrabold text-sm cursor-pointer"
                    >
                      +10
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Usual Load Persistence (Save My Normal Load / Load Saved) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <ActionButton
                variant="secondary"
                size="sm"
                onClick={handleSaveUsualLoad}
                className="min-h-[48px] rounded-xl text-xs sm:text-sm"
              >
                {usualFeedback ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] dark:text-[#86EFAC] shrink-0" aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {usualFeedback
                    ? t('normalLoadSaved', currentLanguage)
                    : t('saveNormalLoad', currentLanguage)}
                </span>
              </ActionButton>

              <ActionButton
                variant="secondary"
                size="sm"
                onClick={handleLoadUsual}
                disabled={!hasUsualLoad}
                className="min-h-[48px] rounded-xl text-xs sm:text-sm"
              >
                <RotateCcw className="w-4 h-4 text-[#075985] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
                <span>{t('loadSaved', currentLanguage)}</span>
              </ActionButton>
            </div>
          </SurfaceCard>

          {/* Technical Details Accordion — COMPLETELY HIDDEN when engineerMode is false */}
          {engineerMode && (
            <SurfaceCard padding="none" className="order-5 overflow-hidden" data-testid="engineer-tech-details">
          <button
            type="button"
            onClick={() => setTechOpen((o) => !o)}
            aria-expanded={techOpen}
            className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between gap-2 text-left text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-white/35 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <span>{t('techDetailsAccordion', currentLanguage)}</span>
            <ChevronDown
              className={cn(
                'w-5 h-5 text-[#475569] dark:text-[#CBD5E1] transition-transform duration-200 shrink-0',
                techOpen && 'rotate-180'
              )}
            />
          </button>

          {techOpen && (
            <div className="px-5 pb-5 pt-3 border-t border-slate-900/10 dark:border-white/15 space-y-4">
              {/* Naval Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums text-xs sm:text-sm">
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">GM</div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {physics.GM.toFixed(3)} m
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('rollPeriodLabel', currentLanguage)}
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('wolfsonZoneLabel', currentLanguage)}
                  </div>
                  <div className="font-bold uppercase text-[#0F172A] dark:text-[#F8FAFC]">
                    {physics.wolfson?.wolfsonZone ?? '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('wolfsonFreeboardLabel', currentLanguage)}
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {physics.wolfson ? `${physics.wolfson.freeboardCm.toFixed(1)} cm` : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    HsAmber / HsRed
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {physics.wolfson
                      ? `${physics.wolfson.HsAmber.toFixed(2)} / ${physics.wolfson.HsRed.toFixed(2)} m`
                      : '—'}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('fseCorrectionLabel', currentLanguage)}
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {(physics.freeSurface?.correctionM ?? 0).toFixed(3)} m
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('totalLoad', currentLanguage)}
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {load.totalWeight} kg
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    KB / BM / KG
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {physics.KB.toFixed(2)} / {physics.BM.toFixed(2)} / {physics.KG.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {t('bilgeDepth', currentLanguage)}
                  </div>
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {fseOptions.bilgeWaterDepthCm} cm
                  </div>
                </div>
              </div>

              {/* Advanced Load Placement & Sloshing Controls */}
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-white/50 dark:bg-white/5 border border-white/70 dark:border-white/10">
                <div className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
                  {t('loadPlacement', currentLanguage)}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['PORT', 'CENTER', 'STBD'] as const).map((zone) => (
                    <ActionButton
                      key={zone}
                      variant={deckZone === zone ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setDeckZone(zone)}
                      aria-pressed={deckZone === zone}
                    >
                      {zone === 'PORT'
                        ? t('port', currentLanguage)
                        : zone === 'STBD'
                        ? t('stbd', currentLanguage)
                        : t('center', currentLanguage)}
                    </ActionButton>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(['fuel', 'gear'] as const).map((typeId) => (
                    <div
                      key={typeId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-white/60 dark:border-white/10"
                    >
                      <span className="text-xs font-bold truncate">{getLabel(typeId)}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCount(typeId, -1)}
                          disabled={getItemCount(typeId) <= 0}
                          aria-label={`Decrease ${getLabel(typeId)}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#FEE2E2] dark:bg-[#3F1215] border border-[#B91C1C] text-[#7F1D1D] dark:text-[#FECACA] flex items-center justify-center font-extrabold text-lg cursor-pointer disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-sm font-mono font-bold tabular-nums">
                          {getItemCount(typeId)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCount(typeId, 1)}
                          aria-label={`Increase ${getLabel(typeId)}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#15803D] border border-[#14532D] text-white flex items-center justify-center font-extrabold text-lg cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={toggleLooseCatch}
                  aria-pressed={fseOptions.looseCatchOnDeck}
                  className={cn(
                    'w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-colors',
                    fseOptions.looseCatchOnDeck
                      ? 'bg-[#B45309] text-white border-[#92400E]'
                      : 'bg-white/70 dark:bg-white/5 text-[#0F172A] dark:text-[#F8FAFC] border-white/70 dark:border-white/15'
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Waves className="w-4 h-4 shrink-0" />
                    <span>{t('looseCatchButton', currentLanguage)}</span>
                  </span>
                  <span className="uppercase">{fseOptions.looseCatchOnDeck ? t('onLabel', currentLanguage) : t('offLabel', currentLanguage)}</span>
                </button>
              </div>

              {/* Calibrated Stability Gauge & 2D Balance Diagram */}
              <StabilityGauge
                gm={physics.GM}
                rollPeriod={physics.rollPeriod}
                max={gmMaxScale}
                cautionThreshold={boat.GM_caution}
                safeThreshold={boat.GM_safe}
                verdict={physics.verdict}
                verdictLabel={t(physics.verdict, currentLanguage).toUpperCase()}
                currentLanguage={currentLanguage}
                compact
              />

              <BoatBalanceVisual
                boat={boat}
                load={load}
                physics={physics}
                currentLanguage={currentLanguage}
              />

              {/* Engineer Actions: 3D Hull View, CSV Export, Math & Curves */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ActionButton variant="secondary" size="sm" onClick={() => setShow3DModal(true)}>
                  <Eye className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
                  <span>{t('hullInspection3D', currentLanguage)}</span>
                </ActionButton>
                <ActionButton variant="secondary" size="sm" onClick={handleExportSessionCSV}>
                  <Download className="w-4 h-4" />
                  <span>{t('exportCSVShort', currentLanguage)}</span>
                </ActionButton>
                {showDetails && (
                  <ActionButton variant="secondary" size="sm" onClick={showDetails}>
                    <span>{t('showMathMark', currentLanguage)}</span>
                  </ActionButton>
                )}
                {showAdvanced && (
                  <ActionButton variant="secondary" size="sm" onClick={showAdvanced}>
                    <span>{t('whatIfCurves', currentLanguage)}</span>
                  </ActionButton>
                )}
              </div>
            </div>
          )}
        </SurfaceCard>
      )}
        </div>

        {/* RIGHT STICKY COLUMN (Desktop): LiveBoatSensorVisual + Traffic-Light Verdict + Optional Rocking Check */}
        <div className="contents lg:block lg:col-span-5 lg:self-start lg:sticky lg:top-[84px] lg:space-y-4">
          <div className="order-1">
            <LiveBoatSensorVisual
              boat={boat}
              load={load}
              physics={physics}
              currentLanguage={currentLanguage}
            />
          </div>

          <div ref={verdictCardRef} className="order-3">
            <SurfaceCard
              tone={verdictTone}
              padding="lg"
              className="space-y-4"
              role="status"
              aria-live={physics.verdict === 'danger' ? 'assertive' : 'polite'}
              aria-atomic="true"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <VerdictIcon verdict={physics.verdict} className="w-12 h-12 shrink-0" />
                <div className="min-w-0">
                  <div className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                    {verdictHeading}
                  </div>
                </div>
              </div>

              {/* At most 2 Plain-Language Action Tips */}
              {plainTips.length > 0 && (
                <ul className="space-y-2 m-0 p-3.5 rounded-2xl bg-black/28 border border-white/15 [.daylight-harbor_&]:bg-white/75 [.daylight-harbor_&]:border-black/10 list-none text-sm sm:text-base font-bold">
                  {plainTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 opacity-90" aria-hidden="true" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              )}

              {/* Prominent Hear Result + Share Safety Check Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <ActionButton
                  variant={
                    physics.verdict === 'safe'
                      ? 'safe'
                      : physics.verdict === 'caution'
                      ? 'caution'
                      : 'danger'
                  }
                  size="md"
                  fullWidth
                  onClick={handleHearResult}
                  className="min-h-[52px] px-3 rounded-2xl border-2 border-white/45 text-sm font-extrabold"
                >
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('hearResult', currentLanguage)}</span>
                </ActionButton>

                <ActionButton
                  variant="secondary"
                  size="md"
                  fullWidth
                  onClick={() => void handleShareSafetyCheck()}
                  className="min-h-[52px] px-3 rounded-2xl border border-white/35 text-sm font-extrabold"
                >
                  <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {shareFeedback
                      ? t('shareCopied', currentLanguage)
                      : t('shareSafetyCheck', currentLanguage)}
                  </span>
                </ActionButton>
              </div>

              {saved && (
                <div className="text-xs font-semibold opacity-85 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('savedOffline', currentLanguage)}</span>
                </div>
              )}
            </SurfaceCard>
          </div>

          {showCalibratePage && (
            <div className="order-4">
              <ActionButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={showCalibratePage}
                className="rounded-2xl"
              >
                <Activity className="w-5 h-5 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1] shrink-0" aria-hidden="true" />
                <span>{t('checkRockingWithPhone', currentLanguage)}</span>
              </ActionButton>
            </div>
          )}

          {/* Offline Marine Compass & Harbor Bearing Card */}
          <div className="order-6">
            <SurfaceCard padding="md">
              <MarineCompass
                currentLanguage={currentLanguage}
                weather={weather}
                compact
              />
            </SurfaceCard>
          </div>
        </div>
      </div>

      {/* Mobile Compact Sticky Bottom Verdict Pill (cleanly spaced from bottom nav & floating Ask Neer FAB) */}
      {!verdictInView && (
        <div className="lg:hidden fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-3 right-[156px] z-20 flex justify-start pointer-events-none">
          <button
            type="button"
            onClick={scrollToVerdict}
            className={cn(
              'pointer-events-auto shadow-lg rounded-full border-2 px-3 py-2 min-h-[42px] inline-flex items-center gap-1.5 text-xs font-extrabold cursor-pointer transition-transform active:scale-[0.97] max-w-full',
              stickyPillClasses
            )}
            data-testid="mobile-sticky-verdict-pill"
          >
            <span aria-hidden="true" className="shrink-0">{verdictSymbol}</span>
            <span className="truncate">{verdictPlainLabel}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono tabular-nums shrink-0">
              {Math.round(load.totalWeight)} {t('unitKg', currentLanguage)}
            </span>
          </button>
        </div>
      )}

      {/* Optional 3D Hull Inspection Modal */}
      {engineerMode && show3DModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1522]/70 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="3D Hull Inspection"
            onClick={() => setShow3DModal(false)}
          >
            <div
              className="apple-glass-card w-full max-w-3xl p-4 sm:p-5 space-y-3 bg-white/90 dark:bg-[#0F1E32]/90"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                  {t('hullInspection3D', currentLanguage)} — {boatDisplayName}
                </h2>
                <button
                  type="button"
                  onClick={() => setShow3DModal(false)}
                  aria-label="Close 3D Hull Inspection"
                  className="apple-glass-pill min-h-[44px] min-w-[44px] bg-white/70 dark:bg-white/10 border border-white/80 dark:border-white/20 flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <Suspense
                fallback={
                  <BoatLoadingSkeleton
                    dark
                    currentLanguage={currentLanguage}
                    className="h-[360px]"
                  />
                }
              >
                <LazyBoat3DViewer
                  boat={boat}
                  physics={physics}
                  load={load}
                  currentLanguage={currentLanguage}
                  className="h-[360px] sm:h-[420px] rounded-2xl"
                />
              </Suspense>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
