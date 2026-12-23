/**
 * DottedWaveBackground - Lightweight, Antigravity-style 3D perspective dotted wave.
 * Pure HTML5 <canvas> implementation (zero Three.js overhead).
 *
 * Features:
 * - Retina DPI-scaled (capped at 2x to keep mobile GPU frame times well under 16ms)
 * - Responsive dot density for mobile / tablet / laptop viewports
 * - Automatically syncs dot colors with active theme (html.dark MutationObserver)
 *   - Daylight / Light mode: deep slate-blue dots (opacity: 0.35)
 *   - Night / Dark mode: soft sky-blue/white dots (opacity: 0.50)
 * - Pauses requestAnimationFrame when document.hidden
 * - Respects prefers-reduced-motion (renders a single calm static frame)
 * - Soft top/bottom CSS mask so headers, cards, and safety badges stay 100% crisp
 */

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface DottedWaveBackgroundProps {
  /** Optional explicit theme override; otherwise tracks document.documentElement.classList ('dark'). */
  theme?: 'light' | 'dark';
  /** Additional classes for the fixed outer wrapper. */
  className?: string;
}

interface GridConfig {
  cols: number;
  rows: number;
  spacingX: number;
  spacingZ: number;
  baseRadius: number;
  amplitude: number;
}

const LIGHT_MAX_OPACITY = 0.35;
const DARK_MAX_OPACITY = 0.50;

// Pre-bucketed alpha bands reduce per-frame canvas state changes & fill calls
const ALPHA_BANDS = 8;

function getGridConfig(width: number): GridConfig {
  if (width < 640) {
    // Mobile: ~448 dots
    return {
      cols: 28,
      rows: 16,
      spacingX: 46,
      spacingZ: 52,
      baseRadius: 1.9,
      amplitude: 28,
    };
  }
  if (width < 1024) {
    // Tablet: ~800 dots
    return {
      cols: 40,
      rows: 20,
      spacingX: 46,
      spacingZ: 52,
      baseRadius: 2.0,
      amplitude: 34,
    };
  }
  // Laptop / Desktop: ~1,296 dots
  return {
    cols: 54,
    rows: 24,
    spacingX: 48,
    spacingZ: 52,
    baseRadius: 2.1,
    amplitude: 38,
  };
}

