/**
 * NeerVahak - Ultra-Simple Check Page
 * Main screen focuses ONLY on:
 *  (a) Crew / Fish / Ice / Bilge Water +/- tap controls
 *  (b) Optional Roll Check button
 *  (c) Big SAFE / CAUTION / DANGER result card with 1-2 plain tips & Speak Result button
 *
 * All technical naval metrics (GM, Wolfson Freeboard, HsAmber, FSE, CSV export,
 * 3D Hull view, StabilityGauge, Balance Diagram) live inside one collapsed
 * "Technical Details (For Engineers)" accordion.
 */

import { lazy, Suspense, useState, useEffect, type ReactNode } from 'react';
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
} from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { generateActionAdvice } from '../engine/physics';
import { saveSession } from '../utils/storage';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { t } from '../i18n/translations';
import {
  SurfaceCard,
  ActionButton,
  StabilityGauge,
  VerdictIcon,
  BoatBalanceVisual,
} from '../components';
import { cn } from '../utils/cn';

const LazyBoat3DViewer = lazy(() =>
  import('../components/Boat3DViewer').then((m) => ({ default: m.Boat3DViewer }))
);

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
}

const ZONE_MAP: Record<'PORT' | 'CENTER' | 'STBD', number> = {
  PORT: -0.7,
  CENTER: 0,
  STBD: 0.7,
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
    if (item.type === 'gear') totals.totalGearWeight += item.totalWeight;
    if (item.type === 'ice') totals.totalIceWeight += item.totalWeight;
  }
  return totals;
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
}: CheckProps): ReactNode {
  const [saved, setSaved] = useState(false);
  const [deckZone, setDeckZone] = useState<'PORT' | 'CENTER' | 'STBD'>('CENTER');
  const [show3DModal, setShow3DModal] = useState(false);
  const [techOpen, setTechOpen] = useState(false);

  const lang = (currentLanguage || 'en') as LangCode;
  const fseOptions = load.freeSurfaceOptions ?? { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 };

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

  const getItemCount = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): number =>
    load.items.find((i) => i.type === typeId)?.count || 0;

  const getDefaultWeight = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): number => {
    switch (typeId) {
      case 'crew':
        return 70;
      case 'catch':
        return 15;
      case 'ice':
        return 25;
      case 'fuel':
        return 8.5;
      case 'gear':
        return 20;
    }
  };

  const getLabel = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear'): string => {
    switch (typeId) {
      case 'crew':
        return t('crew', currentLanguage);
      case 'catch':
        return t('catchBuckets', currentLanguage);
      case 'ice':
        return t('iceWater', currentLanguage);
      case 'fuel':
        return t('fuel', currentLanguage);
      case 'gear':
        return t('gearNets', currentLanguage);
    }
  };

  const updateCount = (typeId: 'crew' | 'catch' | 'ice' | 'fuel' | 'gear', delta: number) => {
    const items = load.items.map((item) => ({ ...item, position: { ...item.position } }));
    const existing = items.find((i) => i.type === typeId);

    if (delta < 0 && (!existing || existing.count <= 0)) return;

    if (existing) {
      existing.count = Math.max(0, existing.count + delta);
      existing.totalWeight = existing.count * existing.weightPerUnit;
      if (delta > 0) {
        existing.position.y = ZONE_MAP[deckZone];
      }
    } else if (delta > 0) {
      const weightPerUnit = getDefaultWeight(typeId);
      items.push({
        id: `${typeId}_${Date.now()}`,
        type: typeId,
        name: getLabel(typeId),
        count: delta,
        weightPerUnit,
        totalWeight: delta * weightPerUnit,
        position: { x: 0, y: ZONE_MAP[deckZone], z: 0 },
      });
    }

    onLoadChange({ ...load, items, ...recomputeLoadTotals(items) });
  };

  const updateBilgeCm = (delta: number) => {
    const next = Math.max(0, Math.min(30, fseOptions.bilgeWaterDepthCm + delta));
    const wasDry = fseOptions.bilgeWaterDepthCm === 0;
    onLoadChange({
      ...load,
      freeSurfaceOptions: {
        ...fseOptions,
        bilgeWaterDepthCm: next,
      },
    });
    if (wasDry && next > 0) {
      void speakWithFallback('free_surface_warning', lang);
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

  const plainTips = generateActionAdvice(load, physics).slice(0, 2);
  const boatDisplayName = boat.nameLocal?.[currentLanguage] || boat.name;
  const gmMaxScale = Math.max(0.6, boat.GM_safe * 1.4);

  const verdictTone = physics.verdict;
  const verdictHeading =
    physics.verdict === 'safe'
      ? t('safe', currentLanguage).toUpperCase()
      : physics.verdict === 'caution'
      ? t('caution', currentLanguage).toUpperCase()
      : t('danger', currentLanguage).toUpperCase();

  const verdictSubtitle =
    physics.verdict === 'safe'
      ? t('safeToGo', currentLanguage)
      : physics.verdict === 'caution'
      ? t('cautionBanner', currentLanguage)
      : t('dangerBanner', currentLanguage);

  const handleSpeakResult = () => {
    void speakWithFallback(physics.verdict, lang);
  };

  const primaryRows = [
    {
      id: 'crew' as const,
      label: t('crew', currentLanguage),
      count: getItemCount('crew'),
      unitText: `${getItemCount('crew') * getDefaultWeight('crew')} kg`,
      icon: Users,
      onMinus: () => updateCount('crew', -1),
      onPlus: () => updateCount('crew', 1),
      minusDisabled: getItemCount('crew') <= 0,
    },
    {
      id: 'catch' as const,
      label: t('catchBuckets', currentLanguage),
      count: getItemCount('catch'),
      unitText: `${getItemCount('catch') * getDefaultWeight('catch')} kg`,
      icon: Fish,
      onMinus: () => updateCount('catch', -1),
      onPlus: () => updateCount('catch', 1),
      minusDisabled: getItemCount('catch') <= 0,
    },
    {
      id: 'ice' as const,
      label: t('iceWater', currentLanguage),
      count: getItemCount('ice'),
      unitText: `${getItemCount('ice') * getDefaultWeight('ice')} kg`,
      icon: Snowflake,
      onMinus: () => updateCount('ice', -1),
      onPlus: () => updateCount('ice', 1),
      minusDisabled: getItemCount('ice') <= 0,
    },
    {
      id: 'bilge' as const,
      label: t('bilgeDepth', currentLanguage),
      count: fseOptions.bilgeWaterDepthCm,
      unitText: fseOptions.bilgeWaterDepthCm === 0 ? t('dry', currentLanguage) : `${fseOptions.bilgeWaterDepthCm} cm`,
      icon: Droplets,
      onMinus: () => updateBilgeCm(-5),
      onPlus: () => updateBilgeCm(5),
      minusDisabled: fseOptions.bilgeWaterDepthCm <= 0,
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Compact Boat Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={boat.image || '/boats/hodi.png?v=2'}
            alt={boatDisplayName}
            className="w-14 h-10 rounded-xl object-contain p-1 bg-white/80 dark:bg-[#0C2338] border border-white/75 dark:border-white/20 shrink-0 shadow-sm"
          />
          <h1 className="text-lg sm:text-xl font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
            {boatDisplayName}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onChangeBoat && (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={onChangeBoat}
              aria-label="Change Boat"
              className="rounded-full"
            >
              <Ship className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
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
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">{t('home', currentLanguage)}</span>
          </ActionButton>
        </div>
      </div>

      {/* (a) Simple +/- Tap Controls: Crew, Fish, Ice, Bilge Water */}
      <SurfaceCard padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-1">
          <h2 className="text-base sm:text-lg font-extrabold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('addWeightOnBoat', currentLanguage)}
          </h2>
          <span className="px-3 py-1 rounded-full bg-[#0369A1]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#7DD3FC] text-xs font-extrabold tabular-nums">
            {load.totalWeight} kg
          </span>
        </div>

        <div className="space-y-2.5">
          {primaryRows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.id}
                className="flex flex-col min-[430px]:flex-row min-[430px]:items-center justify-between gap-2.5 p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/75 dark:border-white/15"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#0369A1]/12 dark:bg-[#38BDF8]/15 text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm sm:text-base text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
                      {row.label}
                    </div>
                    <div className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] tabular-nums mt-0.5">
                      {row.unitText}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={row.onMinus}
                    disabled={row.minusDisabled}
                    aria-label={`Decrease ${row.label}`}
                    className="apple-glass-btn min-h-[52px] min-w-[52px] rounded-2xl bg-[#FEE2E2]/90 dark:bg-[#3F1215]/90 border border-[#B91C1C]/60 dark:border-[#EF4444]/70 text-[#7F1D1D] dark:text-[#FECACA] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <span className="w-10 text-center text-lg font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {row.id === 'bilge' ? `${row.count}` : row.count}
                  </span>

                  <button
                    type="button"
                    onClick={row.onPlus}
                    aria-label={`Increase ${row.label}`}
                    className="apple-glass-btn min-h-[52px] min-w-[52px] rounded-2xl bg-[#15803D]/95 border border-white/30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      {/* (b) Optional Roll Check Button */}
      {showCalibratePage && (
        <ActionButton
          variant="secondary"
          size="md"
          fullWidth
          onClick={showCalibratePage}
          className="rounded-2xl"
        >
          <Activity className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />
          <span>{t('optionalRollCheck', currentLanguage)}</span>
        </ActionButton>
      )}

      {/* (c) Big High-Contrast SAFE / CAUTION / DANGER Result Card */}
      <SurfaceCard tone={verdictTone} padding="lg" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <VerdictIcon verdict={physics.verdict} className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-none">
                {verdictHeading}
              </div>
              <div className="text-sm font-bold mt-1.5 opacity-95">
                {verdictSubtitle}
              </div>
            </div>
          </div>

          <ActionButton
            variant={
              physics.verdict === 'safe'
                ? 'safe'
                : physics.verdict === 'caution'
                ? 'caution'
                : 'danger'
            }
            size="lg"
            onClick={handleSpeakResult}
            className="rounded-2xl shrink-0 border-2 border-white/50"
          >
            <Volume2 className="w-5 h-5 shrink-0" />
            <span>{t('speakResult', currentLanguage)}</span>
          </ActionButton>
        </div>

        {/* 1-2 Plain-Language Tips */}
        {plainTips.length > 0 && (
          <ul className="space-y-2 m-0 p-3.5 rounded-2xl bg-white/60 dark:bg-black/25 list-none text-sm font-bold">
            {plainTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 opacity-90" aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        )}

        {saved && (
          <div className="text-xs font-semibold opacity-80 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t('savedOffline', currentLanguage)}</span>
          </div>
        )}
      </SurfaceCard>

      {/* Collapsed "Technical Details (For Engineers)" Accordion */}
      <SurfaceCard padding="none" className="overflow-hidden">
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
                  Roll Period
                </div>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Wolfson Zone
                </div>
                <div className="font-bold uppercase text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.wolfson?.wolfsonZone ?? '—'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-white/55 dark:bg-white/5 border border-white/70 dark:border-white/10">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Wolfson Freeboard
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
                  FSE Correction
                </div>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {(physics.freeSurface?.correctionM ?? 0).toFixed(3)} m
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
                        className="w-8 h-8 rounded-lg bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] flex items-center justify-center font-bold cursor-pointer disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="w-5 text-center text-xs font-mono font-bold tabular-nums">
                        {getItemCount(typeId)}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCount(typeId, 1)}
                        aria-label={`Increase ${getLabel(typeId)}`}
                        className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center font-bold cursor-pointer"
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

      {/* Optional 3D Hull Inspection Modal */}
      {show3DModal &&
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
                  <div className="h-[360px] rounded-2xl bg-[#0B1522] flex items-center justify-center text-[#7DD3FC] text-sm font-semibold">
                    {t('loading3D', currentLanguage)}
                  </div>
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
