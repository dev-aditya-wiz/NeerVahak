/**
 * Focused UI tests for the Sunlight-First Maritime Design System primitives.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import { AppShell, SurfaceCard, ActionButton, StabilityGauge } from '../index';

describe('Maritime Safety Instrument UI Primitives', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('renders SurfaceCard with header, border, and keyboard click handling', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <SurfaceCard title="Vessel Status" subtitle="Open Craft" interactive onClick={onClick}>
          <p>Ready for check</p>
        </SurfaceCard>
      );
    });

    const card = container.querySelector('[role="button"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Vessel Status');
    expect(card?.textContent).toContain('Ready for check');

    act(() => {
      card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders ActionButton with touch-friendly min height', () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <ActionButton variant="primary" size="lg" onClick={onClick}>
          Start Stability Check
        </ActionButton>
      );
    });

    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    expect(btn?.className).toContain('min-h-[56px]');
    act(() => {
      btn?.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders StabilityGauge with meter semantics, GM, and Roll Period', () => {
    act(() => {
      root.render(
        <StabilityGauge
          gm={0.52}
          rollPeriod={3.45}
          cautionThreshold={0.2}
          safeThreshold={0.45}
          verdict="safe"
        />
      );
    });

    const meter = container.querySelector('[role="meter"]');
    expect(meter).not.toBeNull();
    expect(meter?.getAttribute('aria-valuenow')).toBe('0.52');
    expect(meter?.textContent).toContain('0.52');
    expect(meter?.textContent).toContain('3.45 s');
    expect(meter?.textContent).toContain('SAFE');
  });

  it('AppShell toggles Daylight (default) and Night/Dawn mode and keeps disclaimer visible', () => {
    const onNavigate = vi.fn();
    const onLanguageChange = vi.fn();

    act(() => {
      root.render(
        <AppShell
          currentRoute="home"
          onNavigate={onNavigate}
          currentLanguage="en"
          onLanguageChange={onLanguageChange}
          selectedBoatName="Kattumaram"
        >
          <div>Dashboard Content</div>
        </AppShell>
      );
    });

    // Daylight is default
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(container.textContent).toContain('Decision-Support Aid');
    expect(container.textContent).toContain('Dashboard Content');

    // Toggle to Night mode
    const themeBtn = container.querySelector(
      'button[aria-label="Switch to Night/Dawn Mode"]'
    ) as HTMLButtonElement | null;
    expect(themeBtn).not.toBeNull();
    act(() => {
      themeBtn?.click();
    });

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('neervahak_theme')).toBe('night');

    // Toggle back to Daylight mode
    const daylightBtn = container.querySelector(
      'button[aria-label="Switch to Daylight Mode"]'
    ) as HTMLButtonElement | null;
    expect(daylightBtn).not.toBeNull();
    act(() => {
      daylightBtn?.click();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('AppShell opens More sheet on mobile and navigates to secondary routes', () => {
    const onNavigate = vi.fn();
    act(() => {
      root.render(
        <AppShell
          currentRoute="home"
          onNavigate={onNavigate}
          currentLanguage="en"
          onLanguageChange={vi.fn()}
        >
          <div>Home</div>
        </AppShell>
      );
    });

    const moreBtn = Array.from(container.querySelectorAll('nav[aria-label="Mobile Bottom Navigation"] button')).find(
      (b) => b.textContent?.includes('More')
    ) as HTMLButtonElement | undefined;
    expect(moreBtn).toBeDefined();
    act(() => {
      moreBtn?.click();
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const hullStudioBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Hull Studio')
    ) as HTMLButtonElement | undefined;
    expect(hullStudioBtn).toBeDefined();
    act(() => {
      hullStudioBtn?.click();
    });

    expect(onNavigate).toHaveBeenCalledWith('studio');
  });
});
