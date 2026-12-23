/**
 * NeerVahak - Interactive 3D Boat Studio Showcase
 * Displays high-detail 3D PBR studio renders of all 8 authentic traditional
 * Indian fishing craft (/boats/3d/<id>.png) with interactive 3D tilt/drag,
 * gentle ocean roll motion, waterline reflection, zoom controls, and an
 * 8-vessel switcher.
 */

import { useState, useRef, type ReactNode, type PointerEvent } from 'react';
import { RotateCcw, ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { BoatSpec } from '../engine/types';
import { boats as allBoatsData } from '../data/boats.json';
import { cn } from '../utils/cn';
import type { BoatFigureId } from './BoatGLBModel';

const ALL_BOATS = allBoatsData as unknown as BoatSpec[];

export function getBoat3DImageUrl(boat?: BoatSpec | null): string {
  const id = boat?.id;
  const knownIds = new Set([
    'kattumaram',
    'dugout_canoe',
    'plank_vallam',
    'masula_boat',
    'coracle',
    'padagu',
    'hodi',
    'chandipur_boat',
  ]);
  if (id && knownIds.has(id)) {
    return `/boats/3d/${id}.png?v=1`;
  }
  return '/boats/3d/hodi.png?v=1';
}

export interface AnimatedBoat3DProps {
  model?: BoatSpec | null;
  figureId?: BoatFigureId;
  showFigureSwitcher?: boolean;
  className?: string;
  height?: string;
  showCaption?: boolean;
}

export function AnimatedBoat3D({
  model,
  showFigureSwitcher = true,
  className = '',
  height = 'h-72 sm:h-80',
  showCaption = true,
}: AnimatedBoat3DProps): ReactNode {
  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 6, ry: -10 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  const activeBoat: BoatSpec =
    (selectedBoatId ? ALL_BOATS.find((b) => b.id === selectedBoatId) : null) ??
    model ??
    ALL_BOATS[0];

  const imgSrc = getBoat3DImageUrl(activeBoat);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, rx: tilt.rx, ry: tilt.ry };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setTilt({
      rx: Math.max(-18, Math.min(22, dragStartRef.current.rx - dy * 0.14)),
      ry: Math.max(-28, Math.min(28, dragStartRef.current.ry + dx * 0.18)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleReset = () => {
    setTilt({ rx: 6, ry: -10 });
    setZoom(1);
  };

  return (
    <div className={cn('w-full max-w-2xl mx-auto space-y-3', className)}>
      {/* Interactive 3D Studio Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ perspective: '1100px' }}
        className={cn(
          'relative w-full rounded-3xl overflow-hidden border border-sky-400/30 select-none touch-none shadow-2xl',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
          'bg-[radial-gradient(ellipse_at_50%_30%,#123759_0%,#091b2e_58%,#050f1b_100%)]',
          height
        )}
      >
        {/* Subtle studio rim glow & horizon sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.22),transparent_62%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#0369A1]/40 via-[#0284C7]/18 to-transparent border-t border-sky-300/15"
        />

        {/* Top-Right Studio Controls (Zoom & Reset) */}
        <div
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="w-8 h-8 rounded-full bg-slate-950/65 hover:bg-slate-900/90 border border-sky-300/25 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="w-8 h-8 rounded-full bg-slate-950/65 hover:bg-slate-900/90 border border-sky-300/25 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset 3D angle"
            className="w-8 h-8 rounded-full bg-slate-950/65 hover:bg-slate-900/90 border border-sky-300/25 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Top-Left Drag Hint */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/60 border border-sky-300/20 text-[11px] font-semibold text-sky-200/90 backdrop-blur-md">
          <Move className="w-3 h-3" aria-hidden="true" />
          <span>Drag to inspect 3D</span>
        </div>

        {/* 3D Transformed Boat + Reflection */}
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 pb-8 pt-6">
          <div
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${zoom})`,
              transformStyle: 'preserve-3d',
              transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative flex flex-col items-center justify-center w-full max-w-[440px]"
          >
            <img
              src={imgSrc}
              alt={`${activeBoat.name} 3D Render`}
              draggable={false}
              className="w-full max-h-[205px] sm:max-h-[235px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
            />
            {/* Soft Waterline Reflection */}
            <img
              src={imgSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none w-[92%] max-h-[76px] object-contain -mt-6 scale-y-[-0.42] opacity-25 blur-[2px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.85),transparent)]"
            />
          </div>
        </div>

        {/* Bottom Caption Pill */}
        {showCaption && (
          <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-950/75 border border-sky-400/30 text-sky-100 backdrop-blur-md tabular-nums truncate">
              {activeBoat.name} • {activeBoat.L}m × {activeBoat.B}m
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-500/25 border border-sky-400/35 text-sky-100 backdrop-blur-md shrink-0">
              {activeBoat.deckType === 'open' ? 'Open Craft' : 'Decked Craft'}
            </span>
          </div>
        )}
      </div>

      {/* Interactive 8-Boat 3D Switcher */}
      {showFigureSwitcher && (
        <div
          className="flex flex-wrap items-center justify-center gap-1.5"
          role="group"
          aria-label="3D Boat Models"
        >
          {ALL_BOATS.map((b) => {
            const isActive = activeBoat.id === b.id;
            const shortName = b.name.split(' (')[0];
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setSelectedBoatId(b.id);
                  handleReset();
                }}
                className={cn(
                  'min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer',
                  isActive
                    ? 'bg-[#0369A1] text-white border-sky-300 shadow-lg shadow-sky-500/25'
                    : 'bg-slate-900/70 text-sky-100 border-sky-400/25 hover:bg-slate-800/90 hover:border-sky-400/50'
                )}
              >
                {shortName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
