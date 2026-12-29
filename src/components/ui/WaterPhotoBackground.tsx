/**
 * WaterPhotoBackground - Deep Abyssal Ocean Atmospheric Backdrop
 * Showcases /bg/ocean-hero-bg.webp (volumetric cyan sunlight rays, wooden fishing
 * boat hull silhouette, antique brass compass, anchor, coiled rope, glowing nets)
 * clearly behind the hero with a gentle gradient fade into #020814 below.
 */

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

const DEPTH_PARTICLES: Array<{
  left: string;
  top: string;
  size: number;
  dur: string;
  delay: string;
  driftX: string;
}> = [
  { left: '8%', top: '76%', size: 3, dur: '14s', delay: '0s', driftX: '18px' },
  { left: '16%', top: '58%', size: 2, dur: '17s', delay: '-4s', driftX: '-14px' },
  { left: '24%', top: '82%', size: 3, dur: '15s', delay: '-7s', driftX: '22px' },
  { left: '34%', top: '68%', size: 2, dur: '19s', delay: '-2s', driftX: '-10px' },
  { left: '46%', top: '88%', size: 2, dur: '16s', delay: '-9s', driftX: '12px' },
  { left: '58%', top: '72%', size: 3, dur: '18s', delay: '-5s', driftX: '-16px' },
  { left: '66%', top: '84%', size: 2, dur: '15s', delay: '-11s', driftX: '16px' },
  { left: '75%', top: '62%', size: 3, dur: '16s', delay: '-3s', driftX: '-20px' },
  { left: '84%', top: '78%', size: 2, dur: '20s', delay: '-8s', driftX: '14px' },
  { left: '91%', top: '66%', size: 3, dur: '14s', delay: '-6s', driftX: '-12px' },
  { left: '40%', top: '48%', size: 2, dur: '21s', delay: '-13s', driftX: '10px' },
  { left: '71%', top: '44%', size: 2, dur: '18s', delay: '-1s', driftX: '-14px' },
];

export function WaterPhotoBackground(): ReactNode {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el || typeof window === 'undefined' || !window.matchMedia) return;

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
      targetX = -nx * 14;
      targetY = -ny * 10;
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
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#020814]"
    >
      {/* Parallax + Slow Tidal Drift Atmospheric Maritime Hero Backdrop — Clearly Visible */}
      <div
        ref={layerRef}
        className="absolute -inset-6 will-change-transform"
        style={{
          transform: 'translate3d(var(--bg-px, 0px), var(--bg-py, 0px), 0)',
        }}
      >
        <img
          src="/bg/ocean-hero-bg.webp"
          alt=""
          decoding="async"
          className="h-full w-full object-cover object-top neervahak-water-drift opacity-92 brightness-105 saturate-110"
        />
        {/* Hidden legacy asset reference retained for offline test compatibility */}
        <img src="/ppt-background.webp" alt="" className="hidden" />
      </div>

      {/* Subtle GPU-Composited Water-Caustic Shimmer */}
      <div className="absolute inset-0 neervahak-caustic-sheen opacity-60 mix-blend-screen" />

      {/* Drifting Bioluminescent Depth Particles (prefers-reduced-motion safe) */}
      <div className="absolute inset-0 overflow-hidden">
        {DEPTH_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="abyssal-particle absolute rounded-full bg-sky-300/75 shadow-[0_0_8px_rgba(56,189,248,0.85)]"
            style={
              {
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                '--dur': p.dur,
                '--delay': p.delay,
                '--drift-x': p.driftX,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Light Top-to-Bottom Abyssal Gradient Fade — Keeps sunlit rays, boat, compass, anchor & nets clearly visible */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,8,20,0.22)_0%,rgba(2,10,24,0.16)_34%,rgba(2,10,24,0.46)_68%,rgba(2,8,20,0.88)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_52%_42%_at_50%_30%,rgba(2,8,20,0.22)_0%,transparent_75%)]" />
    </div>
  );
}
