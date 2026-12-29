/**
 * NeerVahak - LiveBoatSensorVisual (Instant 2D Daylight Waterline + Opt-In 3D)
 * - Default: Zero-WebGL Studio Waterline View using local /boats/3d/<id>.webp?v=5
 *   seated firmly in a clean daylight sky-and-water stage (#E0F2FE -> #0284C7) with
 *   smooth real-time CSS heel tilt and sinkage driven by physics and live phone sensors.
 *   Loads in <50ms with zero Three.js bundle download on initial load.
 * - Opt-In 3D View: Tapping "3D View" lazy-loads LiveBoat3DScene on demand.
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Smartphone, Compass, RotateCcw, Radio, ZoomIn, ZoomOut, Move, Box, Image as ImageIcon } from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import { triggerHaptic } from '../utils/accessibility';
import { useTheme } from '../hooks/useTheme';
import { VerdictIcon } from './ui/StabilityGauge';
import { ErrorBoundary } from './ErrorBoundary';
import { getBoat3DImageUrl, getLocalizedBoatName } from '../utils/boatAssets';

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

function StudioWaterlineView({
  boat,
  currentLanguage,
  tiltDeg,
  freeboardRatio,
}: {
  boat: BoatSpec;
  currentLanguage: string;
  tiltDeg: number;
  freeboardRatio: number;
}): ReactNode {
  const imgSrc = getBoat3DImageUrl(boat);
  const boatName = getLocalizedBoatName(boat, currentLanguage);
  // Seat hull firmly IN the water: higher load sinks deeper into water
  const sinkPx = Math.round(12 + (1 - freeboardRatio) * 28);
  const waterHeightPct = Math.round(44 + (1 - freeboardRatio) * 14);

  return (
    <div className="relative w-full h-full flex items-end justify-center bg-gradient-to-b from-[#E0F2FE] via-[#BAE6FD] to-[#7DD3FC] overflow-hidden">
      {/* Crisp coastal horizon / distant water band behind hull */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-b from-[#0284C7] via-[#0369A1] to-[#075985] border-t border-white/70"
      />

      {/* Boat hull seated firmly IN the waterline with smooth CSS tilt & sinkage */}
      <div
        className="relative z-10 w-full max-w-[310px] px-4 mb-[14%] flex items-center justify-center transition-transform duration-300 ease-out"
        style={{ transform: `translateY(${sinkPx}px) rotate(${tiltDeg.toFixed(1)}deg)` }}
      >
        {/* Subtle waterline contact shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[78%] h-4 rounded-full bg-[#082F49]/35"
        />
        <img
          src={imgSrc}
          alt={boatName}
          draggable={false}
          decoding="async"
          className="relative z-10 w-full max-h-[155px] sm:max-h-[185px] object-contain"
        />
      </div>

      {/* Foreground translucent coastal wave band lapping lower keel so hull sits unmistakably IN water */}
      <div
        aria-hidden="true"
        style={{ height: `${Math.min(52, Math.max(30, waterHeightPct - 10))}%` }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0369A1]/70 via-[#0284C7]/35 to-transparent transition-all duration-300"
      >
        <svg
          viewBox="0 0 800 32"
          preserveAspectRatio="none"
          className="nv-waterline-drift absolute -top-2 left-0 w-[112%] h-4 opacity-85"
        >
          <path
            d="M0,18 Q100,6 200,18 T400,18 T600,18 T800,18"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="2.4"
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
  const [view3D, setView3D] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(false);
  const [zoomCommand, setZoomCommand] = useState<{ type: 'in' | 'out' | 'reset'; nonce: number }>({
    type: 'reset',
    nonce: 0,
  });

  const smoothedTiltRef = useRef(0);
  const orientationSeenRef = useRef(false);

  useEffect(() => {
    setHasWebGL(detectWebGLSupport());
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

  const borderClass =
    physics.verdict === 'safe'
      ? 'border-[#15803D]'
      : physics.verdict === 'caution'
      ? 'border-[#D97706]'
      : 'border-[#DC2626]';

  const statusPillClass =
    physics.verdict === 'safe'
      ? 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]'
      : physics.verdict === 'caution'
      ? 'bg-[#FEF3C7] text-[#78350F] border-[#D97706]'
      : 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]';

  const triggerZoom = (type: 'in' | 'out' | 'reset') => {
    triggerHaptic('TAP');
    setZoomCommand((prev) => ({ type, nonce: prev.nonce + 1 }));
  };

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border-2 shadow-sm overflow-hidden transition-colors',
        borderClass,
        className
      )}
      data-testid="live-boat-sensor-visual"
    >
      {/* Clean Daylight Header (zero truncation on Calculated Preview!) */}
      <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap leading-tight',
              sensorActive
                ? 'bg-[#0369A1] border-[#0369A1] text-white'
                : 'bg-[#F6F8FA] border-[#E2E8F0] text-[#0B1F3A]'
            )}
          >
            {sensorActive ? (
              <Radio className="w-3.5 h-3.5 animate-pulse shrink-0" aria-hidden="true" />
            ) : (
              <Compass className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            )}
            <span>
              {sensorActive
                ? t('liveSensorActive', currentLanguage)
                : t('calculatedPreview', currentLanguage)}
            </span>
          </span>

          <span
            className={cn(
              'shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border tabular-nums',
              statusPillClass
            )}
          >
            <VerdictIcon verdict={physics.verdict} className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t('tiltLabel', currentLanguage)}: {roundedTilt}°
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => void handleToggleSensor()}
            aria-pressed={sensorActive}
            className={cn(
              'flex-1 sm:flex-initial min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap',
              sensorActive
                ? 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626] hover:bg-[#FECACA]'
                : 'bg-white text-[#0B1F3A] border-[#CBD5E1] hover:bg-[#F1F5F9]'
            )}
          >
            {sensorActive ? (
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Smartphone className="w-3.5 h-3.5 text-[#0369A1] shrink-0" aria-hidden="true" />
            )}
            <span>
              {sensorActive
                ? t('stopPhoneSensor', currentLanguage)
                : t('useLivePhoneSensor', currentLanguage)}
            </span>
          </button>

          {/* Opt-In 3D View Toggle (loads Three.js strictly on demand) */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('TAP');
              setView3D((v) => !v);
            }}
            aria-pressed={view3D}
            data-testid="toggle-3d-view-btn"
            className={cn(
              'min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap shrink-0',
              view3D
                ? 'bg-[#0369A1] text-white border-[#0369A1] hover:bg-[#075985]'
                : 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD] hover:bg-[#E0F2FE]'
            )}
          >
            {view3D ? (
              <>
                <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>2D View</span>
              </>
            ) : (
              <>
                <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>3D View</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stage: Instant 2D Studio Waterline Default, Lazy 3D Opt-In */}
      <div
        className={cn(
          'relative w-full overflow-hidden select-none',
          compact ? 'h-[195px] sm:h-64' : 'h-[225px] sm:h-[290px] lg:h-[320px]'
        )}
      >
        {view3D && hasWebGL ? (
          <ErrorBoundary
            fallback={
              <StudioWaterlineView
                boat={boat}
                currentLanguage={currentLanguage}
                tiltDeg={targetHeelDeg}
                freeboardRatio={freeboardRatio}
              />
            }
          >
            <Suspense
              fallback={
                <StudioWaterlineView
                  boat={boat}
                  currentLanguage={currentLanguage}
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
          <StudioWaterlineView
            boat={boat}
            currentLanguage={currentLanguage}
            tiltDeg={targetHeelDeg}
            freeboardRatio={freeboardRatio}
          />
        )}

        {/* Top-left 3D orbit hint only when 3D view is active */}
        {view3D && hasWebGL && (
          <div className="pointer-events-none absolute top-2.5 left-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/90 border border-[#CBD5E1] text-[11px] font-semibold text-[#0B1F3A] shadow-sm">
            <Move className="w-3 h-3 text-[#0369A1] shrink-0" aria-hidden="true" />
            <span>{t('dragToInspect3D', currentLanguage)}</span>
          </div>
        )}

        {bilgeActive && (
          <div className="pointer-events-none absolute top-2.5 right-3 z-20 inline-flex items-center px-2.5 py-1 rounded-md bg-[#D97706] border border-[#B45309] text-[11px] font-bold text-white shadow-sm">
            {t('waterInBoatBottom', currentLanguage)}
          </div>
        )}

        {/* Bottom-left Load / Freeboard readout pills */}
        <div className="pointer-events-none absolute left-3 bottom-2.5 right-32 z-20 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          <span className="px-2.5 py-0.5 rounded-md bg-white/95 border border-[#CBD5E1] text-[#0B1F3A] tabular-nums shadow-sm">
            {t('totalEstimatedWeight', currentLanguage)}: {Math.round(load.totalWeight)} {t('unitKg', currentLanguage)}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white/95 border border-[#CBD5E1] text-[#0369A1] tabular-nums shadow-sm">
            {Math.round(freeboardRatio * 100)}%
          </span>
        </div>

        {/* Bottom-right floating 3D Zoom & Reset controls (only when 3D is active) */}
        {view3D && hasWebGL && (
          <div className="absolute right-2.5 bottom-2.5 z-20 flex items-center gap-1">
            <button
              type="button"
              onClick={() => triggerZoom('in')}
              aria-label={t('zoomIn', currentLanguage)}
              className="w-8 h-8 rounded-lg bg-white border border-[#CBD5E1] text-[#0B1F3A] flex items-center justify-center shadow-sm hover:bg-[#F1F5F9] cursor-pointer transition-colors"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom('out')}
              aria-label={t('zoomOut', currentLanguage)}
              className="w-8 h-8 rounded-lg bg-white border border-[#CBD5E1] text-[#0B1F3A] flex items-center justify-center shadow-sm hover:bg-[#F1F5F9] cursor-pointer transition-colors"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom('reset')}
              aria-label={t('reset3DAngle', currentLanguage)}
              className="w-8 h-8 rounded-lg bg-white border border-[#CBD5E1] text-[#0B1F3A] flex items-center justify-center shadow-sm hover:bg-[#F1F5F9] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Optional Sensor Notice */}
      {sensorNotice && (
        <div className="px-3.5 py-2 text-xs font-semibold bg-[#FEF3C7] text-[#78350F] border-t border-[#D97706]">
          {sensorNotice}
        </div>
      )}
    </div>
  );
}
