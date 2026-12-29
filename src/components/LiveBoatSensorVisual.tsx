/**
 * NeerVahak - LiveBoatSensorVisual (Interactive Offline 3D + Live Phone Sensor)
 * Renders an authentic, photorealistic, 360° interactive Three.js 3D boat scene
 * floating buoyantly on animated GLSL coastal ocean waves — 100% offline.
 * - Live Phone Sensor mode: requests DeviceOrientationEvent / DeviceMotionEvent
 *   permission (handling iOS requestPermission cleanly) and streams smoothed tilt.
 * - Automatic Fallback: smoothly tilts the 3D boat using physics-computed static
 *   heel + wave heave/roll synced to physics.rollPeriod.
 * - Non-WebGL / test fallback: renders a crisp vector hull diagram (never a
 *   rectangular riverbank photo).
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Smartphone, Compass, RotateCcw, Radio, ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import { triggerHaptic } from '../utils/accessibility';
import { useTheme } from '../hooks/useTheme';
import { VerdictIcon } from './ui/StabilityGauge';
import { ErrorBoundary } from './ErrorBoundary';
import { getBoat3DImageUrl, getLocalizedBoatName } from './Boat3DViewer';

const LazyLiveBoat3DScene = lazy(() =>
  import('./LiveBoat3DScene').then((m) => ({ default: m.LiveBoat3DScene }))
);

interface PermissionableSensorEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export interface LiveBoatSensorVisualProps {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  currentLanguage: string;
  compact?: boolean;
  className?: string;
}

const LOW_PASS_ALPHA = 0.22;
const MAX_TILT_DEG = 35;

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof ResizeObserver === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function VectorHullFallback({
  boat,
  physics,
  tiltDeg,
  freeboardRatio,
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  tiltDeg: number;
  freeboardRatio: number;
}): ReactNode {
  const imgSrc = getBoat3DImageUrl(boat);
  const boatName = getLocalizedBoatName(boat, 'en');
  // Seat hull firmly IN the water (never floating in sky): higher load sinks deeper into water
  const sinkPx = Math.round(14 + (1 - freeboardRatio) * 28);
  const waterHeightPct = Math.round(44 + (1 - freeboardRatio) * 14);
  const glowClass =
    physics.verdict === 'safe'
      ? 'from-emerald-400/20'
      : physics.verdict === 'caution'
      ? 'from-amber-400/25'
      : 'from-rose-500/30';

  return (
    <div className="relative w-full h-full flex items-end justify-center bg-gradient-to-b from-[#020814] via-[#041c38] to-[#063b52] dark:from-[#020814] dark:via-[#041a33] dark:to-[#053b52] overflow-hidden">
      {/* Subtle abyssal cyan / verdict radial glow */}
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_26%,var(--tw-gradient-from),transparent_65%)]', glowClass)}
      />

      {/* Back ocean horizon layer behind hull */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-b from-[#064e5e]/75 via-[#042b47]/90 to-[#020c1b]/98 border-t border-cyan-300/45"
      />

      {/* Boat seated firmly IN the waterline */}
      <div
        className="relative z-10 w-full max-w-[300px] px-4 mb-[14%] flex items-center justify-center transition-transform duration-300 ease-out"
        style={{ transform: `translateY(${sinkPx}px) rotate(${tiltDeg.toFixed(1)}deg)` }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[82%] h-6 rounded-full bg-[#020814]/70 blur-md"
        />
        <img
          src={imgSrc}
          alt={boatName}
          draggable={false}
          className="relative z-10 w-full max-h-[145px] sm:max-h-[175px] object-contain drop-shadow-[0_12px_20px_rgba(2,8,20,0.65)]"
        />
      </div>

      {/* Foreground translucent wave layer lapping lower keel so hull sits unmistakably IN water */}
      <div
        aria-hidden="true"
        style={{ height: `${Math.min(54, Math.max(30, waterHeightPct - 10))}%` }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#021226]/90 via-[#064e5e]/55 to-transparent transition-all duration-300"
      >
        <svg
          viewBox="0 0 800 32"
          preserveAspectRatio="none"
          className="absolute -top-2 left-0 w-full h-4 opacity-80"
        >
          <path
            d="M0,18 Q100,6 200,18 T400,18 T600,18 T800,18"
            fill="none"
            stroke="rgba(186,230,253,0.8)"
            strokeWidth="2.2"
          />
        </svg>
      </div>
    </div>
  );
}

export function LiveBoatSensorVisual({
  boat,
  load,
  physics,
  currentLanguage,
  compact = false,
  className = '',
}: LiveBoatSensorVisualProps): ReactNode {
  const { isNight } = useTheme();
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorTiltDeg, setSensorTiltDeg] = useState(0);
  const [sensorNotice, setSensorNotice] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasWebGL] = useState<boolean>(() => detectWebGLSupport());
  const [zoomCommand, setZoomCommand] = useState<{ type: 'in' | 'out' | 'reset'; nonce: number }>({
    type: 'reset',
    nonce: 0,
  });

  const smoothedTiltRef = useRef(0);
  const orientationSeenRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const { staticHeelDeg, freeboardRatio, bilgeActive } = useMemo(() => {
    let heel = physics.staticHeelDeg;
    if (heel === undefined) {
      let moment = 0;
      for (const item of load.items) {
        moment += item.totalWeight * item.position.y * (boat.B / 2);
      }
      const dispKg = Math.max(120, physics.displacement * 1000);
      const gmSafe = Math.max(0.05, physics.GM);
      heel = Math.max(-35, Math.min(35, (Math.atan(moment / (dispKg * gmSafe)) * 180) / Math.PI));
    }

    const depth = boat.depth ?? boat.T * 1.5;
    const draft = physics.effectiveDraft ?? boat.T;
    const fbCm = physics.wolfson?.freeboardCm ?? Math.max(0, depth - draft) * 100;
    const fbRatio = Math.max(0, Math.min(1, fbCm / Math.max(20, depth * 100)));
    const bilge = (load.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0) > 0;

    return { staticHeelDeg: heel, freeboardRatio: fbRatio, bilgeActive: bilge };
  }, [
    physics.staticHeelDeg,
    physics.displacement,
    physics.GM,
    physics.effectiveDraft,
    physics.wolfson?.freeboardCm,
    boat.B,
    boat.T,
    boat.depth,
    load.items,
    load.freeSurfaceOptions?.bilgeWaterDepthCm,
  ]);

  // Subscribe to live device sensors when enabled
  useEffect(() => {
    if (!sensorActive || typeof window === 'undefined') return;

    orientationSeenRef.current = false;

    const pushTilt = (rawDeg: number) => {
      const clamped = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, rawDeg));
      const next = smoothedTiltRef.current * (1 - LOW_PASS_ALPHA) + clamped * LOW_PASS_ALPHA;
      smoothedTiltRef.current = next;
      setSensorTiltDeg(next);
    };

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (typeof event.gamma !== 'number' || Number.isNaN(event.gamma)) return;
      orientationSeenRef.current = true;
      pushTilt(event.gamma);
    };

    const onMotion = (event: DeviceMotionEvent) => {
      if (orientationSeenRef.current) return;
      const g = event.accelerationIncludingGravity;
      if (!g || typeof g.x !== 'number' || typeof g.y !== 'number') return;
      const angle = (Math.atan2(g.x, Math.max(1.5, Math.abs(g.y))) * 180) / Math.PI;
      pushTilt(angle);
    };

    window.addEventListener('deviceorientation', onOrientation, true);
    window.addEventListener('devicemotion', onMotion, true);

    return () => {
      window.removeEventListener('deviceorientation', onOrientation, true);
      window.removeEventListener('devicemotion', onMotion, true);
    };
  }, [sensorActive]);

  const handleToggleSensor = async () => {
    triggerHaptic('TAP');
    if (sensorActive) {
      setSensorActive(false);
      setSensorNotice(null);
      return;
    }

    setSensorNotice(null);
    if (typeof window === 'undefined') {
      setSensorNotice(t('sensorUnavailable', currentLanguage));
      return;
    }

    const OrientationCtor = window.DeviceOrientationEvent as unknown as
      | PermissionableSensorEvent
      | undefined;
    const MotionCtor = window.DeviceMotionEvent as unknown as PermissionableSensorEvent | undefined;

    if (!OrientationCtor && !MotionCtor) {
      setSensorNotice(t('sensorUnavailable', currentLanguage));
      return;
    }

    try {
      if (typeof OrientationCtor?.requestPermission === 'function') {
        const res = await OrientationCtor.requestPermission();
        if (res !== 'granted') {
          setSensorNotice(t('sensorPermissionDenied', currentLanguage));
          return;
        }
      }
      if (typeof MotionCtor?.requestPermission === 'function') {
        try {
          await MotionCtor.requestPermission();
        } catch {
          // Orientation permission already granted; continue with orientation stream
        }
      }
      smoothedTiltRef.current = 0;
      setSensorTiltDeg(0);
      setSensorActive(true);
    } catch {
      setSensorNotice(t('sensorPermissionDenied', currentLanguage));
    }
  };

  const targetHeelDeg = sensorActive ? sensorTiltDeg : staticHeelDeg;
  const roundedTilt = Math.round(Math.abs(targetHeelDeg));

  const ringClass =
    physics.verdict === 'safe'
      ? 'ring-2 ring-[#15803D]/70 dark:ring-[#22C55E]/75 border-[#15803D]/35 dark:border-[#22C55E]/45'
      : physics.verdict === 'caution'
      ? 'ring-2 ring-[#B45309]/80 dark:ring-[#F59E0B]/85 border-[#B45309]/40 dark:border-[#F59E0B]/50'
      : 'ring-2 ring-[#B91C1C]/85 dark:ring-[#EF4444]/90 border-[#B91C1C]/45 dark:border-[#EF4444]/55';

  const statusPillClass =
    physics.verdict === 'safe'
      ? 'bg-[#DCFCE7]/95 dark:bg-[#0B331E]/95 text-[#14532D] dark:text-[#BBF7D0] border-[#15803D]/60'
      : physics.verdict === 'caution'
      ? 'bg-[#FEF3C7]/95 dark:bg-[#3A2308]/95 text-[#78350F] dark:text-[#FDE68A] border-[#B45309]/60'
      : 'bg-[#FEE2E2]/95 dark:bg-[#3F1215]/95 text-[#7F1D1D] dark:text-[#FECACA] border-[#B91C1C]/60';

  const triggerZoom = (type: 'in' | 'out' | 'reset') => {
    triggerHaptic('TAP');
    setZoomCommand((prev) => ({ type, nonce: prev.nonce + 1 }));
  };

  return (
    <div
      className={cn(
        'apple-glass-card rounded-2xl overflow-hidden bg-white/85 dark:bg-[#0F1C2E]/90 transition-shadow duration-300',
        ringClass,
        className
      )}
      data-testid="live-boat-sensor-visual"
    >
      {/* 2-Tier Mobile Header: Row 1 Mode Badge + Tilt Readout | Row 2 Sensor Toggle */}
      <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900/10 dark:border-white/10">
        <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0 w-full sm:w-auto">
          <span
            className={cn(
              'min-w-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border',
              sensorActive
                ? 'bg-[#0369A1] text-white border-[#0C4A6E]'
                : 'bg-white/90 dark:bg-[#1B2F48] text-[#0F172A] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#3B5575]'
            )}
          >
            {sensorActive ? (
              <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" aria-hidden="true" />
            ) : (
              <Compass className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">
              {sensorActive
                ? t('liveSensorActive', currentLanguage)
                : t('calculatedPreview', currentLanguage)}
            </span>
          </span>

          <span
            className={cn(
              'shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-extrabold border tabular-nums',
              statusPillClass
            )}
          >
            <VerdictIcon verdict={physics.verdict} className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t('tiltLabel', currentLanguage)}: {roundedTilt}°
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleToggleSensor()}
          aria-pressed={sensorActive}
          className={cn(
            'w-full sm:w-auto min-h-[38px] sm:min-h-[36px] px-3 py-1 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors shrink-0',
            sensorActive
              ? 'bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] border-[#B91C1C]/70'
              : 'bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0C4A6E] dark:text-[#E0F2FE] border-[#0369A1]/60 hover:bg-[#BAE6FD] dark:hover:bg-[#075985]'
          )}
        >
          {sensorActive ? (
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">
            {sensorActive
              ? t('stopPhoneSensor', currentLanguage)
              : t('useLivePhoneSensor', currentLanguage)}
          </span>
        </button>
      </div>

      {/* Full Interactive Offline 3D Ocean Scene */}
      <div
        className={cn(
          'relative w-full overflow-hidden select-none',
          compact ? 'h-[190px] sm:h-64' : 'h-[215px] sm:h-[300px] lg:h-[340px]'
        )}
      >
        {hasWebGL ? (
          <ErrorBoundary
            fallback={
              <VectorHullFallback
                boat={boat}
                physics={physics}
                tiltDeg={targetHeelDeg}
                freeboardRatio={freeboardRatio}
              />
            }
          >
            <Suspense
              fallback={
                <VectorHullFallback
                  boat={boat}
                  physics={physics}
                  tiltDeg={targetHeelDeg}
                  freeboardRatio={freeboardRatio}
                />
              }
            >
              <LazyLiveBoat3DScene
                boat={boat}
                load={load}
                physics={physics}
                targetHeelDeg={targetHeelDeg}
                sensorActive={sensorActive}
                isNight={isNight}
                reducedMotion={reducedMotion}
                zoomCommand={zoomCommand}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <VectorHullFallback
            boat={boat}
            physics={physics}
            tiltDeg={targetHeelDeg}
            freeboardRatio={freeboardRatio}
          />
        )}

        {/* Top-left subtle 3D orbit hint pill + top-right bilge water alert pill */}
        {hasWebGL && (
          <div className="pointer-events-none absolute top-2.5 left-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0C4A6E]/60 backdrop-blur-md border border-white/25 text-[10px] font-bold text-white shadow-sm">
            <Move className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{t('dragToInspect3D', currentLanguage)}</span>
          </div>
        )}
        {bilgeActive && (
          <div className="pointer-events-none absolute top-2.5 right-3 z-20 inline-flex items-center px-2.5 py-1 rounded-full bg-[#B45309]/92 backdrop-blur-md border border-white/30 text-[10px] font-bold text-white shadow-sm">
            {t('waterInBoatBottom', currentLanguage)}
          </div>
        )}

        {/* Bottom-left Load / Freeboard telemetry pills */}
        <div className="pointer-events-none absolute left-3 bottom-2.5 right-32 z-20 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-white">
          <span className="px-2.5 py-0.5 rounded-full bg-[#082F49]/75 backdrop-blur-md border border-white/25 tabular-nums shadow-sm">
            {t('totalEstimatedWeight', currentLanguage)}: {Math.round(load.totalWeight)} {t('unitKg', currentLanguage)}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#082F49]/70 backdrop-blur-md border border-white/25 tabular-nums shadow-sm">
            {Math.round(freeboardRatio * 100)}%
          </span>
        </div>

        {/* Bottom-right floating 3D Zoom & Reset controls */}
        {hasWebGL && (
          <div className="absolute right-2.5 bottom-2.5 z-20 flex items-center gap-1">
            <button
              type="button"
              onClick={() => triggerZoom('in')}
              aria-label={t('zoomIn', currentLanguage)}
              className="w-8 h-8 rounded-full bg-white/85 dark:bg-[#0F1C2E]/85 backdrop-blur-md border border-slate-900/15 dark:border-white/20 text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-[#1B2F48] cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom('out')}
              aria-label={t('zoomOut', currentLanguage)}
              className="w-8 h-8 rounded-full bg-white/85 dark:bg-[#0F1C2E]/85 backdrop-blur-md border border-slate-900/15 dark:border-white/20 text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-[#1B2F48] cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom('reset')}
              aria-label={t('reset3DAngle', currentLanguage)}
              className="w-8 h-8 rounded-full bg-white/85 dark:bg-[#0F1C2E]/85 backdrop-blur-md border border-slate-900/15 dark:border-white/20 text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center shadow-sm hover:bg-white dark:hover:bg-[#1B2F48] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Optional Sensor Notice */}
      {sensorNotice && (
        <div className="px-3.5 py-2 text-xs font-semibold bg-[#FEF3C7] dark:bg-[#3A2308] text-[#78350F] dark:text-[#FDE68A] border-t border-[#B45309]/30">
          {sensorNotice}
        </div>
      )}
    </div>
  );
}
