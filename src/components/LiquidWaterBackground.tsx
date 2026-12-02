/**
 * NeerVahak - Liquid Water Background Component
 * Adaptive WebGL water shader with interactive pointer ripples and 2D SVG fallback
 * for low-battery, reduced-motion, or non-WebGL devices.
 */

import { lazy, Suspense, useState, useEffect, useCallback, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import { useWaterAnimation } from '../hooks/useWaterAnimation';
import type { RippleEvent, WaterVariant } from './WaterShaderCanvas';

const LazyWaterShaderCanvas = lazy(() => import('./WaterShaderCanvas'));

export interface LiquidWaterBackgroundProps {
  className?: string;
  variant?: WaterVariant;
  waveHeight?: number;
  waveSpeed?: number;
  foamIntensity?: number;
  showBoatReflection?: boolean;
  boatPosition?: { x: number; z: number };
  interactive?: boolean;
  forceSimple?: boolean;
}

export function LiquidWaterBackground({
  className = '',
  variant = 'ocean',
  waveHeight,
  waveSpeed,
  foamIntensity,
  boatPosition = { x: 0, z: 0 },
  interactive = true,
  forceSimple = false,
}: LiquidWaterBackgroundProps): ReactNode {
  const {
    performanceMode,
    animationEnabled,
    supportsWebGL,
    waveConfig,
  } = useWaterAnimation();

  const [lastRipple, setLastRipple] = useState<RippleEvent | null>(null);

  const effectiveHeight = waveHeight ?? waveConfig.waveHeight;
  const effectiveSpeed = waveSpeed ?? waveConfig.waveSpeed;
  const effectiveFoam = foamIntensity ?? waveConfig.foamIntensity;

  const useWebGL = !forceSimple && supportsWebGL && performanceMode !== 'low' && animationEnabled;

  const triggerRippleAt = useCallback((clientX: number, clientY: number) => {
    if (typeof window === 'undefined') return;
    const x = Math.max(0, Math.min(1, clientX / Math.max(1, window.innerWidth)));
    const y = Math.max(0, Math.min(1, clientY / Math.max(1, window.innerHeight)));
    setLastRipple({ x, y, strength: 1.0 });
  }, []);

  useEffect(() => {
    if (!interactive || !useWebGL || typeof window === 'undefined') return;

    const handlePointerDown = (e: PointerEvent) => {
      triggerRippleAt(e.clientX, e.clientY);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [interactive, useWebGL, triggerRippleAt]);

  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden water-contain pointer-events-none select-none',
        className
      )}
      aria-hidden="true"
    >
      {useWebGL ? (
        <Suspense
          fallback={
            <SimpleWaveBackground
              waveCount={waveConfig.waveCount}
              waveHeight={effectiveHeight}
              waveSpeed={effectiveSpeed}
            />
          }
        >
          <LazyWaterShaderCanvas
            variant={variant}
            waveHeight={Math.max(0.15, effectiveHeight / 80)}
            waveSpeed={Math.max(0.25, effectiveSpeed * 1.4)}
            foamIntensity={effectiveFoam}
            dpr={waveConfig.dpr}
            segments={waveConfig.meshSegments}
            boatPosition={boatPosition}
            lastRipple={lastRipple}
          />
        </Suspense>
      ) : (
        <>
          <SimpleWaveBackground
            waveCount={waveConfig.waveCount}
            className="opacity-65"
            waveHeight={effectiveHeight}
            waveSpeed={effectiveSpeed}
          />
          <SimpleWaveBackground
            waveCount={2}
            className="opacity-35"
            waveHeight={effectiveHeight * 0.55}
            waveSpeed={effectiveSpeed * 0.75}
          />
        </>
      )}

      {/* Subtle ambient depth gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-slate-950/60 pointer-events-none" />
    </div>
  );
}

/**
 * Simple 2D Wave Background (lightweight SVG fallback for reduced motion / low battery)
 */
export function SimpleWaveBackground({
  className = '',
  waveCount = 4,
  waveHeight = 28,
  waveSpeed = 0.5,
}: {
  className?: string;
  waveCount?: number;
  waveHeight?: number;
  waveSpeed?: number;
}): ReactNode {
  const generateWavePath = (amplitude: number, frequency: number, phase: number): string => {
    const width = 1200;
    const segments = 16;
    let path = `M0,220`;

    for (let i = 0; i <= segments; i++) {
      const x = i * (width / segments);
      const y = 220 + Math.sin((i * 0.65 + phase) * frequency * Math.PI * 10) * amplitude;
      path += ` L${x},${y.toFixed(1)}`;
    }

    path += ` L${width},400 L0,400 Z`;
    return path;
  };

  const waveLayers = [
    { amplitude: waveHeight, frequency: 0.035, speed: waveSpeed, opacity: 0.28 },
    { amplitude: waveHeight * 0.72, frequency: 0.045, speed: waveSpeed * 1.2, opacity: 0.2 },
    { amplitude: waveHeight * 0.48, frequency: 0.06, speed: waveSpeed * 0.85, opacity: 0.14 },
    { amplitude: waveHeight * 0.28, frequency: 0.08, speed: waveSpeed * 1.4, opacity: 0.1 },
  ].slice(0, Math.max(1, waveCount));

  return (
    <div className={cn('absolute inset-0 overflow-hidden pointer-events-none', className)}>
      {waveLayers.map((wave, index) => (
        <svg
          key={index}
          className="absolute inset-0 w-full h-full will-change-water"
          viewBox="0 0 1200 400"
          preserveAspectRatio="none"
        >
          <path
            d={generateWavePath(wave.amplitude, wave.frequency, index)}
            fill="rgba(14, 165, 233, 0.12)"
            stroke="rgba(56, 189, 248, 0.55)"
            strokeWidth="1.5"
            opacity={wave.opacity}
            className="wave-swing"
            style={{
              animationDuration: wave.speed > 0 ? `${Math.max(2.5, 6 / wave.speed)}s` : '0s',
              animationDelay: `${index * 0.35}s`,
            }}
          />
        </svg>
      ))}
    </div>
  );
}
