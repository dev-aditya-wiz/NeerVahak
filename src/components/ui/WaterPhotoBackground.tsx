/**
 * WaterPhotoBackground - Uses the NeerVahak presentation's sunlit ocean water texture
 * (/ppt-background.png) with subtle tidal drift, gentle pointer parallax, and a soft
 * sunlight caustic sheen while preserving high contrast in both Daylight and Night modes.
 */

import { useEffect, useRef, type ReactNode } from 'react';

export function WaterPhotoBackground(): ReactNode {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      targetX = -nx * 16;
      targetY = -ny * 12;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      el.style.setProperty('--bg-px', `${currentX.toFixed(2)}px`);
      el.style.setProperty('--bg-py', `${currentY.toFixed(2)}px`);
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Parallax + Slow Tidal Drift Water Photo Layer */}
      <div
        ref={layerRef}
        className="absolute -inset-6 will-change-transform"
        style={{
          transform: 'translate3d(var(--bg-px, 0px), var(--bg-py, 0px), 0)',
        }}
      >
        <img
          src="/ppt-background.png"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-center neervahak-water-drift opacity-80 dark:opacity-22 dark:brightness-[0.45] dark:contrast-125 dark:saturate-150 transition-opacity duration-500"
        />
      </div>

      {/* Subtle Moving Sunlight Caustic Sheen */}
      <div className="absolute inset-0 neervahak-caustic-sheen opacity-45 dark:opacity-20" />

      {/* Theme-Aware Readability Scrim (keeps Daylight crisp and Night deep navy) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/55 via-[#F0F9FF]/30 to-[#E0F2FE]/50 dark:from-[#0B1522]/85 dark:via-[#0B1522]/75 dark:to-[#08121E]/90" />
    </div>
  );
}
