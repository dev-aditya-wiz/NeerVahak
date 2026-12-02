/**
 * NeerVahak - Main Stability Check Page
 * 4-Step sunlight-readable, low-literacy flow with full 7-language UI + voice packs,
 * Wolfson MGN 526 zone, GLB 3D waterline viewer, GooeyGauge, and offline IndexedDB storage.
 */

import { lazy, Suspense, useState, useEffect, type ReactNode } from 'react';
import { Volume2, Eye, Activity, Download } from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { generateActionAdvice } from '../engine/physics';
import { LoadInput } from '../components/LoadInput';
import { LanguageSelector } from '../components/LanguageSelector';
import { saveSession } from '../utils/storage';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { t } from '../i18n/translations';
import {
  WaterButton,
  WaterCard,
  WaveDivider,
  GooeyGauge,
  LiquidWaterBackground,
} from '../components';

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
}

const ZONE_MAP: Record<'PORT' | 'CENTER' | 'STBD', number> = {
  PORT: -0.7,
  CENTER: 0,
  STBD: 0.7,
};

export function Check({
  currentLanguage,
  onLanguageChange,
  onBack,
  boat,
  load,
  physics,
  onLoadChange,
  showDetails,
  showAdvanced,
  showCalibratePage,
}: CheckProps): ReactNode {
  const [currentStep, setCurrentStep] = useState(1);
  const [saved, setSaved] = useState(false);
  const [deckZone, setDeckZone] = useState<'PORT' | 'CENTER' | 'STBD'>('CENTER');
  const [show3DPreview, setShow3DPreview] = useState(false);

  // Auto-save physics result to IndexedDB
  useEffect(() => {
    const saveRecord = async () => {
      try {
        await saveSession(boat.id, { load, physics });
        setSaved(true);
      } catch (e) {
        console.error('Local save failed:', e);
      }
    };

    if (physics) {
      void saveRecord();
    }
  }, [physics, boat.id, load]);

  const adviceList = generateActionAdvice(load, physics);
  const stepConfigs = [
    { title: t('step1Title', currentLanguage), subtitle: t('step1Short', currentLanguage) },
    { title: t('step2Title', currentLanguage), subtitle: t('step2Short', currentLanguage) },
    { title: t('step3Title', currentLanguage), subtitle: t('step3Short', currentLanguage) },
    { title: t('step4Title', currentLanguage), subtitle: t('step4Short', currentLanguage) },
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

  const wolfsonBadgeClass =
    physics.wolfson?.wolfsonZone === 'green'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
      : physics.wolfson?.wolfsonZone === 'amber'
      ? 'bg-amber-100 text-amber-900 border-amber-400'
      : 'bg-red-100 text-red-900 border-red-400';

  const gmMaxScale = Math.max(0.6, boat.GM_safe * 1.4);

  return (
    <div className="relative min-h-screen bg-bg-light text-fg-light dark:bg-navy-950 dark:text-white px-4 py-6 font-sans overflow-x-hidden wave-enter">
      {/* Subtle Ambient Water Background */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20 dark:opacity-45" aria-hidden="true">
        <LiquidWaterBackground variant="calm" interactive />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Progress & Language/Voice Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <WaterButton
            variant="outline"
            size="sm"
            onClick={onBack}
            className="rounded-xl"
          >
            {t('craftsBack', currentLanguage)}
          </WaterButton>

          <div className="flex flex-wrap items-center gap-2">
            {onLanguageChange && (
              <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {stepConfigs.map((step, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentStep(i + 1)}
              className={`min-h-[44px] rounded-full px-3.5 py-1.5 text-xs font-bold border transition-all ${
                i + 1 === currentStep
                  ? 'bg-sea-600 text-white border-sea-700 shadow-sm'
                  : 'bg-white/80 dark:bg-navy-800/80 border-border-light dark:border-border-dark text-muted-light dark:text-muted-dark'
              }`}
            >
              {i + 1 === currentStep ? step.title : step.subtitle}
            </button>
          ))}
        </div>

        {/* Honest Safety Scope */}
        <div className="mb-4 px-3 py-2 rounded-xl bg-sea-50/90 dark:bg-sea-950/60 border border-sea-200 dark:border-sea-800 text-xs text-sea-900 dark:text-sea-100 backdrop-blur-sm">
          {t('decisionAidNotice', currentLanguage)}
        </div>

        {/* Step Content */}
        <div className="space-y-6">
          {/* Step 1: Craft & Load */}
          {currentStep === 1 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h3 className="text-lg font-extrabold m-0">
                    {boat.nameLocal?.[currentLanguage] || boat.name}
                  </h3>
                  <p className="text-xs text-muted-light dark:text-muted-dark m-0 tabular-nums">
                    {boat.L}m × {boat.B}m •{' '}
                    {boat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase border ${
                    physics.verdict === 'safe'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                      : physics.verdict === 'caution'
                      ? 'bg-amber-100 text-amber-900 border-amber-400'
                      : 'bg-red-100 text-red-900 border-red-400'
                  }`}
                >
                  {t(physics.verdict, currentLanguage)}
                </span>
              </div>

              {/* Live Gooey Stability Feedback */}
              <GooeyGauge
                value={Math.max(0, physics.GM)}
                max={gmMaxScale}
                verdict={physics.verdict}
                size="sm"
                hapticOnVerdictChange
              />

              {/* Active Deck Zone Selector */}
              <div className="border border-border-light dark:border-navy-700 rounded-xl p-3">
                <h4 className="text-xs font-bold text-muted-light dark:text-slate-300 uppercase tracking-wider mb-2 mt-0">
                  {t('loadPlacement', currentLanguage)}
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {(['PORT', 'CENTER', 'STBD'] as const).map((zone) => (
                    <WaterButton
                      key={zone}
                      size="md"
                      haptic
                      variant={deckZone === zone ? 'primary' : 'secondary'}
                      onClick={() => setDeckZone(zone)}
                      className="rounded-xl text-xs font-extrabold"
                    >
                      {zone === 'PORT'
                        ? t('port', currentLanguage)
                        : zone === 'STBD'
                        ? t('stbd', currentLanguage)
                        : t('center', currentLanguage)}
                    </WaterButton>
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

              <WaveDivider color="sky" height="sm" />

              <div className="pt-1 flex flex-wrap justify-between items-center gap-3">
                <span className="text-sm font-bold tabular-nums">
                  {t('totalLoad', currentLanguage)}: {load.totalWeight} kg
                </span>
                <WaterButton
                  size="lg"
                  variant="primary"
                  haptic
                  onClick={() => setCurrentStep(2)}
                >
                  {t('nextMotionCheck', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}

          {/* Step 2: Motion Capture */}
          {currentStep === 2 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div className="bg-sea-50/90 dark:bg-sea-950/40 border border-sea-200 dark:border-sea-800 rounded-2xl p-4 text-center">
                <h4 className="text-base font-bold m-0">{t('placePhoneFlat', currentLanguage)}</h4>
                <p className="text-xs text-muted-light dark:text-muted-dark mt-1 mb-0">
                  {t('placePhoneSub', currentLanguage)}
                </p>
              </div>

              <div className="flex justify-center my-4">
                <div className="relative w-32 h-32">
                  <div className="absolute inset-0 rounded-full border-4 border-sea-200 dark:border-sea-800" />
                  <div
                    className="absolute inset-0 rounded-full border-4 border-sea-500 border-t-transparent transition-all duration-300"
                    style={{ transform: `rotate(${tiltDeg(physics)}deg)` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 rounded-full bg-sea-500" />
                  </div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-xl font-bold m-0 tabular-nums">
                  {t('estimatedRollPeriod', currentLanguage)}:{' '}
                  <span className="text-sea-600 dark:text-sea-300">
                    {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)}s` : '∞'}
                  </span>
                </p>
              </div>

              {showCalibratePage && (
                <WaterButton
                  size="lg"
                  variant="outline"
                  onClick={showCalibratePage}
                  className="w-full"
                >
                  <Activity className="w-5 h-5" />
                  {t('measureLiveRoll', currentLanguage)}
                </WaterButton>
              )}

              <WaveDivider color="cyan" height="sm" />

              <div className="flex justify-between items-center gap-3">
                <WaterButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentStep(1)}
                >
                  {t('adjustLoad', currentLanguage)}
                </WaterButton>
                <WaterButton
                  size="lg"
                  variant="success"
                  haptic
                  onClick={() => {
                    setCurrentStep(3);
                    void speakWithFallback(physics.verdict, (currentLanguage || 'en') as LangCode);
                  }}
                >
                  {t('seeSafetyVerdict', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}

          {/* Step 3: Explainable Review */}
          {currentStep === 3 && (
            <WaterCard className="rounded-3xl space-y-5">
              {/* Verdict Banner */}
              <div
                className="rounded-2xl p-5 text-center border-2 text-slate-900"
                style={{
                  backgroundColor:
                    physics.verdict === 'safe'
                      ? '#d1fae5'
                      : physics.verdict === 'caution'
                      ? '#fef3c7'
                      : '#fee2e2',
                  borderColor:
                    physics.verdict === 'safe'
                      ? '#059669'
                      : physics.verdict === 'caution'
                      ? '#d97706'
                      : '#dc2626',
                }}
              >
                <div className="text-3xl font-extrabold uppercase mb-1">
                  {physics.verdict === 'safe'
                    ? t('safeToGo', currentLanguage)
                    : physics.verdict === 'caution'
                    ? t('cautionBanner', currentLanguage)
                    : t('dangerBanner', currentLanguage)}
                </div>
                <div className="text-sm font-bold mb-3 tabular-nums">
                  GM = {physics.GM.toFixed(2)} m • Roll ={' '}
                  {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                </div>

                <WaterButton
                  size="md"
                  variant="secondary"
                  onClick={() => void speakWithFallback(physics.verdict, (currentLanguage || 'en') as LangCode)}
                  className="bg-white/95 text-slate-900 hover:bg-white border-slate-300"
                >
                  <Volume2 className="w-4 h-4" />
                  {t('speakVerdict', currentLanguage)}
                </WaterButton>
              </div>

              {/* Gooey Stability Gauge */}
              <GooeyGauge
                value={Math.max(0, physics.GM)}
                max={gmMaxScale}
                verdict={physics.verdict}
                tiltDeg={tiltDeg(physics)}
                size="lg"
                hapticOnVerdictChange
              />

              {/* Wolfson Freeboard Status */}
              {physics.wolfson && (
                <div className={`p-3 rounded-xl border text-sm flex items-center justify-between gap-2 ${wolfsonBadgeClass}`}>
                  <div>
                    <div className="font-bold">
                      Wolfson Freeboard: {physics.wolfson.wolfsonZone.toUpperCase()} ZONE
                    </div>
                    <div className="text-xs tabular-nums">
                      Remaining Freeboard: {physics.wolfson.freeboardCm.toFixed(0)} cm • Max Wave Limit (Hs):{' '}
                      {physics.wolfson.wolfsonZone === 'red'
                        ? `< ${physics.wolfson.HsRed.toFixed(2)} m`
                        : `${physics.wolfson.HsAmber.toFixed(2)} m`}
                    </div>
                  </div>
                </div>
              )}

              {/* Simple Action Advice */}
              <div className="bg-slate-50/90 dark:bg-navy-900/90 rounded-xl p-4 border border-border-light dark:border-navy-700 space-y-1.5">
                <div className="text-xs font-bold uppercase text-muted-light dark:text-slate-300">
                  {t('whatToDo', currentLanguage)}
                </div>
                {adviceList.map((tip, i) => (
                  <div key={i} className="text-sm font-semibold">
                    • {tip}
                  </div>
                ))}
              </div>

              {/* Toggleable 3D Waterline & Buoyancy Viewer (GLB + CAD) */}
              <div>
                <WaterButton
                  size="md"
                  variant="outline"
                  onClick={() => setShow3DPreview(!show3DPreview)}
                  className="w-full"
                >
                  <Eye className="w-4 h-4" />
                  {show3DPreview ? t('hide3DWaterline', currentLanguage) : t('view3DWaterline', currentLanguage)}
                </WaterButton>
                {show3DPreview && (
                  <div className="mt-3">
                    <Suspense
                      fallback={
                        <div className="h-[340px] rounded-3xl bg-navy-950 flex items-center justify-center text-sea-300 text-sm font-semibold">
                          Loading 3D Waterline View…
                        </div>
                      }
                    >
                      <LazyBoat3DViewer boat={boat} physics={physics} load={load} className="h-[340px]" />
                    </Suspense>
                  </div>
                )}
              </div>

              {/* Expandable Technical Links */}
              <div className="grid grid-cols-2 gap-2">
                {showDetails && (
                  <WaterButton
                    size="sm"
                    variant="secondary"
                    onClick={showDetails}
                    className="text-xs"
                  >
                    {t('showMathMark', currentLanguage)}
                  </WaterButton>
                )}
                {showAdvanced && (
                  <WaterButton
                    size="sm"
                    variant="secondary"
                    onClick={showAdvanced}
                    className="text-xs"
                  >
                    {t('whatIfCurves', currentLanguage)}
                  </WaterButton>
                )}
              </div>

              <WaveDivider color="sky" height="sm" />

              <div className="flex justify-between items-center gap-2 pt-1">
                <WaterButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentStep(2)}
                >
                  ← {t('back', currentLanguage)}
                </WaterButton>
                <WaterButton
                  size="lg"
                  variant="primary"
                  haptic
                  onClick={() => setCurrentStep(4)}
                >
                  {saved ? t('savedOffline', currentLanguage) : t('saveOffline', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}

          {/* Step 4: Offline Architecture & Export */}
          {currentStep === 4 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div>
                <h3 className="text-lg font-extrabold m-0">{t('offlineRecordSaved', currentLanguage)}</h3>
                <p className="text-emerald-600 dark:text-emerald-400 font-medium text-sm m-0">
                  {t('offlineSub', currentLanguage)}
                </p>
              </div>

              <div className="space-y-3">
                <FeatureCard
                  title="Local Craft Library"
                  subtitle="IndexedDB Vessel Store"
                  desc="8 traditional Indian craft profiles & calm-harbor baselines stored offline"
                />
                <FeatureCard
                  title="Offline Physics & FFT Engine"
                  subtitle="Zero Cloud / Zero GSM Required"
                  desc="Wolfson MGN 526, Free-Surface Effect, and Radix-2 FFT run entirely on-device"
                />
              </div>

              <WaterButton
                size="lg"
                variant="outline"
                onClick={handleExportSessionCSV}
                className="w-full"
              >
                <Download className="w-5 h-5" />
                {t('exportCSV', currentLanguage)}
              </WaterButton>

              <WaveDivider color="teal" height="sm" />

              <div className="text-center">
                <WaterButton
                  size="lg"
                  variant="primary"
                  haptic
                  onClick={() => setCurrentStep(1)}
                  className="w-full"
                >
                  {t('startNewCheck', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ title, subtitle, desc }: { title: string; subtitle: string; desc: string }): ReactNode {
  return (
    <div className="flex items-start gap-3 bg-slate-50/90 dark:bg-navy-900/90 rounded-xl p-3 border border-border-light dark:border-navy-700">
      <div className="w-8 h-8 rounded-lg bg-sea-100 dark:bg-sea-900 flex items-center justify-center shrink-0">
        ⚓
      </div>
      <div>
        <h4 className="text-sm font-bold m-0">{title}</h4>
        <p className="text-xs text-muted-light dark:text-muted-dark m-0">{subtitle}</p>
        <p className="text-[11px] text-muted-light/80 dark:text-muted-dark/80 mt-0.5 mb-0">{desc}</p>
      </div>
    </div>
  );
}

function tiltDeg(physics: PhysicsResult): number {
  const base = physics.GM > 0 ? Math.min(15, Math.max(-15, (0.5 - physics.GM) * 30)) : 15;
  return base;
}
