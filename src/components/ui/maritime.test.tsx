/**
 * Focused UI tests for the Sunlight-First Maritime Design System primitives.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import {
  AppShell,
  SurfaceCard,
  ActionButton,
  StabilityGauge,
  DottedWaveBackground,
  VoiceOnboardingGuide,
  HIDE_VOICE_GUIDE_KEY,
  shouldAutoOpenVoiceGuide,
} from '../index';

describe('Maritime Safety Instrument UI Primitives', () => {
  let container: HTMLDivElement;
  let root: Root;

  let origMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    window.matchMedia = origMatchMedia;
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

  it('AppShell mounts WaterPhotoBackground (/ppt-background.png) and Guide button', () => {
    const onOpenGuide = vi.fn();
    act(() => {
      root.render(
        <AppShell
          currentRoute="home"
          onNavigate={vi.fn()}
          currentLanguage="en"
          onLanguageChange={vi.fn()}
          onOpenGuide={onOpenGuide}
        >
          <div>Main Content</div>
        </AppShell>
      );
    });

    const bgImg = container.querySelector('img[src="/ppt-background.png"]');
    expect(bgImg).not.toBeNull();
    expect(container.querySelector('.relative.z-10')?.textContent).toContain('Main Content');

    // Top bar Guide / Steps button
    const guideBtn = container.querySelector(
      'button[aria-label="Open Guide / Steps"]'
    ) as HTMLButtonElement | null;
    expect(guideBtn).not.toBeNull();
    act(() => {
      guideBtn?.click();
    });
    expect(onOpenGuide).toHaveBeenCalledTimes(1);

    // Simplified mobile bottom nav: Home, Check, Boats, More (4 buttons total)
    const mobileButtons = Array.from(
      container.querySelectorAll('nav[aria-label="Mobile Bottom Navigation"] button')
    ).map((b) => b.textContent?.trim());
    expect(mobileButtons).toEqual(['Home', 'Check', 'Boats', 'More']);
  });

  it('VoiceOnboardingGuide shows all 7 languages, steps, mute, skip, and persists hide key', () => {
    const cancelSpy = vi.spyOn(window.speechSynthesis, 'cancel').mockImplementation(() => {});
    const speakSpy = vi.spyOn(window.speechSynthesis, 'speak').mockImplementation(() => {});
    const origUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;

    (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = function (
      this: { text: string },
      text: string
    ) {
      this.text = text;
    };

    try {
      expect(shouldAutoOpenVoiceGuide()).toBe(true);

      const onClose = vi.fn();
      const onLanguageChange = vi.fn();

      act(() => {
        root.render(
          <VoiceOnboardingGuide
            open
            currentLanguage="en"
            onLanguageChange={onLanguageChange}
            onClose={onClose}
          />
        );
      });

      const dialog = document.body.querySelector('[data-testid="voice-onboarding-guide"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.textContent).toContain('Choose Your Boat');

      // All 7 native language pills rendered
      for (const label of ['English', 'हिन्दी', 'தமிழ்', 'മലയാളം', 'ગુજરાતી', 'বাংলা', 'ଓଡ଼ିଆ']) {
        expect(dialog?.textContent).toContain(label);
      }

      // Clicking Hindi triggers language change without separate announcement
      const hiBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('हिन्दी')
      ) as HTMLButtonElement | undefined;
      expect(hiBtn).toBeDefined();
      act(() => {
        hiBtn?.click();
      });
      expect(onLanguageChange).toHaveBeenCalledWith('hi', false);

      // Next Step advances to Step 2
      const nextBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Next Step')
      ) as HTMLButtonElement | undefined;
      act(() => {
        nextBtn?.click();
      });
      expect(dialog?.textContent).toContain('Add Weight');

      // Stop Voice / Mute silences audio without closing
      const muteBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Stop Voice')
      ) as HTMLButtonElement | undefined;
      expect(muteBtn).toBeDefined();
      cancelSpy.mockClear();
      act(() => {
        muteBtn?.click();
      });
      expect(cancelSpy).toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();

      // Skip closes guide without setting HIDE_VOICE_GUIDE_KEY
      const skipBtn = Array.from(dialog!.querySelectorAll('button')).find((b) =>
        b.textContent?.trim() === 'Skip'
      ) as HTMLButtonElement | undefined;
      act(() => {
        skipBtn?.click();
      });
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem(HIDE_VOICE_GUIDE_KEY)).toBeNull();
      expect(shouldAutoOpenVoiceGuide()).toBe(true);

      // Checking "Don't show on startup" sets HIDE_VOICE_GUIDE_KEY and closes
      onClose.mockClear();
      const checkbox = dialog!.querySelector('input[type="checkbox"]') as HTMLInputElement;
      expect(checkbox).not.toBeNull();
      act(() => {
        checkbox.click();
      });
      expect(localStorage.getItem(HIDE_VOICE_GUIDE_KEY)).toBe('true');
      expect(shouldAutoOpenVoiceGuide()).toBe(false);
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      cancelSpy.mockRestore();
      speakSpy.mockRestore();
      if (origUtterance === undefined) {
        delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
      } else {
        (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = origUtterance;
      }
    }
  });

  it('DottedWaveBackground scales canvas for DPI, syncs with html.dark, pauses when hidden, and respects reduced motion', () => {
    const fills: string[] = [];
    const mockCtx = {
      clearRect: vi.fn(),
      setTransform: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      set fillStyle(v: string) {
        fills.push(v);
      },
      get fillStyle() {
        return fills[fills.length - 1] ?? '';
      },
    } as unknown as CanvasRenderingContext2D;

    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation(() => 42);
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const origDpr = window.devicePixelRatio;
    const origMatchMedia = window.matchMedia;
    const origHidden = Object.getOwnPropertyDescriptor(document, 'hidden');

    Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true });
    let reducedMotion = false;
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: reducedMotion,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });

    try {
      act(() => {
        root.render(<DottedWaveBackground />);
      });

      const canvas = container.querySelector('canvas') as HTMLCanvasElement;
      expect(canvas).not.toBeNull();
      expect(canvas.width).toBe(window.innerWidth * 2);
      expect(mockCtx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
      expect(rafSpy).toHaveBeenCalled();

      // Light mode uses deep slate-blue rgba(30, 58, 95, ...) with max opacity 0.35
      expect(fills.some((c) => c.startsWith('rgba(30, 58, 95,'))).toBe(true);
      const maxLightAlpha = Math.max(
        ...fills
          .filter((c) => c.startsWith('rgba(30, 58, 95,'))
          .map((c) => parseFloat(c.split(',')[3]))
      );
      expect(maxLightAlpha).toBeLessThanOrEqual(0.35);

      // Pause when document.hidden becomes true
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(cancelRafSpy).toHaveBeenCalledWith(42);

      // Dark mode sync via theme prop uses sky-blue/white dots with max opacity 0.50
      fills.length = 0;
      reducedMotion = true;
      rafSpy.mockClear();
      act(() => {
        root.render(<DottedWaveBackground theme="dark" />);
      });
      expect(rafSpy).not.toHaveBeenCalled();
      expect(fills.some((c) => c.startsWith('rgba(') && !c.startsWith('rgba(30, 58, 95,'))).toBe(
        true
      );
      const maxDarkAlpha = Math.max(
        ...fills.map((c) => parseFloat(c.split(',')[3]))
      );
      expect(maxDarkAlpha).toBeLessThanOrEqual(0.5);
    } finally {
      getContextSpy.mockRestore();
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
      Object.defineProperty(window, 'devicePixelRatio', { value: origDpr, configurable: true });
      window.matchMedia = origMatchMedia;
      if (origHidden) {
        Object.defineProperty(document, 'hidden', origHidden);
      } else {
        delete (document as unknown as Record<string, unknown>).hidden;
      }
    }
  });
});
