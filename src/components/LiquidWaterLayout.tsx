/**
 * NeerVahak - Apple Liquid Glass Page Layout
 * Clean atmospheric backdrop, generous typography spacing, and frosted header/footer.
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { LiquidWaterBackground } from './LiquidWaterBackground';
import { WaveDivider } from './WaveDivider';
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
}: LiquidWaterLayoutProps): ReactNode {
  return (
    <div className={cn('relative min-h-screen overflow-x-hidden bg-slate-950 text-white wave-enter', className)}>
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant={backgroundVariant} />
      </div>

      {header && <div className="relative z-40">{header}</div>}

      {showHero && (heroTitle || heroSubtitle || heroBadge) && (
        <header className="relative z-10 max-w-5xl mx-auto px-4 pt-24 pb-6 text-center">
          {heroBadge && (
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-xl mb-4">
              <span className="text-xs font-semibold tracking-wide text-sky-200">{heroBadge}</span>
            </div>
          )}
          {heroTitle && (
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance leading-tight mb-3 text-white">
              {heroTitle}
            </h1>
          )}
          {heroSubtitle && (
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto text-balance mb-0">
              {heroSubtitle}
            </p>
          )}
        </header>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function HeroSection({ children, className = '' }: { children: ReactNode; className?: string }): ReactNode {
  return <section className={cn('relative max-w-5xl mx-auto px-4 pt-2 pb-6 text-center', className)}>{children}</section>;
}

export function PageContent({ children, className = '' }: { children: ReactNode; className?: string }): ReactNode {
  return <main className={cn('relative max-w-6xl mx-auto px-4 py-6 space-y-6', className)}>{children}</main>;
}

export function FooterLayout({ children, className = '' }: { children: ReactNode; className?: string }): ReactNode {
  return (
    <footer className={cn('relative z-10 mt-10 border-t border-white/10 bg-slate-950/60 backdrop-blur-xl', className)}>
      <WaveDivider height="sm" className="py-0" />
      <div className="max-w-6xl mx-auto px-4 py-6">{children}</div>
    </footer>
  );
}

export function WaveAccent({ className = '' }: { className?: string }): ReactNode {
  return <div className={cn('h-px w-full bg-white/5 mt-3', className)} aria-hidden="true" />;
}
