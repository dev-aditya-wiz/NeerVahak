/**
 * NeerVahak - Main Stability Check Page (Apple Liquid Glass UI)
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
  BoatBalanceVisual,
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
      ? 'bg-emerald-500/18 text-emerald-100 border-emerald-400/40'
      : physics.wolfson?.wolfsonZone === 'amber'
      ? 'bg-amber-500/18 text-amber-100 border-amber-400/40'
      : 'bg-red-500/18 text-red-100 border-red-400/40';

  const gmMaxScale = Math.max(0.6, boat.GM_safe * 1.4);

  return (
    <div className="relative min-h-screen bg-[#041627] text-white px-4 py-6 font-sans overflow-x-hidden wave-enter">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant="calm" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            {t('craftsBack', currentLanguage)}
          </WaterButton>
          {onLanguageChange && (
            <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
          )}
        </div>

        {/* Apple-style Segmented Step Bar */}
        <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl liquid-glass mb-4">
          {stepConfigs.map((step, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentStep(i + 1)}
              className={`min-h-[44px] rounded-xl px-2 py-1.5 text-xs font-semibold transition-all ${
                i + 1 === currentStep
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-muted-light dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
              }`}
            >
              {i + 1 === currentStep ? step.title : step.subtitle}
            </button>
          ))}
        </div>

        <div className="mb-4 px-3.5 py-2 rounded-2xl liquid-glass text-xs text-muted-light dark:text-slate-300">
          {t('decisionAidNotice', currentLanguage)}
        </div>

        <div className="space-y-6">
          {currentStep === 1 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div className="flex justify-between items-center gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={boat.image || '/boats/fishing-boat.png'}
                    alt={boat.nameLocal?.[currentLanguage] || boat.name}
                    className="w-16 h-12 rounded-xl object-cover border border-black/10 dark:border-white/15 shrink-0 bg-slate-950"
                  />
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold m-0 truncate">
                      {boat.nameLocal?.[currentLanguage] || boat.name}
                    </h3>
                    <p className="text-xs text-muted-light dark:text-slate-300 m-0 tabular-nums">
                      {boat.L}m × {boat.B}m •{' '}
                      {boat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase border shrink-0 ${
                    physics.verdict === 'safe'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-400/40'
                      : physics.verdict === 'caution'
                      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-400/40'
                      : 'bg-red-500/15 text-red-700 dark:text-red-200 border-red-400/40'
                  }`}
                >
                  {t(physics.verdict, currentLanguage)}
                </span>
              </div>

              <BoatBalanceVisual
                boat={boat}
                load={load}
                physics={physics}
                currentLanguage={currentLanguage}
              />

              <GooeyGauge
                value={Math.max(0, physics.GM)}
                max={gmMaxScale}
                verdict={physics.verdict}
                size="sm"
                hapticOnVerdictChange
              />

              <div className="rounded-2xl border border-black/10 dark:border-white/10 p-3">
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
                      className="text-xs font-bold"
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

              <WaveDivider />

              <div className="flex flex-wrap justify-between items-center gap-3">
                <span className="text-sm font-bold tabular-nums">
                  {t('totalLoad', currentLanguage)}: {load.totalWeight} kg
                </span>
                <WaterButton size="lg" variant="primary" haptic onClick={() => setCurrentStep(2)}>
                  {t('nextMotionCheck', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}

          {currentStep === 2 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div className="rounded-2xl bg-sky-500/10 border border-sky-400/25 p-4 text-center">
                <h4 className="text-base font-bold m-0">{t('placePhoneFlat', currentLanguage)}</h4>
                <p className="text-xs text-muted-light dark:text-slate-300 mt-1 mb-0">
                  {t('placePhoneSub', currentLanguage)}
                </p>
              </div>

              <div className="flex justify-center my-4">
                <div className="relative w-28 h-28">
                  <div className="absolute inset-0 rounded-full border-4 border-sky-400/25" />
                  <div
                    className="absolute inset-0 rounded-full border-4 border-sky-500 border-t-transparent transition-all duration-300"
                    style={{ transform: `rotate(${tiltDeg(physics)}deg)` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full bg-sky-500" />
                  </div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-lg font-bold m-0 tabular-nums">
                  {t('estimatedRollPeriod', currentLanguage)}:{' '}
                  <span className="text-sky-600 dark:text-sky-300">
                    {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)}s` : '∞'}
                  </span>
                </p>
              </div>

              {showCalibratePage && (
                <WaterButton size="lg" variant="outline" onClick={showCalibratePage} className="w-full">
                  <Activity className="w-5 h-5" />
                  {t('measureLiveRoll', currentLanguage)}
                </WaterButton>
              )}

              <WaveDivider />

              <div className="flex justify-between items-center gap-3">
                <WaterButton variant="secondary" size="sm" onClick={() => setCurrentStep(1)}>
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

          {currentStep === 3 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div
                className={`rounded-2xl p-5 text-center border ${
                  physics.verdict === 'safe'
                    ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-100'
                    : physics.verdict === 'caution'
                    ? 'bg-amber-500/18 border-amber-400/45 text-amber-100'
                    : 'bg-red-500/18 border-red-400/45 text-red-100'
                }`}
              >
                <div className="text-2xl sm:text-3xl font-extrabold uppercase mb-1">
                  {physics.verdict === 'safe'
                    ? t('safeToGo', currentLanguage)
                    : physics.verdict === 'caution'
                    ? t('cautionBanner', currentLanguage)
                    : t('dangerBanner', currentLanguage)}
                </div>
                <div className="text-xs sm:text-sm font-mono font-semibold mb-3 tabular-nums opacity-85">
                  GM = {physics.GM.toFixed(2)} m • Roll ={' '}
                  {Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                </div>

                <WaterButton
                  size="md"
                  variant="secondary"
                  onClick={() => void speakWithFallback(physics.verdict, (currentLanguage || 'en') as LangCode)}
                >
                  <Volume2 className="w-4 h-4" />
                  {t('speakVerdict', currentLanguage)}
                </WaterButton>
              </div>

              <BoatBalanceVisual boat={boat} load={load} physics={physics} currentLanguage={currentLanguage} />

              <GooeyGauge
                value={Math.max(0, physics.GM)}
                max={gmMaxScale}
                verdict={physics.verdict}
                size="lg"
                hapticOnVerdictChange
              />

              {physics.wolfson && (
                <div className={`p-3 rounded-2xl border text-sm ${wolfsonBadgeClass}`}>
                  <div className="font-bold">Wolfson Freeboard: {physics.wolfson.wolfsonZone.toUpperCase()} ZONE</div>
                  <div className="text-xs tabular-nums">
                    Freeboard: {physics.wolfson.freeboardCm.toFixed(0)} cm • Max Wave (Hs):{' '}
                    {physics.wolfson.wolfsonZone === 'red'
                      ? `< ${physics.wolfson.HsRed.toFixed(2)} m`
                      : `${physics.wolfson.HsAmber.toFixed(2)} m`}
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-black/5 dark:bg-white/5 p-4 border border-black/5 dark:border-white/10 space-y-1.5">
                <div className="text-xs font-bold uppercase text-muted-light dark:text-slate-300">
                  {t('whatToDo', currentLanguage)}
                </div>
                {adviceList.map((tip, i) => (
                  <div key={i} className="text-sm font-medium">• {tip}</div>
                ))}
              </div>

              <div>
                <WaterButton size="md" variant="outline" onClick={() => setShow3DPreview(!show3DPreview)} className="w-full">
                  <Eye className="w-4 h-4" />
                  {show3DPreview ? t('hide3DWaterline', currentLanguage) : t('view3DWaterline', currentLanguage)}
                </WaterButton>
                {show3DPreview && (
                  <div className="mt-3">
                    <Suspense
                      fallback={
                        <div className="h-[340px] rounded-3xl bg-slate-950 flex items-center justify-center text-sky-300 text-sm font-semibold">
                          Loading 3D Waterline View…
                        </div>
                      }
                    >
                      <LazyBoat3DViewer boat={boat} physics={physics} load={load} className="h-[340px]" />
                    </Suspense>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {showDetails && (
                  <WaterButton size="sm" variant="secondary" onClick={showDetails} className="text-xs">
                    {t('showMathMark', currentLanguage)}
                  </WaterButton>
                )}
                {showAdvanced && (
                  <WaterButton size="sm" variant="secondary" onClick={showAdvanced} className="text-xs">
                    {t('whatIfCurves', currentLanguage)}
                  </WaterButton>
                )}
              </div>

              <WaveDivider />

              <div className="flex justify-between items-center gap-2">
                <WaterButton variant="secondary" size="sm" onClick={() => setCurrentStep(2)}>
                  ← {t('back', currentLanguage)}
                </WaterButton>
                <WaterButton size="lg" variant="primary" haptic onClick={() => setCurrentStep(4)}>
                  {saved ? t('savedOffline', currentLanguage) : t('saveOffline', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          )}

          {currentStep === 4 && (
            <WaterCard className="rounded-3xl space-y-5">
              <div>
                <h3 className="text-lg font-bold m-0">{t('offlineRecordSaved', currentLanguage)}</h3>
                <p className="text-emerald-600 dark:text-emerald-400 font-medium text-sm m-0">
                  {t('offlineSub', currentLanguage)}
                </p>
              </div>

              <WaterButton size="lg" variant="outline" onClick={handleExportSessionCSV} className="w-full">
                <Download className="w-5 h-5" />
                {t('exportCSV', currentLanguage)}
              </WaterButton>

              <WaveDivider />

              <WaterButton size="lg" variant="primary" haptic onClick={() => setCurrentStep(1)} className="w-full">
                {t('startNewCheck', currentLanguage)}
              </WaterButton>
            </WaterCard>
          )}
        </div>
      </div>
    </div>
  );
}

function tiltDeg(physics: PhysicsResult): number {
  return physics.GM > 0 ? Math.min(15, Math.max(-15, (0.5 - physics.GM) * 30)) : 15;
}