function resolveIsDark(explicitTheme?: 'light' | 'dark'): boolean {
  if (explicitTheme) return explicitTheme === 'dark';
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

function drawWaveFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  isDark: boolean,
  config: GridConfig
): void {
  ctx.clearRect(0, 0, width, height);

  const { cols, rows, spacingX, spacingZ, baseRadius, amplitude } = config;
  const maxOpacity = isDark ? DARK_MAX_OPACITY : LIGHT_MAX_OPACITY;

  // Theme colors:
  // - Daylight: subtle deep slate-blue (rgb(30, 58, 95))
  // - Night: soft sky-blue/white (rgb(186, 230, 253) base, bright crests in higher bands)
  const bandColors = new Array<string>(ALPHA_BANDS);
  for (let b = 0; b < ALPHA_BANDS; b++) {
    const t = (b + 1) / ALPHA_BANDS;
    const alpha = (t * maxOpacity).toFixed(3);
    if (isDark) {
      // Soft sky-blue blending gently toward crisp sky-white on nearer/higher dots
      const r = Math.round(148 + t * 88);
      const g = Math.round(205 + t * 44);
      const bl = Math.round(248 + t * 7);
      bandColors[b] = `rgba(${r}, ${g}, ${bl}, ${alpha})`;
    } else {
      // Deep slate-blue for crisp legibility on #F8FAFC without looking noisy
      bandColors[b] = `rgba(30, 58, 95, ${alpha})`;
    }
  }

  // Camera / 3D perspective parameters tuned for an understated horizon wave
  const focalLength = Math.max(420, Math.min(720, width * 0.58));
  const cameraHeight = height * 0.24 + 95;
  const horizonY = height * 0.26;
  const centerX = width * 0.5;
  const zOffset = 220;
  const maxDepth = rows * spacingZ + zOffset;
  const halfCols = (cols - 1) * 0.5;

  // Reuse flat typed-like arrays per band (coords: x, y, r)
  const bandPaths: number[][] = Array.from({ length: ALPHA_BANDS }, () => []);

  for (let r = 0; r < rows; r++) {
    const z = r * spacingZ + zOffset;
    const perspective = focalLength / z;
    // Normalized proximity: 0 = far horizon, 1 = closest foreground
    const depthFactor = Math.max(0, Math.min(1, 1 - (z - zOffset) / (maxDepth - zOffset)));
    // Fade smoothly toward both the far horizon and the very closest row
    const edgeFade = Math.sin(depthFactor * Math.PI * 0.92 + 0.08);
    const zWavePhase = r * 0.36;

    for (let c = 0; c < cols; c++) {
      const worldX = (c - halfCols) * spacingX;
      const xWavePhase = c * 0.24;

      // Compound traveling sine wave — calm, oceanic, non-gimmicky drift
      const waveY =
        Math.sin(xWavePhase + time * 0.85) * Math.cos(zWavePhase - time * 0.55) * amplitude +
        Math.sin((xWavePhase - zWavePhase) * 0.65 + time * 0.45) * (amplitude * 0.42);

      const screenX = centerX + worldX * perspective;
      if (screenX < -12 || screenX > width + 12) continue;

      const screenY = horizonY + (cameraHeight - waveY) * perspective;
      if (screenY < -12 || screenY > height + 12) continue;

      // Radius scales subtly with perspective
      const radius = Math.max(0.65, Math.min(3.1, baseRadius * (0.45 + perspective * 0.72)));

      // Crest highlight gives gentle 3D wave readability
      const crestBoost = 0.72 + (waveY / (amplitude * 1.42) + 1) * 0.24;
      const intensity = Math.max(0.08, Math.min(1, (0.28 + depthFactor * 0.72) * edgeFade * crestBoost));

      const bandIndex = Math.min(ALPHA_BANDS - 1, Math.max(0, Math.floor(intensity * ALPHA_BANDS)));
      bandPaths[bandIndex].push(screenX, screenY, radius);
    }
  }

  for (let b = 0; b < ALPHA_BANDS; b++) {
    const pts = bandPaths[b];
    if (pts.length === 0) continue;
    ctx.fillStyle = bandColors[b];
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 3) {
      const x = pts[i];
      const y = pts[i + 1];
      const rad = pts[i + 2];
      ctx.moveTo(x + rad, y);
      ctx.arc(x, y, rad, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

export function DottedWaveBackground({
  theme,
  className,
}: DottedWaveBackgroundProps): ReactNode {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let rafId: number | null = null;
    let width = 0;
    let height = 0;
    let config = getGridConfig(typeof window !== 'undefined' ? window.innerWidth : 1024);
    let isDark = resolveIsDark(theme);
    let elapsed = 0;
    let lastTimestamp: number | null = null;
    let disposed = false;

    const motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = Boolean(motionQuery?.matches);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.floor(rect.width || window.innerWidth));
      const nextHeight = Math.max(1, Math.floor(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = nextWidth;
      height = nextHeight;
      config = getGridConfig(nextWidth);

      canvas.width = Math.round(nextWidth * dpr);
      canvas.height = Math.round(nextHeight * dpr);
      canvas.style.width = `${nextWidth}px`;
      canvas.style.height = `${nextHeight}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawWaveFrame(ctx, width, height, elapsed, isDark, config);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = null;
    };

    const renderLoop = (timestamp: number) => {
      if (disposed || document.hidden || prefersReducedMotion) {
        rafId = null;
        lastTimestamp = null;
        return;
      }

      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }
      // Clamp delta to avoid large jumps after tab switch or frame hiccup
      const deltaSec = Math.min(0.05, Math.max(0, (timestamp - lastTimestamp) / 1000));
      lastTimestamp = timestamp;
      elapsed += deltaSec;

      drawWaveFrame(ctx, width, height, elapsed, isDark, config);
      rafId = requestAnimationFrame(renderLoop);
    };

    const syncPlayback = () => {
      if (disposed) return;
      if (document.hidden || prefersReducedMotion) {
        stopLoop();
        drawWaveFrame(ctx, width, height, elapsed, isDark, config);
      } else if (rafId === null) {
        lastTimestamp = null;
        rafId = requestAnimationFrame(renderLoop);
      }
    };

    const handleVisibilityChange = () => {
      syncPlayback();
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      syncPlayback();
    };

    // Initial layout & static frame
    resize();
    syncPlayback();

    // Observe container resize (fallback to window resize)
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        resize();
      });
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    // Observe theme changes on <html class="dark"> when no explicit theme prop is provided
    let mutationObserver: MutationObserver | null = null;
    if (!theme && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        const nextDark = resolveIsDark();
        if (nextDark !== isDark) {
          isDark = nextDark;
          drawWaveFrame(ctx, width, height, elapsed, isDark, config);
        }
      });
      mutationObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', handleMotionChange);
      } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(handleMotionChange);
      }
    }

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      mutationObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === 'function') {
          motionQuery.removeEventListener('change', handleMotionChange);
        } else if (typeof motionQuery.removeListener === 'function') {
          motionQuery.removeListener(handleMotionChange);
        }
      }
    };
  }, [theme]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="dotted-wave-background"
      className={cn(
        'no-print fixed inset-0 z-0 pointer-events-none select-none overflow-hidden',
        '[mask-image:linear-gradient(to_bottom,transparent,black_25%,black_80%,transparent)]',
        '[-webkit-mask-image:linear-gradient(to_bottom,transparent,black_25%,black_80%,transparent)]',
        className
      )}
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full will-change-transform [transform:translateZ(0)]"
      />
    </div>
  );
}
