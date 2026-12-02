/**
 * NeerVahak - Motion Wave Component
 * Animated wave using CSS transforms for performance
 */

import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { cn } from '../utils/cn';

interface MotionWaveProps {
  height?: number;
  speed?: number;
  count?: number;
  className?: string;
  color?: string;
}

export function MotionWave({
  height = 10,
  speed = 0.5,
  count = 3,
  className = '',
  color = '#0ea5e9',
}: MotionWaveProps): ReactNode {
  const waveLayers = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      amplitude: height * (1 - i * 0.25),
      frequency: 0.015 + i * 0.01,
      speed: speed * (0.8 + i * 0.3),
      opacity: 0.5 + i * 0.15,
      offset: i * 0.3,
    }));
  }, [height, speed, count]);

  return (
    <div className={cn('absolute inset-0 overflow-hidden pointer-events-none', className)}>
      {waveLayers.map(wave => (
        <WaveLayer
          key={wave.id}
          amplitude={wave.amplitude}
          frequency={wave.frequency}
          speed={wave.speed}
          opacity={wave.opacity}
          offset={wave.offset}
          color={color}
        />
      ))}
    </div>
  );
}

interface WaveLayerProps {
  amplitude: number;
  frequency: number;
  speed: number;
  opacity: number;
  offset: number;
  color: string;
}

function WaveLayer({ amplitude, frequency, speed, opacity, offset, color }: WaveLayerProps): ReactNode {
  return (
    <svg
      className="absolute wave-layer"
      width="100%"
      height="100%"
      preserveAspectRatio="stretch"
    >
      <path
        d={generateWavePath(amplitude, frequency)}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        opacity={opacity}
        style={{
          animation: `wave-swing ${5 / speed}s linear infinite`,
          animationDelay: `${offset}s`,
        }}
      />
      <path
        d={generateWavePath(amplitude * 0.8, frequency * 1.2)}
        fill="none"
        stroke={color}
        strokeWidth="0.8"
        opacity={opacity * 0.3}
        style={{
          animation: `wave-swing ${8 / speed}s linear infinite`,
          animationDelay: `${offset + 0.5}s`,
        }}
      />
    </svg>
  );
}

function generateWavePath(amplitude: number, frequency: number): string {
  const width = 1200;
  const segments = 8;
  let path = `M0,${200}`;

  for (let i = 0; i <= segments; i++) {
    const x = i * (width / segments);
    const y = 200 + Math.sin((i * 0.8) * frequency * Math.PI) * amplitude;
    path += ` L${x},${y}`;
  }

  path += ` L${width},400 L0,400 Z`;
  return path;
}