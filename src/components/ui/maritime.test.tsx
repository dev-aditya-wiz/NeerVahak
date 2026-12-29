/**
 * Focused UI tests for the Sunlight-First Maritime Design System primitives.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

import {
  AppShell,
  ENGINEER_MODE_KEY,
  SurfaceCard,
  ActionButton,
  StabilityGauge,
  DottedWaveBackground,
  VoiceOnboardingGuide,
  HIDE_VOICE_GUIDE_KEY,
  shouldAutoOpenVoiceGuide,
  BoatLoadingSkeleton,
  ResilientBoatImage,
  VoiceActionBar,
} from '../index';
import { Check, USUAL_LOAD_KEY } from '../../pages/Check';
import { calculatePhysics, generateActionAdvice } from '../../engine/physics';
import { boats } from '../../data/boats.json';
import type { BoatSpec, LoadState } from '../../engine/types';
import { t } from '../../i18n/translations';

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
    expect(meter?.textContent).toContain('✓');
    expect(meter?.textContent).toContain('⚠');
    expect(meter?.textContent).toContain('✕');
  });

  it('BoatLoadingSkeleton renders localized loading vessel status and SVG silhouette', () => {
    act(() => {
      root.render(<BoatLoadingSkeleton currentLanguage="ta" />);
    });
    const status = container.querySelector('[role="status"]');
    expect(status).not.toBeNull();
    expect(status?.textContent).toContain('படகு ஏற்றப்படுகிறது…');
    expect(status?.querySelector('svg')).not.toBeNull();
  });

  it('ResilientBoatImage displays retry fallback on image error and retries on click', () => {
    act(() => {
      root.render(
        <ResilientBoatImage src="/boats/missing.webp" alt="Test Boat" currentLanguage="en" />
      );
    });
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    act(() => {
      img.dispatchEvent(new Event('error'));
    });
    expect(container.textContent).toContain("Couldn't load boat");
    const retryBtn = container.querySelector('button') as HTMLButtonElement;
    expect(retryBtn).not.toBeNull();
    expect(retryBtn.className).toContain('min-h-[44px]');
    act(() => {
      retryBtn.click();
    });
    const retriedImg = container.querySelector('img') as HTMLImageElement;
    expect(retriedImg?.getAttribute('src')).toContain('retry=1');
  });

  it('VoiceActionBar renders large mic button with aria-live feedback and fallback command', () => {
    const onCommand = vi.fn();
    act(() => {
      root.render(
        <VoiceActionBar currentLanguage="ta" onCommand={onCommand} fallbackText="Test guide" />
      );
    });
    const micBtn = container.querySelector('button') as HTMLButtonElement;
    expect(micBtn).not.toBeNull();
    expect(micBtn.className).toContain('min-h-[60px]');
    expect(micBtn.textContent).toContain('தட்டிப் பேசவும்');
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull();
    act(() => {
      micBtn.click();
    });
    expect(onCommand).toHaveBeenCalledWith('speak_result');
  });

  it('AppShell toggles Abyssal Night (default) and Daylight Harbor mode and keeps disclaimer visible', () => {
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

    // Abyssal Night (.dark) is default, Fisherman Mode is default (simple notice, no More menu)
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(container.textContent).toContain('Safety guide only');
    expect(container.textContent).toContain('Dashboard Content');

    // Only one theme toggle button exists in the header (no duplicate Sun Mode button)
    const themeToggleButtons = container.querySelectorAll('[data-testid="theme-toggle"]');
    expect(themeToggleButtons.length).toBe(1);
    expect(container.querySelector('button[aria-label="Toggle Daylight Harbor Mode"]')).toBeNull();

    // Toggle Engineer / Judge Mode ON shows Decision-Support Aid disclaimer
    const engineerToggle = container.querySelector(
      '[data-testid="engineer-mode-toggle"]'
    ) as HTMLButtonElement | null;
    expect(engineerToggle).not.toBeNull();
    expect(engineerToggle?.getAttribute('aria-pressed')).toBe('false');
    act(() => {
      engineerToggle?.click();
    });
    expect(engineerToggle?.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem(ENGINEER_MODE_KEY)).toBe('true');
    expect(container.textContent).toContain('Decision-Support Aid');

    // Toggle to Daylight Harbor (Light mode)
    const daylightBtn = container.querySelector(
      'button[aria-label="Switch to Daylight Mode"]'
    ) as HTMLButtonElement | null;
    expect(daylightBtn).not.toBeNull();
    act(() => {
      daylightBtn?.click();
    });

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('neervahak_theme')).toBe('daylight');

    // Toggle back to Abyssal Night mode
    const nightBtn = container.querySelector(
      'button[aria-label="Switch to Night/Dawn Mode"]'
    ) as HTMLButtonElement | null;
    expect(nightBtn).not.toBeNull();
    act(() => {
      nightBtn?.click();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('neervahak_theme')).toBe('night');
  });

  it('AppShell hides More in Fisherman Mode and opens More sheet when Engineer Mode is toggled ON', () => {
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

    // Fisherman Mode (default): ONLY 3 nav items, no More button
    const fishermanButtons = Array.from(
      container.querySelectorAll('nav[aria-label="Mobile Bottom Navigation"] button')
    ).map((b) => b.textContent?.trim());
    expect(fishermanButtons).toEqual(['Home', 'Check', 'Boats']);

    // Enable Engineer / Judge Mode via footer toggle pill
    const engineerToggle = container.querySelector(
      '[data-testid="engineer-mode-toggle"]'
    ) as HTMLButtonElement | null;
    expect(engineerToggle).not.toBeNull();
    act(() => {
      engineerToggle?.click();
    });

    const moreBtn = Array.from(
      container.querySelectorAll('nav[aria-label="Mobile Bottom Navigation"] button')
    ).find((b) => b.textContent?.includes('More')) as HTMLButtonElement | undefined;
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

  it('AppShell mounts WaterPhotoBackground (/ppt-background.webp) and Guide button', () => {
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

    const bgImg = container.querySelector('img[src="/ppt-background.webp"]');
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

    // Simplified mobile bottom nav in Fisherman Mode: Home, Safety Check, Boats (3 buttons total)
    const mobileButtons = Array.from(
      container.querySelectorAll('nav[aria-label="Mobile Bottom Navigation"] button')
    ).map((b) => b.textContent?.trim());
    expect(mobileButtons).toEqual(['Home', 'Check', 'Boats']);
  });

  it('Check hides technical jargon in Fisherman Mode, supports 56px +/- & usual load, and reveals accordion in Engineer Mode', () => {
    const sampleBoat = (boats as unknown as BoatSpec[])[0];
    const emptyLoad: LoadState = {
      items: [],
      totalWeight: 0,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
      freeSurfaceOptions: { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 },
    };
    const physics = calculatePhysics(sampleBoat, emptyLoad);
    const onLoadChange = vi.fn();

    act(() => {
      root.render(
        <Check
          currentLanguage="en"
          onBack={vi.fn()}
          boat={sampleBoat}
          load={emptyLoad}
          physics={physics}
          showCalibration={false}
          calibrationComplete={false}
          onCalibrationStart={vi.fn()}
          onCalibrationStop={vi.fn()}
          showDemoMode={vi.fn()}
          onLoadChange={onLoadChange}
          showCalibratePage={vi.fn()}
          engineerMode={false}
        />
      );
    });

    const text = container.textContent ?? '';
    expect(text).toContain('People on Boat');
    expect(text).toContain('Fish Crates / Buckets');
    expect(text).toContain('Ice / Water Boxes');
    expect(text).toContain('Water in Boat Bottom');
    expect(text).toContain('Dry');
    expect(text).toContain('Little');
    expect(text).toContain('Medium');
    expect(text).toContain('High');
    expect(text).toContain('Left Side');
    expect(text).toContain('Middle (Best)');
    expect(text).toContain('Right Side');
    expect(text).toContain('Save My Normal Load');
    expect(text).toContain('Load Saved');
    expect(text).toContain('Check Rocking with Phone (Optional)');
    expect(text).toContain('Hear Result');
    expect(text).toContain('Share Safety Check');

    // Zero naval jargon in Fisherman Mode
    expect(text).not.toContain('Wolfson');
    expect(text).not.toContain('HsAmber');
    expect(text).not.toContain('PORT');
    expect(text).not.toContain('STBD');
    expect(text).not.toContain('Freeboard cm');
    expect(container.querySelector('[data-testid="engineer-tech-details"]')).toBeNull();

    // 44px mobile / 52px sm+ touch buttons for primary +/- rows
    const increasePeopleBtn = container.querySelector(
      'button[aria-label="Increase People on Boat"]'
    ) as HTMLButtonElement | null;
    expect(increasePeopleBtn).not.toBeNull();
    expect(increasePeopleBtn?.className).toContain('min-h-[44px]');
    expect(increasePeopleBtn?.className).toContain('min-w-[44px]');
    expect(increasePeopleBtn?.className).toContain('sm:min-h-[52px]');
    expect(increasePeopleBtn?.className).toContain('sm:min-w-[52px]');

    // Water level "Little" maps cleanly to 5 cm bilgeWaterDepthCm
    const littleWaterBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Little'
    ) as HTMLButtonElement | undefined;
    expect(littleWaterBtn).toBeDefined();
    act(() => {
      littleWaterBtn?.click();
    });
    expect(onLoadChange).toHaveBeenCalledWith(
      expect.objectContaining({
        freeSurfaceOptions: expect.objectContaining({ bilgeWaterDepthCm: 5 }),
      })
    );

    // Save My Normal Load writes neervahak_usual_load
    const saveUsualBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Save My Normal Load')
    ) as HTMLButtonElement | undefined;
    act(() => {
      saveUsualBtn?.click();
    });
    expect(localStorage.getItem(USUAL_LOAD_KEY)).not.toBeNull();

    // Engineer Mode reveals Technical Details accordion
    act(() => {
      root.render(
        <Check
          currentLanguage="en"
          onBack={vi.fn()}
          boat={sampleBoat}
          load={emptyLoad}
          physics={physics}
          showCalibration={false}
          calibrationComplete={false}
          onCalibrationStart={vi.fn()}
          onCalibrationStop={vi.fn()}
          showDemoMode={vi.fn()}
          onLoadChange={onLoadChange}
          showCalibratePage={vi.fn()}
          engineerMode
        />
      );
    });
    expect(container.querySelector('[data-testid="engineer-tech-details"]')).not.toBeNull();
  });

  it('localizes plain-language Fisherman Mode tips across all 7 languages with zero leftover English', () => {
    const sampleBoat = (boats as unknown as BoatSpec[])[0];
    const wetHeavyLoad: LoadState = {
      items: [
        {
          id: 'catch_test',
          type: 'catch',
          name: 'Fish',
          count: 40,
          weightPerUnit: 15,
          totalWeight: 600,
          position: { x: 0, y: 0.7, z: 0.6 },
        },
      ],
      totalWeight: 600,
      totalCatchWeight: 600,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
      freeSurfaceOptions: { looseCatchOnDeck: false, bilgeWaterDepthCm: 15 },
    };
    const physics = calculatePhysics(sampleBoat, wetHeavyLoad);
    const langs = ['en', 'hi', 'ta', 'ml', 'gu', 'bn', 'or'] as const;
    const enTips = generateActionAdvice(wetHeavyLoad, physics, 'en');
    expect(enTips.length).toBeGreaterThan(0);
    expect(enTips.length).toBeLessThanOrEqual(2);

    for (const lang of langs) {
      const tips = generateActionAdvice(wetHeavyLoad, physics, lang);
      expect(tips.length).toBeGreaterThan(0);
      expect(tips.length).toBeLessThanOrEqual(2);
      if (lang !== 'en') {
        expect(tips[0]).not.toBe(enTips[0]);
      }
      // Every new Fisherman Mode key must be translated (no English fallback for non-en)
      for (const key of [
        'navSafetyCheck',
        'peopleOnBoat',
        'fishCratesBuckets',
        'iceWaterBoxes',
        'waterInBoatBottom',
        'waterLevelDry',
        'waterLevelLittle',
        'waterLevelMedium',
        'waterLevelHigh',
        'leftSide',
        'middleBest',
        'rightSide',
        'saveNormalLoad',
        'loadSaved',
        'hearResult',
        'shareSafetyCheck',
        'engineerMode',
        'customGearWeight',
        'weightPerItem',
        'totalEstimatedWeight',
        'useLivePhoneSensor',
        'liveSensorActive',
        'calculatedPreview',
        'tiltLabel',
      ]) {
        const val = t(key, lang);
        expect(val).toBeTruthy();
        if (lang !== 'en') {
          expect(val).not.toBe(t(key, 'en'));
        }
      }
    }
  });

  it('Check supports customizable unit weights, custom gear weight, LiveBoatSensorVisual, and mobile sticky pill', () => {
    const sampleBoat = (boats as unknown as BoatSpec[])[1]; // dugout_canoe
    const onePersonLoad: LoadState = {
      items: [
        {
          id: 'crew_1',
          type: 'crew',
          name: 'People on Boat',
          count: 1,
          weightPerUnit: 70,
          totalWeight: 70,
          position: { x: 0, y: 0, z: 0 },
        },
      ],
      totalWeight: 70,
      totalCatchWeight: 0,
      totalCrewWeight: 70,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
      freeSurfaceOptions: { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 },
    };
    const physics = calculatePhysics(sampleBoat, onePersonLoad);
    const onLoadChange = vi.fn();

    act(() => {
      root.render(
        <Check
          currentLanguage="en"
          onBack={vi.fn()}
          boat={sampleBoat}
          load={onePersonLoad}
          physics={physics}
          showCalibration={false}
          calibrationComplete={false}
          onCalibrationStart={vi.fn()}
          onCalibrationStop={vi.fn()}
          showDemoMode={vi.fn()}
          onLoadChange={onLoadChange}
          showCalibratePage={vi.fn()}
          engineerMode={false}
        />
      );
    });

    // LiveBoatSensorVisual & mobile sticky verdict pill present
    expect(container.querySelector('[data-testid="live-boat-sensor-visual"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="mobile-sticky-verdict-pill"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="total-weight-badge"]')?.textContent).toContain('70 kg');
    expect(container.textContent).toContain('Calculated Preview');
    expect(container.textContent).toContain('Use Live Phone Sensor');

    // Selecting 85 kg preset for People updates existing crew item weight immediately
    const preset85 = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === '85 kg'
    ) as HTMLButtonElement | undefined;
    expect(preset85).toBeDefined();
    act(() => {
      preset85?.click();
    });
    expect(onLoadChange).toHaveBeenCalledWith(
      expect.objectContaining({
        totalWeight: 85,
        totalCrewWeight: 85,
      })
    );

    // Clicking +10 on Custom Gear / Weight adds a custom item of 10 kg
    const addCustomBtn = container.querySelector(
      'button[aria-label="Increase Custom Gear / Weight"]'
    ) as HTMLButtonElement | null;
    expect(addCustomBtn).not.toBeNull();
    act(() => {
      addCustomBtn?.click();
    });
    expect(onLoadChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        totalWeight: 80,
        items: expect.arrayContaining([
          expect.objectContaining({ type: 'custom', totalWeight: 10 }),
        ]),
      })
    );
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
