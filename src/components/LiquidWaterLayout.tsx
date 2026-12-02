/**
 * NeerVahak - Liquid Water Page Layout & Section Primitives
 * Implements the unified Page Structure Template with fluid wave-enter transitions,
 * adaptive LiquidWaterBackground, and decorative WaveDivider accents.
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { LiquidWaterBackground } from './LiquidWaterBackground';
import { LiquidWave, WaveDivider } from './WaveDivider';
import type { WaterVariant } from './WaterShaderCanvas';

export interface LiquidWaterLayoutProps {
  children: ReactNode;
  backgroundVariant?: WaterVariant;
  showHero?: boolean;
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  header?: ReactNode;
  className?: string;
  interactiveWaves?: boolean;
}

export function LiquidWaterLayout({
  children,
  backgroundVariant = 'ocean',
  showHero = false,
  heroBadge,
  heroTitle,
  heroSubtitle,
  header,
  className = '',
  interactiveWaves = true,
}: LiquidWaterLayoutProps): ReactNode {
  return (
    <div
      className={cn(
        'relative min-h-screen overflow-x-hidden bg-slate-950 text-white wave-enter',
        className
      )}
    >
      {/* Adaptive WebGL / 2D Liquid Water Canvas */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground
          variant={backgroundVariant}
          interactive={interactiveWaves}
          className="opacity-85"
        />
      </div>

      {/* Persistent Header Slot */}
      {header && <div className="relative z-40">{header}</div>}

      {/* Optional Hero Header */}
      {showHero && (heroTitle || heroSubtitle || heroBadge) && (
        <header className="relative z-10 max-w-6xl mx-auto px-4 pt-24 pb-6 text-center">
          {heroBadge && (
            <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/35 mb-4">
              <span className="text-sm font-semibold text-sky-200">{heroBadge}</span>
            </div>
          )}
          {heroTitle && (
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-balance leading-tight mb-4">
              {heroTitle}
            </h1>
          )}
          {heroSubtitle && (
            <p className="text-lg text-slate-200 max-w-2xl mx-auto text-balance mb-0">
              {heroSubtitle}
            </p>
          )}
        </header>
      )}

      {/* Main Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function HeroSection({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <section className={cn('relative max-w-6xl mx-auto px-4 pt-4 pb-8 text-center', className)}>
      {children}
    </section>
  );
}

export function PageContent({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <main className={cn('relative max-w-6xl mx-auto px-4 py-6 space-y-8', className)}>
      {children}
    </main>
  );
}

export function FooterLayout({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <footer className={cn('relative z-10 mt-10 border-t border-white/10 bg-slate-950/60 backdrop-blur-md', className)}>
      <WaveDivider color="sky" height="sm" direction="up" className="-mt-8" />
      <div className="max-w-6xl mx-auto px-4 py-8">{children}</div>
    </footer>
  );
}

export function WaveAccent({ className = '' }: { className?: string }): ReactNode {
  return <LiquidWave className={cn('mt-4 opacity-70', className)} waveCount={3} />;
}
