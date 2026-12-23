/**
 * NeerVahak - Lightweight Dotted Wave Page Layout
 * Clean atmospheric backdrop, generous typography spacing, and crisp header/footer.
 */

import type { ReactNode } from 'react';
import { cn } from '../utils/cn';
import { DottedWaveBackground } from './ui/DottedWaveBackground';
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
  showHero = false,
  heroBadge,
  heroTitle,
  heroSubtitle,
  header,
  className = '',
}: LiquidWaterLayoutProps): ReactNode {
  return (
    <div className={cn('relative min-h-screen overflow-x-hidden bg-[#F8FAFC] dark:bg-[#0B1522] text-[#0F172A] dark:text-white wave-enter', className)}>
      <DottedWaveBackground />

      {header && <div className="relative z-40">{header}</div>}

      {showHero && (heroTitle || heroSubtitle || heroBadge) && (
        <header className="relative z-10 max-w-5xl mx-auto px-4 pt-24 pb-6 text-center">
          {heroBadge && (
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/90 dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] mb-4">
              <span className="text-xs font-semibold tracking-wide text-[#0369A1] dark:text-sky-200">{heroBadge}</span>
            </div>
          )}
          {heroTitle && (
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance leading-tight mb-3 text-[#0F172A] dark:text-white">
              {heroTitle}
            </h1>
          )}
          {heroSubtitle && (
            <p className="text-base sm:text-lg text-[#475569] dark:text-slate-300 max-w-2xl mx-auto text-balance mb-0">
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
    <footer className={cn('relative z-10 mt-10 border-t border-[#CBD5E1] dark:border-[#263B54] bg-white dark:bg-[#132236]', className)}>
      <WaveDivider height="sm" className="py-0" />
      <div className="max-w-6xl mx-auto px-4 py-6">{children}</div>
    </footer>
  );
}

export function WaveAccent({ className = '' }: { className?: string }): ReactNode {
  return <div className={cn('h-px w-full bg-white/5 mt-3', className)} aria-hidden="true" />;
}
