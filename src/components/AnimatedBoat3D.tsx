/**
 * NeerVahak - Animated 3D Boat Hero Component
 * Renders the 4 uploaded GLB 3D boat figures (fishing-boat, kayak, rowboat, sailboat)
 * with animated hull reflection, waterline foam wake, and interactive figure selector.
 */

import { lazy, Suspense, useState, type ReactNode } from 'react';
import type { BoatSpec } from '../engine/types';
import { useWaterAnimation } from '../hooks/useWaterAnimation';
import { cn } from '../utils/cn';
import { BOAT_GLB_FIGURES, type BoatFigureId } from './BoatGLBModel';
import { ErrorBoundary } from './ErrorBoundary';

const LazyAnimatedBoatCanvas = lazy(() => import('./AnimatedBoat3DCanvas'));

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
  figureId,
  showFigureSwitcher = true,
  className = '',
  height = 'h-64 sm:h-72',
  showCaption = true,
}: AnimatedBoat3DProps): ReactNode {
  const { supportsWebGL, performanceMode, animationEnabled, waveConfig } = useWaterAnimation();
  const [selectedOverride, setSelectedOverride] = useState<{
    modelKey?: string;
    figureId?: BoatFigureId;
  }>({});
  const use3D = supportsWebGL && performanceMode !== 'low' && animationEnabled;

  const selectedFigure =
    selectedOverride.modelKey === model?.id ? selectedOverride.figureId : figureId;

  const activeFigureId: BoatFigureId =
    selectedFigure ??
    (model?.modelUrl?.includes('kayak')
      ? 'kayak'
      : model?.modelUrl?.includes('rowboat')
      ? 'rowboat'
      : model?.modelUrl?.includes('sailboat')
      ? 'sailboat'
      : 'fishing-boat');

  const fallback = (
    <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-b from-sea-900/50 via-navy-900/80 to-navy-950">
      <svg
        viewBox="0 0 320 150"
        className="w-64 h-32 drop-shadow-[0_12px_24px_rgba(14,165,233,0.35)]"
        aria-hidden="true"
      >
        <path
          d="M40,80 Q160,120 280,80 L255,104 Q160,122 65,104 Z"
          fill="#0ea5e9"
          opacity="0.9"
        />
        <path d="M90,80 L115,62 L205,62 L230,80 Z" fill="#38bdf8" opacity="0.45" />
        <path d="M65,112 Q160,132 255,112 Q160,126 65,112 Z" fill="#38bdf8" opacity="0.28" />
        <path
          d="M10,106 Q85,98 160,106 T310,106"
          fill="none"
          stroke="#bae6fd"
          strokeWidth="2.5"
          strokeOpacity="0.65"
        />
      </svg>
    </div>
  );

  return (
    <div className={cn('w-full max-w-2xl mx-auto space-y-2.5', className)}>
      <div
        className={cn(
          'relative w-full rounded-3xl overflow-hidden border border-sea-400/30 bg-navy-950/75 backdrop-blur-md shadow-2xl',
          height
        )}
      >
        {use3D ? (
          <ErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <LazyAnimatedBoatCanvas
                boat={model ?? undefined}
                figureId={selectedFigure}
                dpr={waveConfig.dpr}
                foamIntensity={waveConfig.foamIntensity}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          fallback
        )}

        {showCaption && model && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-navy-950/80 border border-sea-400/30 text-sea-100 backdrop-blur-md tabular-nums">
              {model.name} • {model.L}m × {model.B}m
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sea-500/25 border border-sea-400/35 text-sea-100 backdrop-blur-md">
              {model.deckType === 'open' ? 'Open Craft' : 'Decked Craft'}
            </span>
          </div>
        )}
      </div>

      {/* Interactive 3D Boat Figures Switcher */}
      {showFigureSwitcher && (
        <div
          className="flex flex-wrap items-center justify-center gap-2"
          role="group"
          aria-label="3D Boat Figures"
        >
          {BOAT_GLB_FIGURES.map((fig) => {
            const isActive = activeFigureId === fig.id;
            return (
              <button
                key={fig.id}
                type="button"
                onClick={() => setSelectedOverride({ modelKey: model?.id, figureId: fig.id })}
                className={cn(
                  'min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all',
                  isActive
                    ? 'bg-sea-500 text-white border-sea-300 shadow-lg shadow-sea-500/25'
                    : 'bg-navy-900/70 text-sea-200 border-sea-400/25 hover:bg-navy-800/80 hover:border-sea-400/50'
                )}
              >
                {fig.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
