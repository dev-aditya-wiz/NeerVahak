/**
 * NeerVahak - Check Page (Split-Pane Marine Instrument Layout)
 * - Mobile/Tablet: 4-step workflow + compact sticky Verdict/Weight summary strip
 * - Desktop (lg+): Left 7-col workspace + Right 5-col sticky Live Instrument Panel
 * - 3D Hull Inspection inside optional modal; Naval hydrostatics in collapsible accordion.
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
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  X,
  RotateCcw,
} from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { generateActionAdvice } from '../engine/physics';
import { LoadInput } from '../components/LoadInput';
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
  const [currentStep, setCurrentStep] = useState(1);
  const [saved, setSaved] = useState(false);
  const [deckZone, setDeckZone] = useState<'PORT' | 'CENTER' | 'STBD'>('CENTER');
  const [show3DModal, setShow3DModal] = useState(false);
  const [techOpen, setTechOpen] = useState(false);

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

  const adviceList = generateActionAdvice(load, physics);
  const steps = [
    { num: 1, label: 'Load', full: '1. Load' },
    { num: 2, label: 'Motion', full: '2. Motion' },
    { num: 3, label: 'Verdict', full: '3. Verdict' },
    { num: 4, label: 'Save', full: '4. Save' },
  ];

  const handleExportSessionCSV = () => {
    const wolfson = physics.wolfson;
    const rows = [
      'metric,value',
      `boat,${boat.name}`,
      `deckType,${boat.deckType}`,
      `totalLoadKg,${load.totalWeight}`,
      `looseCatchOnDeck,${load.freeSurfaceOptions?.looseCatchOnDeck ?? false}`,
      `bilgeWaterDepthCm,${load.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0}`,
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

  const verdictSurfaceClass =
    physics.verdict === 'safe'
      ? 'bg-[#DCFCE7] dark:bg-[#0B331E] border-[#15803D] dark:border-[#22C55E] text-[#14532D] dark:text-[#BBF7D0]'
      : physics.verdict === 'caution'
      ? 'bg-[#FEF3C7] dark:bg-[#3A2308] border-[#B45309] dark:border-[#F59E0B] text-[#78350F] dark:text-[#FDE68A]'
      : 'bg-[#FEE2E2] dark:bg-[#3F1215] border-[#B91C1C] dark:border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA]';

  const verdictSolidHeading =
    physics.verdict === 'safe'
      ? 'SAFE TO GO'
      : physics.verdict === 'caution'
      ? 'CAUTION'
      : 'DANGER — DO NOT SAIL';

  const gmMaxScale = Math.max(0.6, boat.GM_safe * 1.4);
  const boatDisplayName = boat.nameLocal?.[currentLanguage] || boat.name;

  const liveInstrumentPanel = (
    <div className="space-y-4">
      {/* Live Verdict Banner */}
      <div className={cn('rounded-xl border-2 p-4 space-y-3', verdictSurfaceClass)}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <VerdictIcon verdict={physics.verdict} className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
                Live Verdict
              </div>
              <div className="text-lg sm:text-xl font-extrabold leading-tight">
                {verdictSolidHeading}
              </div>
            </div>
          </div>

          <ActionButton
            variant="outline"
            size="sm"
            onClick={() =>
              void speakWithFallback(physics.verdict, (currentLanguage || 'en') as LangCode)
            }
            aria-label={t('speakVerdict', currentLanguage)}
            className="shrink-0 bg-[#FFFFFF] dark:bg-[#132236] border-current/40 text-current"
          >
            <Volume2 className="w-4 h-4" />
            <span className="hidden sm:inline">Speak</span>
          </ActionButton>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono font-bold tabular-nums opacity-90">
          <span>Load: {load.totalWeight} kg</span>
          <span>GM: {physics.GM.toFixed(2)} m</span>
          <span>
            Roll: {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
          </span>
        </div>
      </div>

      {/* Calibrated Stability Gauge */}
      <StabilityGauge
        gm={physics.GM}
        rollPeriod={physics.rollPeriod}
        max={gmMaxScale}
        cautionThreshold={boat.GM_caution}
        safeThreshold={boat.GM_safe}
        verdict={physics.verdict}
        verdictLabel={t(physics.verdict, currentLanguage).toUpperCase()}
      />

      {/* 2D Boat Balance Diagram */}
      <BoatBalanceVisual
        boat={boat}
        load={load}
        physics={physics}
        currentLanguage={currentLanguage}
      />

      {/* Plain-Language What To Do */}
      <SurfaceCard title={t('whatToDo', currentLanguage)} padding="sm">
        <ul className="space-y-1.5 m-0 p-0 list-none text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
          {adviceList.map((tip, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0369A1] dark:bg-[#7DD3FC] shrink-0" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </SurfaceCard>

      {/* Optional 3D Hull Inspection Button (Modal — Never Blocking Workflow) */}
      <ActionButton
        variant="outline"
        fullWidth
        onClick={() => setShow3DModal(true)}
      >
        <Eye className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
        <span>3D Hull Inspection</span>
      </ActionButton>

      {/* Collapsible Technical / Naval Details Accordion */}
      <div className="rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#FFFFFF] dark:bg-[#132236] overflow-hidden">
        <button
          type="button"
          onClick={() => setTechOpen((o) => !o)}
          aria-expanded={techOpen}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-left text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] cursor-pointer"
        >
          <span>Technical / Naval Details</span>
          <ChevronDown
            className={cn(
              'w-4 h-4 text-[#475569] dark:text-[#CBD5E1] transition-transform',
              techOpen && 'rotate-180'
            )}
          />
        </button>

        {techOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-[#CBD5E1] dark:border-[#263B54] space-y-3 text-xs sm:text-sm">
            <div className="grid grid-cols-2 gap-2.5 tabular-nums">
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Wolfson Zone
                </div>
                <div className="font-bold uppercase text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.wolfson?.wolfsonZone ?? '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Freeboard
                </div>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.wolfson ? `${physics.wolfson.freeboardCm.toFixed(1)} cm` : '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Hs Amber / Red
                </div>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {physics.wolfson
                    ? `${physics.wolfson.HsAmber.toFixed(2)} / ${physics.wolfson.HsRed.toFixed(2)} m`
                    : '—'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                <div className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  FSE Correction
                </div>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {(physics.freeSurface?.correctionM ?? 0).toFixed(3)} m
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <ActionButton variant="secondary" size="sm" onClick={handleExportSessionCSV}>
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </ActionButton>
              {showDetails && (
                <ActionButton variant="secondary" size="sm" onClick={showDetails}>
                  <span>{t('showMathMark', currentLanguage)}</span>
                </ActionButton>
              )}
              {showAdvanced && (
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={showAdvanced}
                  className="sm:col-span-2"
                >
                  <span>{t('whatIfCurves', currentLanguage)}</span>
                </ActionButton>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Compact Sticky Summary Strip (Mobile / Tablet only) */}
      <div
        className={cn(
          'lg:hidden sticky top-14 z-10 -mx-4 md:-mx-6 px-4 md:px-6 py-2.5 border-b flex items-center justify-between gap-2',
          verdictSurfaceClass
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <VerdictIcon verdict={physics.verdict} className="w-5 h-5 shrink-0" />
          <span className="font-extrabold text-sm uppercase truncate">
            {t(physics.verdict, currentLanguage)}
          </span>
          <span className="text-xs font-mono font-bold tabular-nums opacity-90 shrink-0">
            GM {physics.GM.toFixed(2)}m
          </span>
        </div>
        <span className="text-xs font-mono font-bold tabular-nums shrink-0">
          {load.totalWeight} kg
        </span>
      </div>

      {/* Top Row: Vessel Header + 4-Step Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={boat.image || '/boats/fishing-boat.png'}
            alt={boatDisplayName}
            className="w-14 h-10 rounded-lg object-cover border border-[#CBD5E1] dark:border-[#263B54] shrink-0 bg-[#F1F5F9] dark:bg-[#0B1522]"
          />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {boatDisplayName}
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1] m-0 font-mono tabular-nums">
              {boat.L}m × {boat.B}m •{' '}
              {boat.deckType === 'open' ? 'Open Craft' : 'Decked Craft'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onChangeBoat && (
            <ActionButton variant="outline" size="sm" onClick={onChangeBoat}>
              <Ship className="w-4 h-4" />
              <span>Change Boat</span>
            </ActionButton>
          )}
          <ActionButton variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t('home', currentLanguage)}</span>
          </ActionButton>
        </div>
      </div>

      {/* 4-Step Progress Indicator */}
      <nav aria-label="Safety Check Steps" className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
        {steps.map((step) => {
          const active = step.num === currentStep;
          const completed = step.num < currentStep;
          return (
            <button
              key={step.num}
              type="button"
              onClick={() => setCurrentStep(step.num)}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'min-h-[44px] rounded-lg px-2 py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-1',
                active
                  ? 'bg-[#0369A1] text-white'
                  : completed
                  ? 'bg-[#FFFFFF] dark:bg-[#132236] text-[#14532D] dark:text-[#86EFAC] border border-[#15803D]/40'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#FFFFFF]/70 dark:hover:bg-[#132236]/70'
              )}
            >
              <span className="hidden sm:inline">{step.full}</span>
              <span className="sm:hidden">{step.num}. {step.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Split-Pane Marine Instrument Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Step Workspace */}
        <div className="lg:col-span-7 space-y-5">
          {currentStep === 1 && (
            <SurfaceCard
              title="1. Enter Load & Placement"
              subtitle="Choose where new items are placed on deck, then adjust counts"
              padding="md"
              className="space-y-5"
            >
              {/* Deck Zone Selector */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] m-0">
                  {t('loadPlacement', currentLanguage)}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {(['PORT', 'CENTER', 'STBD'] as const).map((zone) => (
                    <ActionButton
                      key={zone}
                      variant={deckZone === zone ? 'primary' : 'secondary'}
                      size="md"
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
              </div>

              <LoadInput
                load={load}
                onChange={onLoadChange}
                boat={boat}
                currentLanguage={currentLanguage}
                deckZoneY={ZONE_MAP[deckZone]}
              />

              <div className="pt-3 border-t border-[#CBD5E1] dark:border-[#263B54] flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {t('totalLoad', currentLanguage)}: {load.totalWeight} kg
                </span>
                <ActionButton size="lg" variant="primary" onClick={() => setCurrentStep(2)}>
                  <span>Next: Motion Check</span>
                  <ArrowRight className="w-5 h-5" />
                </ActionButton>
              </div>
            </SurfaceCard>
          )}

          {currentStep === 2 && (
            <SurfaceCard
              title="2. Motion & Roll Period Check"
              subtitle={t('placePhoneSub', currentLanguage)}
              padding="md"
              className="space-y-5"
            >
              <div className="rounded-xl bg-[#E0F2FE] dark:bg-[#0C2D48] border border-[#0369A1] dark:border-[#38BDF8] p-4 text-center space-y-1">
                <h3 className="text-base font-bold text-[#0C4A6E] dark:text-[#E0F2FE] m-0">
                  {t('placePhoneFlat', currentLanguage)}
                </h3>
                <p className="text-xs sm:text-sm text-[#0C4A6E]/90 dark:text-[#BAE6FD] m-0">
                  You can measure live roll with your phone&apos;s motion sensor or continue with the calculated roll period.
                </p>
              </div>

              <div className="flex flex-col items-center py-4 gap-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
                  {t('estimatedRollPeriod', currentLanguage)}
                </div>
                <div className="text-4xl font-mono font-bold tabular-nums text-[#0369A1] dark:text-[#7DD3FC]">
                  {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                </div>
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1] font-mono tabular-nums">
                  Current GM = {physics.GM.toFixed(3)} m
                </div>
              </div>

              {showCalibratePage && (
                <ActionButton
                  size="lg"
                  variant="outline"
                  fullWidth
                  onClick={showCalibratePage}
                >
                  <Activity className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />
                  <span>{t('measureLiveRoll', currentLanguage)}</span>
                </ActionButton>
              )}

              <div className="pt-3 border-t border-[#CBD5E1] dark:border-[#263B54] flex flex-wrap justify-between gap-3">
                <ActionButton variant="secondary" onClick={() => setCurrentStep(1)}>
                  <ArrowLeft className="w-4 h-4" />
                  <span>Adjust Load</span>
                </ActionButton>
                <ActionButton
                  size="lg"
                  variant={physics.verdict === 'danger' ? 'danger' : physics.verdict === 'caution' ? 'caution' : 'safe'}
                  onClick={() => {
                    setCurrentStep(3);
                    void speakWithFallback(physics.verdict, (currentLanguage || 'en') as LangCode);
                  }}
                >
                  <span>See Safety Verdict</span>
                  <ArrowRight className="w-5 h-5" />
                </ActionButton>
              </div>
            </SurfaceCard>
          )}

          {currentStep === 3 && (
            <SurfaceCard
              title="3. Review Safety Verdict"
              subtitle="Confirm vessel stability and recommended actions before departing"
              padding="md"
              className="space-y-5"
            >
              <div className="lg:hidden">{liveInstrumentPanel}</div>

              <div className="hidden lg:block space-y-4">
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
                  Your live calibrated verdict, stability gauge, 2D balance diagram, and plain-language guidance are displayed in the instrument panel on the right.
                </p>
                <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] space-y-2 text-sm">
                  <div className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Pre-Departure Checklist Summary
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                    <div>Total Load: <strong>{load.totalWeight} kg</strong></div>
                    <div>Crew: <strong>{load.totalCrewWeight} kg</strong></div>
                    <div>Catch: <strong>{load.totalCatchWeight} kg</strong></div>
                    <div>Fuel &amp; Gear: <strong>{load.totalFuelWeight + load.totalGearWeight} kg</strong></div>
                    <div>Ice / Water: <strong>{load.totalIceWeight} kg</strong></div>
                    <div>Bilge Water: <strong>{load.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0} cm</strong></div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#CBD5E1] dark:border-[#263B54] flex flex-wrap justify-between gap-3">
                <ActionButton variant="secondary" onClick={() => setCurrentStep(2)}>
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('back', currentLanguage)}</span>
                </ActionButton>
                <ActionButton size="lg" variant="primary" onClick={() => setCurrentStep(4)}>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{saved ? 'Saved Offline — Continue' : 'Save Offline'}</span>
                </ActionButton>
              </div>
            </SurfaceCard>
          )}

          {currentStep === 4 && (
            <SurfaceCard
              tone="safe"
              padding="lg"
              className="space-y-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xl font-bold m-0 text-current">
                    {t('offlineRecordSaved', currentLanguage)}
                  </h2>
                  <p className="text-sm m-0 mt-1 text-current opacity-90">
                    {t('offlineSub', currentLanguage)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <ActionButton variant="outline" fullWidth onClick={handleExportSessionCSV} className="bg-[#FFFFFF] dark:bg-[#132236]">
                  <Download className="w-4 h-4" />
                  <span>{t('exportCSV', currentLanguage)}</span>
                </ActionButton>
                <ActionButton
                  variant="primary"
                  fullWidth
                  onClick={() => setCurrentStep(1)}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t('startNewCheck', currentLanguage)}</span>
                </ActionButton>
              </div>
            </SurfaceCard>
          )}
        </div>

        {/* Right 5 Columns: Sticky Live Instrument Panel (Desktop) */}
        <aside
          aria-label="Live Stability Instrument Panel"
          className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20 self-start"
        >
          {liveInstrumentPanel}
        </aside>

        {/* On Mobile/Tablet steps 1, 2, 4 show compact instrument panel below workspace */}
        {currentStep !== 3 && (
          <div className="lg:hidden">{liveInstrumentPanel}</div>
        )}
      </div>

      {/* Optional 3D Hull Inspection Modal */}
      {show3DModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1522]/70"
            role="dialog"
            aria-modal="true"
            aria-label="3D Hull Inspection"
            onClick={() => setShow3DModal(false)}
          >
            <div
              className="w-full max-w-3xl rounded-2xl bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                  3D Hull Inspection — {boatDisplayName}
                </h2>
                <button
                  type="button"
                  onClick={() => setShow3DModal(false)}
                  aria-label="Close 3D Hull Inspection"
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[#CBD5E1] dark:border-[#263B54] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <Suspense
                fallback={
                  <div className="h-[360px] rounded-xl bg-[#0B1522] flex items-center justify-center text-[#7DD3FC] text-sm font-semibold">
                    Loading 3D Waterline View…
                  </div>
                }
              >
                <LazyBoat3DViewer
                  boat={boat}
                  physics={physics}
                  load={load}
                  className="h-[360px] sm:h-[420px] rounded-xl"
                />
              </Suspense>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
