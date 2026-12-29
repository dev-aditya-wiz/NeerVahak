/**
 * NeerVahak - Liquid Water UI, Multilingual Voice Pack & 3D GLB Boat Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import {
  WaterButton,
  WaterCard,
  WaveDivider,
  LiquidWave,
  GooeyGauge,
  LiquidWaterBackground,
  LiquidWaterLayout,
  HeroSection,
  PageContent,
  FooterLayout,
  WaveAccent,
  BoatBalanceVisual,
  VesselDeckSection,
} from './index';
import { AnimatedBoat3D } from './AnimatedBoat3D';
import { BOAT_GLB_FIGURES, resolveBoatModelUrl } from './BoatGLBModel';
import { t } from '../i18n/translations';
import { getPhrase, getVoicePackInfo, switchVoicePack, type LangCode } from '../utils/voice';
import { calculatePhysics } from '../engine/physics';
import { boats } from '../data/boats.json';
import type { BoatSpec, LoadState } from '../engine/types';

describe('Liquid Water UI Component Library', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('renders WaterButton with glove-friendly sizing and click ripple', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <WaterButton size="lg" variant="primary" onClick={onClick}>
          Check Safety
        </WaterButton>
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.className).toContain('min-h-[64px]');
    expect(btn?.textContent).toContain('Check Safety');

    act(() => {
      btn?.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders WaterCard with interactive 64px touch target and keyboard activation', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <WaterCard title="Vessel" subtitle="Vallam" interactive onClick={onClick}>
          <div>Details</div>
        </WaterCard>
      );
    });

    const card = container.querySelector('[role="button"]');
    expect(card).not.toBeNull();
    expect(card?.className).toContain('min-h-[64px]');
    expect(card?.textContent).toContain('Vessel');
    expect(card?.textContent).toContain('Details');

    act(() => {
      card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders WaveDivider and LiquidWave cleanly', () => {
    act(() => {
      root.render(
        <>
          <WaveDivider color="sky" height="md" />
          <WaveDivider color="teal" height="sm" direction="up" />
          <LiquidWave waveCount={3} />
        </>
      );
    });

    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBe(3);
  });

  it('renders GooeyGauge with meter semantics and verdict indicator', () => {
    act(() => {
      root.render(
        <GooeyGauge value={0.48} max={0.8} verdict="safe" size="lg" />
      );
    });

    const meter = container.querySelector('[role="meter"]');
    expect(meter).not.toBeNull();
    expect(meter?.getAttribute('aria-valuenow')).toBe('0.48');
    expect(meter?.textContent).toContain('60%');
    expect(meter?.textContent).toContain('GM 0.48m');
    expect(meter?.textContent).toContain('Safe');
  });

  it('renders BoatBalanceVisual with kid-friendly mood and all 3D boat PNGs', () => {
    const typedBoats = boats as unknown as BoatSpec[];
    const boat = typedBoats[0];
    const emptyLoad: LoadState = {
      items: [],
      totalWeight: 0,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    };
    const physics = calculatePhysics(boat, emptyLoad);

    act(() => {
      root.render(
        <BoatBalanceVisual
          boat={boat}
          load={emptyLoad}
          physics={physics}
          currentLanguage="en"
        />
      );
    });

    expect(container.textContent).toContain('Happy & Steady!');
    for (const b of typedBoats) {
      expect(b.image).toMatch(/^\/boats\/.+\.(png|webp|avif)(\?v=\d+)?$/);
    }
  });

  it('renders LiquidWaterBackground and AnimatedBoat3D with all 8 traditional Indian boat switchers', () => {
    act(() => {
      root.render(
        <LiquidWaterLayout
          backgroundVariant="ocean"
          showHero
          heroTitle="Stability Check"
          heroSubtitle="Offline PWA"
        >
          <HeroSection>
            <AnimatedBoat3D showFigureSwitcher />
          </HeroSection>
          <PageContent>
            <LiquidWaterBackground forceSimple />
          </PageContent>
          <FooterLayout>
            <WaveAccent />
          </FooterLayout>
        </LiquidWaterLayout>
      );
    });

    expect(container.textContent).toContain('Stability Check');
    expect(container.textContent).toContain('Offline PWA');
    for (const label of [
      'Kattumaram',
      'Dugout Canoe',
      'Plank-Built Vallam',
      'Masula Boat',
      'Coracle',
      'Padagu',
      'Hodi',
      'Chandipur Boat',
    ]) {
      expect(container.textContent).toContain(label);
    }
  });

  it('resolves all 4 uploaded GLB boat models cleanly', () => {
    expect(BOAT_GLB_FIGURES.map((f) => f.url)).toEqual([
      '/boats/fishing-boat.glb',
      '/boats/kayak.glb',
      '/boats/rowboat.glb',
      '/boats/sailboat.glb',
    ]);

    const typedBoats = boats as unknown as BoatSpec[];
    const resolvedUrls = new Set(typedBoats.map((b) => resolveBoatModelUrl(b)));
    expect(resolvedUrls.has('/boats/kayak.glb')).toBe(true);
    expect(resolvedUrls.has('/boats/rowboat.glb')).toBe(true);
    expect(resolvedUrls.has('/boats/sailboat.glb')).toBe(true);
    expect(resolvedUrls.has('/boats/fishing-boat.glb')).toBe(true);
  });

  it('switches UI text and voice pack metadata across all 7 languages', async () => {
    const langs: LangCode[] = ['en', 'hi', 'ta', 'ml', 'gu', 'bn', 'or'];
    for (const code of langs) {
      expect(t('safetyCheck', code)).toBeTruthy();
      expect(t('speakVerdict', code)).toBeTruthy();
      expect(getPhrase('language_switched', code)).toBeTruthy();
      expect(getPhrase('safe', code)).toBeTruthy();
      const pack = getVoicePackInfo(code);
      expect(pack.langCode).toBe(code);
      expect(pack.bcp47).toContain('-IN');
    }

    const switched = await switchVoicePack('ta', false);
    expect(switched.langCode).toBe('ta');
    expect(switched.bcp47).toBe('ta-IN');
    expect(document.documentElement.lang).toBe('ta');
  });

  it('renders VesselDeckSection as a 3D deck and spreads into grid on click', () => {
    const typedBoats = boats as unknown as BoatSpec[];
    const onSelect = vi.fn();

    act(() => {
      root.render(
        <VesselDeckSection
          boats={typedBoats}
          currentLanguage="en"
          onSelectBoat={onSelect}
        />
      );
    });

    // Deck mode shows Expand All button and bottom dock next/prev controls
    expect(container.textContent).toContain('Expand All');
    expect(container.textContent).toContain('1 / 8');

    const expandBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Expand All')
    );
    expect(expandBtn).toBeDefined();

    act(() => {
      expandBtn?.click();
    });

    // Spread mode shows Stack Deck button and all 8 boat cards
    expect(container.textContent).toContain('Stack Deck');
    expect(container.querySelectorAll('img').length).toBe(8);
  });
});
