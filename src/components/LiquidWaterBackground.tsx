/**
 * NeerVahak - Calm Coastal Ocean Backdrop
 * Serene deep-water gradient with gentle slow horizon waves so content stays crystal clear.
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import type { WaterVariant } from './WaterShaderCanvas';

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

export function LiquidWaterBackground({ className = '' }: LiquidWaterBackgroundProps): ReactNode {
  return (
    <div
      className={cn(
        'relative w-full h-full overflow-hidden pointer-events-none select-none',
        'bg-gradient-to-b from-[#0b4b75] via-[#082f4e] via-45% to-[#041627]',
        className
      )}
      aria-hidden="true"
    >
      {/* Soft Sunlight Glow */}
      <div className="absolute -top-44 left-1/2 -translate-x-1/2 w-[54rem] h-[26rem] rounded-full bg-sky-300/20 blur-[110px]" />

      {/* Gentle Layered Horizon Waves */}
      <div className="absolute inset-x-0 bottom-0 h-44 opacity-50">
        <div className="w-[200%] h-full water-wave-slide-slow">
          <svg viewBox="0 0 1200 180" preserveAspectRatio="none" className="w-full h-full block">
            <path
              d="M0,75 C200,35 400,115 600,75 C800,35 1000,115 1200,75 L1200,180 L0,180 Z"
              fill="rgba(56, 189, 248, 0.16)"
            />
          </svg>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-28 opacity-65">
        <div className="w-[200%] h-full water-wave-slide">
          <svg viewBox="0 0 1200 180" preserveAspectRatio="none" className="w-full h-full block">
            <path
              d="M0,95 C200,130 400,60 600,95 C800,130 1000,60 1200,95 L1200,180 L0,180 Z"
              fill="rgba(14, 165, 233, 0.18)"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export function SimpleWaveBackground({ className = '' }: { className?: string; waveCount?: number; waveHeight?: number; waveSpeed?: number }): ReactNode {
  return <LiquidWaterBackground className={className} />;
}
