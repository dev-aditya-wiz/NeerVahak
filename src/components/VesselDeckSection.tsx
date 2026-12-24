/**
 * NeerVahak - Interactive VisionOS 3D Fan-Deck -> Spread Grid Vessel Selector
 * Shows vessels as an angled 3D Liquid Glass card fan with a frosted bottom dock;
 * clicking the deck or Expand spreads all cards into the full grid layout.
 */

import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2, Layers, MapPin, Ship } from 'lucide-react';
import type { BoatSpec } from '../engine/types';
import { WaterCard } from './WaterCard';
import { WaterButton } from './WaterButton';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';

export interface VesselDeckSectionProps {
  boats: BoatSpec[];
  currentLanguage: string;
  onSelectBoat: (boat: BoatSpec) => void;
  onOpenDemo?: () => void;
}

export function VesselDeckSection({
  boats,
  currentLanguage,
  onSelectBoat,
  onOpenDemo,
}: VesselDeckSectionProps): ReactNode {
  const [isSpread, setIsSpread] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const count = boats.length;
  if (count === 0) return null;

  const safeIndex = ((activeIndex % count) + count) % count;
  const activeBoat = boats[safeIndex];

  const getSizeBadge = (lengthM: number): string => {
    if (lengthM <= 6) return t('boatSizeSmall', currentLanguage);
    if (lengthM <= 9.5) return t('boatSizeMedium', currentLanguage);
    return t('boatSizeBig', currentLanguage);
  };

  const stepIndex = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + count) % count);
  };

  // Compute signed shortest circular offset (-2, -1, 0, +1, +2)
  const getRelativeOffset = (index: number): number => {
    let diff = index - safeIndex;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <section className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-bold text-white m-0">
            {t('selectBoat', currentLanguage)}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-white/10 border border-white/20 text-sky-200">
            {count}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <WaterButton
            variant="secondary"
            size="sm"
            onClick={() => setIsSpread((prev) => !prev)}
            className="bg-white/12 text-white border-white/25"
          >
            {isSpread ? <Layers className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span>{isSpread ? 'Stack Deck' : 'Expand All'}</span>
          </WaterButton>
          {onOpenDemo && (
            <WaterButton variant="outline" size="sm" onClick={onOpenDemo}>
              {t('demo', currentLanguage)}
            </WaterButton>
          )}
        </div>
      </div>

      {/* Mode A: Tight 3D Fan Deck Stack */}
      {!isSpread ? (
        <div className="space-y-4">
          <div
            className="relative h-[410px] sm:h-[445px] w-full flex items-center justify-center overflow-hidden"
            style={{ perspective: '1150px' }}
          >
            {boats.map((boat, idx) => {
              const offset = getRelativeOffset(idx);
              const absOffset = Math.abs(offset);
              if (absOffset > 3) return null;

              const isCenter = offset === 0;
              const isVisible = absOffset <= 2;
              // Tight, overlapping fan layout with smooth offstage glide at ±3
              const translateX =
                offset === 0
                  ? 0
                  : absOffset === 1
                  ? offset * 96
                  : absOffset === 2
                  ? offset * 84
                  : offset * 74;
              const translateY = absOffset * 10;
              const translateZ = -absOffset * 52;
              const rotateY = -offset * 9;
              const rotateZ = offset * 2.4;
              const scale = isCenter ? 1 : absOffset === 1 ? 0.91 : absOffset === 2 ? 0.82 : 0.72;
              const opacity = isCenter ? 1 : absOffset === 1 ? 0.94 : absOffset === 2 ? 0.78 : 0;
              const zIndex = 40 - absOffset * 8;
              const localName =
                boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name;

              return (
                <motion.div
                  key={boat.id}
                  initial={false}
                  animate={{
                    x: translateX,
                    y: translateY,
                    z: translateZ,
                    scale,
                    rotateY,
                    rotateZ,
                    opacity,
                  }}
                  whileHover={
                    isVisible
                      ? {
                          y: isCenter ? -6 : translateY - 8,
                          scale: isCenter ? 1.015 : scale + 0.03,
                        }
                      : undefined
                  }
                  transition={{ type: 'spring', stiffness: 215, damping: 26, mass: 0.9 }}
                  style={{
                    zIndex,
                    transformStyle: 'preserve-3d',
                    pointerEvents: isVisible ? 'auto' : 'none',
                  }}
                  onClick={() => {
                    if (!isVisible) return;
                    if (isCenter) {
                      setIsSpread(true);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  role="button"
                  tabIndex={isVisible ? 0 : -1}
                  aria-hidden={!isVisible}
                  aria-label={
                    isCenter
                      ? `${localName} — click to spread all vessel cards`
                      : `Focus ${localName}`
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isCenter) setIsSpread(true);
                      else setActiveIndex(idx);
                    }
                  }}
                  className={cn(
                    'group absolute w-[268px] sm:w-[330px] h-[390px] sm:h-[425px] rounded-[28px] overflow-hidden cursor-pointer select-none water-fill-surface',
                    'border bg-slate-900/75 backdrop-blur-2xl',
                    isCenter ? 'border-white/45' : 'border-white/25',
                    'shadow-[inset_0_1px_0_rgba(255,255,255,0.42),0_25px_55px_-16px_rgba(2,12,28,0.8)]',
                    'focus:outline-none focus:ring-2 focus:ring-sky-400'
                  )}
                >
                  {/* Subtle Water-Fill Hover Tint */}
                  <div
                    className="water-fill-layer bg-gradient-to-t from-sky-500/20 via-cyan-400/10 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Full-bleed 3D Boat Image */}
                  <img
                    src={boat.image || '/boats/fishing-boat.webp'}
                    alt={localName}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Frosted Bottom Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030c18] via-[#041428]/55 to-transparent" />

                  {/* Top VisionOS Action Pills (Expand + Quick Check) */}
                  {isCenter && (
                    <div className="relative z-10 flex items-center justify-between p-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsSpread(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 backdrop-blur-xl text-xs font-semibold text-white transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Expand</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBoat(boat);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-500/85 hover:bg-sky-400 border border-white/35 backdrop-blur-xl text-xs font-bold text-white shadow-md transition-colors"
                      >
                        <Ship className="w-3.5 h-3.5" />
                        <span>{t('checkStability', currentLanguage)}</span>
                      </button>
                    </div>
                  )}

                  {/* Card Text Content */}
                  <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-left">
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <h3 className="text-xl sm:text-2xl font-extrabold text-white m-0 leading-tight">
                        {localName}
                      </h3>
                      <span className="text-xs font-mono font-semibold text-white/80 shrink-0 tabular-nums">
                        {idx + 1} / {count}
                      </span>
                    </div>

                    {isCenter && (
                      <p className="text-xs sm:text-sm text-slate-200/95 line-clamp-2 mb-3">
                        {boat.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-200/95 font-medium">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {boat.region?.slice(0, 2).join(', ') || 'Coastal'}
                      </span>
                      <span className="font-mono tabular-nums text-white/80">
                        {boat.L}m × {boat.B}m
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* VisionOS Bottom Dock Pill + Pagination Dots */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-full max-w-md flex items-center justify-between gap-2 px-3 py-2 rounded-full bg-white/12 border border-white/25 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_30px_-8px_rgba(0,0,0,0.5)]">
              <button
                type="button"
                onClick={() => stepIndex(-1)}
                aria-label="Previous vessel"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => onSelectBoat(activeBoat)}
                className="flex-1 min-w-0 flex items-center gap-2.5 px-2 py-1 rounded-full hover:bg-white/10 transition-colors text-left"
              >
                <img
                  src={activeBoat.image || '/boats/fishing-boat.webp'}
                  alt={activeBoat.name}
                  className="w-9 h-9 rounded-full object-cover border border-white/30 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {activeBoat.nameLocal?.[currentLanguage as keyof typeof activeBoat.nameLocal] ||
                      activeBoat.name}
                  </div>
                  <div className="text-[11px] text-sky-200/85 truncate tabular-nums">
                    {getSizeBadge(activeBoat.L)} • {activeBoat.L}m × {activeBoat.B}m
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => stepIndex(1)}
                aria-label="Next vessel"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Dots */}
            <div className="flex items-center gap-1.5">
              {boats.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  aria-label={`Select ${b.name}`}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    i === safeIndex ? 'w-5 bg-white' : 'w-2 bg-white/35 hover:bg-white/60'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Mode B: Spread Full Cards Grid */
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {boats.map((boat) => (
            <WaterCard
              key={boat.id}
              interactive
              onClick={() => onSelectBoat(boat)}
              className="p-3.5 liquid-glass-ocean border-white/20 hover:border-sky-400/55 flex flex-col text-white"
            >
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-950 border border-white/15 mb-3">
                <img
                  src={boat.image || '/boats/fishing-boat.webp'}
                  alt={boat.nameLocal?.[currentLanguage] || boat.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-950/75 text-sky-200 border border-white/15 backdrop-blur-md">
                  {getSizeBadge(boat.L)}
                </span>
              </div>

              <div className="font-bold text-white text-sm sm:text-base leading-snug">
                {boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name}
              </div>
              <div className="text-xs text-slate-300 mt-1 mb-3 tabular-nums">
                {boat.L}m × {boat.B}m •{' '}
                {boat.deckType === 'open'
                  ? t('openCraft', currentLanguage)
                  : t('deckedCraft', currentLanguage)}
              </div>

              <div className="mt-auto pt-2 border-t border-white/10 text-xs font-semibold text-sky-300 flex items-center justify-between">
                <span>{t('tapToCheck', currentLanguage)}</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </WaterCard>
          ))}
        </motion.div>
      )}
    </section>
  );
}
