/**
 * NeerVahak - Interactive 3D Boat Studio Showcase
 * Layered CSS 3D depth stage showcasing all 8 authentic traditional Indian
 * fishing craft (/boats/3d/<id>.png?v=3) with:
 * - Inertial pointer/touch drag (rotateX / rotateY) inside perspective(1200px)
 * - Multi-layer translateZ parallax (backdrop, ocean caustics, keel shadow, hull)
 * - Dynamic specular light-glint sheen tracking drag angle
 * - Grounded soft elliptical contact shadow & animated waterline ripple rings
 * - Gentle ocean bobbing & rolling (prefers-reduced-motion aware)
 * - Zoom In/Out/Reset controls, 8-craft switcher & onActiveBoatChange callback
 * - Full localization via t(..., currentLanguage) and boat.nameLocal
 */

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type ReactNode,
  type PointerEvent,
} from 'react';
import { RotateCcw, ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { BoatSpec } from '../engine/types';
import { boats as allBoatsData } from '../data/boats.json';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import type { BoatFigureId } from './BoatGLBModel';

const ALL_BOATS = allBoatsData as unknown as BoatSpec[];

export const BOAT_3D_ASSET_VERSION = '3';

const KNOWN_3D_IDS = new Set([
  'kattumaram',
  'dugout_canoe',
  'plank_vallam',
  'masula_boat',
  'coracle',
  'padagu',
  'hodi',
  'chandipur_boat',
]);

export function getBoat3DImageUrl(boat?: BoatSpec | null): string {
  const id = boat?.id;
  if (id && KNOWN_3D_IDS.has(id)) {
    return `/boats/3d/${id}.png?v=${BOAT_3D_ASSET_VERSION}`;
  }
  return `/boats/3d/hodi.png?v=${BOAT_3D_ASSET_VERSION}`;
}

export function getLocalizedBoatName(boat: BoatSpec, lang = 'en'): string {
  const localMap = boat.nameLocal as Record<string, string> | undefined;
  return localMap?.[lang] || localMap?.en || boat.name;
}

const DEFAULT_TILT = { rx: 5, ry: -8 };

export interface AnimatedBoat3DProps {
  model?: BoatSpec | null;
  figureId?: BoatFigureId;
  showFigureSwitcher?: boolean;
  className?: string;
  height?: string;
  showCaption?: boolean;
  currentLanguage?: string;
  onActiveBoatChange?: (boat: BoatSpec) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function AnimatedBoat3D({
  model,
  showFigureSwitcher = true,
  className = '',
  height = 'h-[300px] sm:h-[340px]',
  showCaption = true,
  currentLanguage = 'en',
  onActiveBoatChange,
}: AnimatedBoat3DProps): ReactNode {
  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [tilt, setTilt] = useState(DEFAULT_TILT);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  // Sync switcher when external model prop changes
  const prevModelIdRef = useRef<string | undefined>(model?.id);
  useEffect(() => {
    if (model?.id && model.id !== prevModelIdRef.current) {
      prevModelIdRef.current = model.id;
      setSelectedBoatId(null);
      tiltRef.current = { ...DEFAULT_TILT };
      velRef.current = { vx: 0, vy: 0 };
      setTilt(DEFAULT_TILT);
      setZoom(1);
    }
  }, [model?.id]);

  // Physics refs for silky 60fps inertial drag
  const tiltRef = useRef(DEFAULT_TILT);
  const velRef = useRef({ vx: 0, vy: 0 });
  const dragRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    lastTime: number;
  }>({ active: false, lastX: 0, lastY: 0, lastTime: 0 });
  const rafRef = useRef<number | null>(null);

  const reducedMotionRef = useRef(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const stopInertia = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => stopInertia, [stopInertia]);

  const startInertia = useCallback(() => {
    stopInertia();
    if (reducedMotionRef.current) return;

    const tick = () => {
      const vx = velRef.current.vx;
      const vy = velRef.current.vy;
      if (Math.abs(vx) < 0.04 && Math.abs(vy) < 0.04) {
        rafRef.current = null;
        return;
      }

      const nextRx = clamp(tiltRef.current.rx + vx, -18, 22);
      const nextRy = clamp(tiltRef.current.ry + vy, -32, 32);

      // Damp strongly if hitting rotational bounds
      velRef.current = {
        vx: nextRx === -18 || nextRx === 22 ? vx * 0.25 : vx * 0.91,
        vy: nextRy === -32 || nextRy === 32 ? vy * 0.25 : vy * 0.91,
      };
      tiltRef.current = { rx: nextRx, ry: nextRy };
      setTilt({ rx: nextRx, ry: nextRy });

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [stopInertia]);

  const activeBoat: BoatSpec =
    (selectedBoatId ? ALL_BOATS.find((b) => b.id === selectedBoatId) : null) ??
    model ??
    ALL_BOATS[0];

  const localizedName = getLocalizedBoatName(activeBoat, currentLanguage);
  const imgSrc = getBoat3DImageUrl(activeBoat);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    stopInertia();
    dragRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
    };
    velRef.current = { vx: 0, vy: 0 };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic test events without pointer capture
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastTime);
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;

    const dRy = dx * 0.22;
    const dRx = -dy * 0.16;

    const nextRx = clamp(tiltRef.current.rx + dRx, -18, 22);
    const nextRy = clamp(tiltRef.current.ry + dRy, -32, 32);

    tiltRef.current = { rx: nextRx, ry: nextRy };
    velRef.current = {
      vx: clamp((dRx / dt) * 16, -2.8, 2.8),
      vy: clamp((dRy / dt) * 16, -3.5, 3.5),
    };
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.lastTime = now;

    setTilt({ rx: nextRx, ry: nextRy });
  };

  const handlePointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    startInertia();
  };

  const handleReset = useCallback(() => {
    stopInertia();
    velRef.current = { vx: 0, vy: 0 };
    tiltRef.current = { ...DEFAULT_TILT };
    setTilt(DEFAULT_TILT);
    setZoom(1);
  }, [stopInertia]);

  const handleSelectBoat = (boat: BoatSpec) => {
    setSelectedBoatId(boat.id);
    handleReset();
    onActiveBoatChange?.(boat);
  };

  // Dynamic parallax & specular sheen coordinates from current 3D tilt
  const sheenX = clamp(50 - tilt.ry * 1.4, 8, 92);
  const sheenY = clamp(32 + tilt.rx * 1.5, 10, 78);
  const shadowShiftX = tilt.ry * 0.55;
  const shadowScaleX = clamp(1 - Math.abs(tilt.ry) * 0.004, 0.84, 1.04);

  return (
    <div className={cn('w-full max-w-2xl mx-auto space-y-3', className)}>
      {/* Interactive Layered 3D Studio Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ perspective: '1200px' }}
        className={cn(
          'relative w-full rounded-3xl overflow-hidden border border-sky-400/35 dark:border-sky-400/30 select-none touch-none shadow-[0_20px_50px_-15px_rgba(3,105,161,0.35)] dark:shadow-2xl',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
          'bg-[radial-gradient(ellipse_at_50%_26%,#154168_0%,#0a1e33_54%,#040d18_100%)]',
          height
        )}
      >
        {/* Layer 0: Deep Studio Backdrop & Subtle Specular Dome */}
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${(-tilt.ry * 0.45).toFixed(1)}px, ${(tilt.rx * 0.35).toFixed(1)}px, -70px) scale(1.12)`,
            transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="pointer-events-none absolute inset-0"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.22),transparent_60%)]" />
          {/* Subtle architectural studio spotlight ring */}
          <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[78%] h-[78%] rounded-full border border-sky-300/10" />
          <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[54%] h-[54%] rounded-full border border-sky-300/[0.07]" />
        </div>

        {/* Layer 1: Back Ocean Layer (z-0) — Calm horizon behind the floating boat */}
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${(-tilt.ry * 0.28).toFixed(1)}px, ${(tilt.rx * 0.22).toFixed(1)}px, -32px)`,
            transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="pointer-events-none absolute inset-x-[-8%] bottom-0 z-0 h-[35%]"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#025587]/78 via-[#0284C7]/35 to-transparent border-t border-sky-300/30" />
          <div className="neervahak-caustic-sheen absolute inset-0 opacity-45 mix-blend-screen" />
          <svg
            viewBox="0 0 800 80"
            preserveAspectRatio="none"
            className="nv-waterline-drift absolute -top-3 left-0 w-[112%] h-7 opacity-45"
          >
            <path
              d="M0,40 Q100,14 200,40 T400,40 T600,40 T800,40 L800,80 L0,80 Z"
              fill="rgba(56,189,248,0.2)"
            />
            <path
              d="M0,46 Q100,26 200,46 T400,46 T600,46 T800,46"
              fill="none"
              stroke="rgba(186,230,253,0.45)"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Top-Right Studio Controls (Zoom & Reset) */}
        <div
          className="absolute top-3 right-3 z-30 flex items-center gap-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(Number((z - 0.14).toFixed(2)), 0.78, 1.48))}
            aria-label={t('zoomOut', currentLanguage)}
            title={t('zoomOut', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(Number((z + 0.14).toFixed(2)), 0.78, 1.48))}
            aria-label={t('zoomIn', currentLanguage)}
            title={t('zoomIn', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={t('reset3DAngle', currentLanguage)}
            title={t('reset3DAngle', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Top-Left Drag Hint */}
        <div className="pointer-events-none absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/65 border border-sky-300/25 text-[11px] font-semibold text-sky-100 backdrop-blur-md">
          <Move className="w-3 h-3 text-sky-300" aria-hidden="true" />
          <span>{t('dragToInspect3D', currentLanguage)}</span>
        </div>

        {/* Interactive 3D Transformed Stage (Layers 2 & 3) — Floats ON the waterline */}
        <div className="relative z-10 w-full h-full flex items-center justify-center px-5 sm:px-8 pt-9 pb-14">
          <div
            style={{
              transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${zoom})`,
              transformStyle: 'preserve-3d',
              transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative flex items-center justify-center w-full max-w-[460px] h-full"
          >
            {/* Layer 2: Waterline Ripple Rings + Soft Grounded Keel Contact Shadow */}
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(${shadowShiftX.toFixed(1)}px, 68px, -12px) rotateX(68deg)`,
                transformStyle: 'preserve-3d',
              }}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[82%] max-w-[360px] h-[120px]"
            >
              {/* Concentric expanding waterline ripple rings */}
              <div className="nv-ripple-ring absolute left-1/2 top-1/2 w-[92%] h-[92%] rounded-full border border-sky-300/35" />
              <div className="nv-ripple-ring-delayed absolute left-1/2 top-1/2 w-[92%] h-[92%] rounded-full border border-sky-200/30" />

              {/* Soft grounded elliptical keel contact shadow */}
              <div
                style={{
                  transform: `scaleX(${shadowScaleX.toFixed(3)})`,
                }}
                className="nv-shadow-breathe absolute inset-x-[6%] inset-y-[16%] rounded-full bg-slate-950/75 blur-xl"
              />
              <div className="absolute inset-x-[20%] inset-y-[32%] rounded-full bg-black/55 blur-lg" />
            </div>

            {/* Layer 3: Floating Cleaned 3D Boat Hull with Dynamic Specular Glint */}
            <div
              style={{
                transform: 'translateZ(28px)',
                transformStyle: 'preserve-3d',
              }}
              className="relative z-10 w-full flex items-center justify-center"
            >
              <div className="nv-boat-bob relative flex items-center justify-center w-full">
                <img
                  key={activeBoat.id}
                  src={imgSrc}
                  alt={localizedName}
                  draggable={false}
                  className="relative z-10 w-full max-h-[200px] sm:max-h-[235px] object-contain drop-shadow-[0_14px_22px_rgba(0,0,0,0.52)] transition-opacity duration-200"
                />

                {/* Dynamic Specular Light-Glint Sheen */}
                <div
                  aria-hidden="true"
                  style={{
                    background: `radial-gradient(ellipse 46% 34% at ${sheenX.toFixed(1)}% ${sheenY.toFixed(1)}%, rgba(224,242,254,0.28) 0%, rgba(56,189,248,0.08) 42%, transparent 72%)`,
                    mixBlendMode: 'screen',
                  }}
                  className="pointer-events-none absolute inset-0 z-20 rounded-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Foreground Waterline Foam Kiss (z-20): subtly laps only bottom 18–22% */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[22%] bg-gradient-to-t from-[#034a73]/52 via-[#0284C7]/16 to-transparent"
        >
          <svg
            viewBox="0 0 800 32"
            preserveAspectRatio="none"
            className="nv-waterline-drift absolute -top-2 left-0 w-[114%] h-5 opacity-65"
          >
            <path
              d="M0,18 Q100,4 200,18 T400,18 T600,18 T800,18"
              fill="none"
              stroke="rgba(224,242,254,0.62)"
              strokeWidth="1.8"
            />
          </svg>
        </div>

        {/* Bottom Caption Pill */}
        {showCaption && (
          <div className="absolute bottom-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-950/75 border border-sky-400/30 text-sky-100 backdrop-blur-md tabular-nums truncate">
              {localizedName} • {activeBoat.L}m × {activeBoat.B}m
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-500/25 border border-sky-400/35 text-sky-100 backdrop-blur-md shrink-0">
              {activeBoat.deckType === 'open'
                ? t('openCraft', currentLanguage)
                : t('deckedCraft', currentLanguage)}
            </span>
          </div>
        )}
      </div>

      {/* Interactive 8-Boat 3D Switcher */}
      {showFigureSwitcher && (
        <div
          className="flex flex-wrap items-center justify-center gap-1.5"
          role="group"
          aria-label={t('allCrafts3D', currentLanguage)}
        >
          {ALL_BOATS.map((b) => {
            const isActive = activeBoat.id === b.id;
            const pillName = getLocalizedBoatName(b, currentLanguage).split(' (')[0];
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectBoat(b)}
                className={cn(
                  'min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer',
                  isActive
                    ? 'bg-[#0369A1] text-white border-sky-300 shadow-lg shadow-sky-500/25'
                    : 'bg-[#F1F5F9] dark:bg-slate-900/75 text-[#0F172A] dark:text-sky-100 border-[#CBD5E1] dark:border-sky-400/25 hover:bg-[#E0F2FE] dark:hover:bg-slate-800/90 hover:border-[#0369A1]/60 dark:hover:border-sky-400/55'
                )}
              >
                {pillName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
