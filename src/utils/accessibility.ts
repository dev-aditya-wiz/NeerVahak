/**
 * NeerVahak - Accessibility Utilities
 * Sunlight-readable, glove-friendly, low-literacy support
 */

// High contrast color variants for sunlight readability
export const sunlightColors = {
  background: {
    light: '#ffffff',
    dark: '#0b1020',
  },
  text: {
    light: '#000000',
    dark: '#ffffff',
  },
  primary: {
    light: '#075985',
    dark: '#7dd3fc',
  },
  success: {
    light: '#059669',
    dark: '#34d399',
  },
  warning: {
    light: '#d97706',
    dark: '#fbbf24',
  },
  danger: {
    light: '#dc2626',
    dark: '#f87171',
  },
  border: {
    light: '#374151',
    dark: '#64748b',
  },
};

// Large touch targets for wet, gloved hands
export const TOUCH_TARGETS = {
  minimum: 64, // px
  recommended: 72, // px
};

// Font sizes for readability
export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 48,
};

// Spacing utilities for glove-friendly UI
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
};

// Contrast ratio calculator (WCAG 2.1)
export function getContrastRatio(foreground: string, background: string): number {
  // Simplified luminance calculation
  const luminance = (color: string) => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const a = [r, g, b].map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  };

  const L1 = luminance(foreground);
  const L2 = luminance(background);

  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

// Check if colors meet WCAG AA standards
export function meetsContrastStandard(foreground: string, background: string, level: 'AA' | 'AAA' = 'AA'): boolean {
  const ratio = getContrastRatio(foreground, background);
  return level === 'AA' ? ratio >= 4.5 : ratio >= 7;
}

// Visual boat deck overlay for weight placement
export interface DeckZone {
  id: string;
  name: string;
  x: -1 | 0 | 1; // -1: port, 0: center, 1: starboard
  y: -1 | 0 | 1; // -1: fore, 0: mid, 1: aft
  label: string;
  icon: string;
}

export const DECK_ZONES: DeckZone[] = [
  { id: 'fore-port', name: 'Front Left', x: -1, y: -1, label: '', icon: 'fish' },
  { id: 'fore-center', name: 'Front Center', x: 0, y: -1, label: '', icon: 'fish' },
  { id: 'fore-starboard', name: 'Front Right', x: 1, y: -1, label: '', icon: 'fish' },
  { id: 'mid-port', name: 'Middle Left', x: -1, y: 0, label: '', icon: 'fish' },
  { id: 'mid-center', name: 'Middle Center', x: 0, y: 0, label: '', icon: 'fish' },
  { id: 'mid-starboard', name: 'Middle Right', x: 1, y: 0, label: '', icon: 'fish' },
  { id: 'aft-port', name: 'Back Left', x: -1, y: 1, label: '', icon: 'fish' },
  { id: 'aft-center', name: 'Back Center', x: 0, y: 1, label: '', icon: 'fish' },
  { id: 'aft-starboard', name: 'Back Right', x: 1, y: 1, label: '', icon: 'fish' },
];

// Action arrows for corrective guidance
export interface ActionArrow {
  direction: 'fore' | 'aft' | 'port' | 'starboard';
  message: string;
  icon: string;
}

export const getCorrectionArrows = (load: any): ActionArrow[] => {
  const arrows: ActionArrow[] = [];

  // Calculate imbalance
  let portWeight = 0, starboardWeight = 0;
  let foreWeight = 0, aftWeight = 0;

  load.items.forEach((item: any) => {
    if (item.position.y < 0) portWeight += item.totalWeight;
    if (item.position.y > 0) starboardWeight += item.totalWeight;
    if (item.position.x < 0) foreWeight += item.totalWeight;
    if (item.position.x > 0) aftWeight += item.totalWeight;
  });

  if (Math.abs(portWeight - starboardWeight) > 50) {
    if (portWeight > starboardWeight) {
      arrows.push({ direction: 'starboard', message: 'Move weight to starboard', icon: '↔️' });
    } else {
      arrows.push({ direction: 'port', message: 'Move weight to port', icon: '↔️' });
    }
  }

  return arrows;
};

// Simplified UI mode for illiterate users
export function isIliterateMode(enableLowLitMode: boolean = false): boolean {
  return enableLowLitMode || navigator.language.includes('ta') || navigator.language.includes('gu');
}

// Auto-detect optimal contrast mode
export function detectOptimalContrast(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const ambientBrightness = getAmbientBrightness();

  return ambientBrightness < 0.5 || prefersDark ? 'dark' : 'light';
}

// Mock ambient brightness detector (would use light sensor API in production)
function getAmbientBrightness(): number {
  // In production, would use ambient light sensor API
  // For now, return typical outdoor value
  return window.innerHeight > 0 ? 0.3 : 0.8;
}

// Vibration patterns for haptic feedback
export const VIBRATION_PATTERNS = {
  TAP: [25],
  SUCCESS: [40, 25, 40],
  WARNING: [120, 60, 120],
  DANGER: [300, 100, 300, 100, 300],
  ERROR: [400],
  CALIBRATION: [100, 100, 100, 100, 100],
};

// Trigger haptic feedback safely across browsers
export function triggerHaptic(pattern: keyof typeof VIBRATION_PATTERNS): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATION_PATTERNS[pattern]);
    }
  } catch {
    // Ignore devices or sandboxes that disallow vibration
  }
}

// Stop haptics
export function stopHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore errors
  }
}

// Full-screen alert styles
export function getAlertStyle(verdict: 'safe' | 'caution' | 'danger'): {
  bg: string;
  text: string;
  border: string;
  pulse: string;
} {
  switch (verdict) {
    case 'safe':
      return {
        bg: '#059669',
        text: 'white',
        border: '#047857',
        pulse: '0 0 8px #059669',
      };
    case 'caution':
      return {
        bg: '#d97706',
        text: 'white',
        border: '#d97706',
        pulse: '0 0 8px #d97706',
      };
    case 'danger':
      return {
        bg: '#dc2626',
        text: 'white',
        border: '#dc2626',
        pulse: '0 0 16px #dc2626, 0 0 24px #dc2626',
      };
  }
}

// Simulate sea roll for demo mode
export function simulateRoll(physics: any, canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let time = 0;
  const animate = () => {
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Water
    ctx.fillStyle = '#0077be';
    ctx.fillRect(0, height * 0.7, width, height * 0.3);

    // Boat heel based on GM
    const heelAngle = (physics.GM < 0.3 ? Math.sin(time) * 0.1 : 0);
    ctx.save();
    ctx.translate(width / 2, height * 0.65);
    ctx.rotate(heelAngle);

    // Hull
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.moveTo(-50, 0);
    ctx.lineTo(0, -40);
    ctx.lineTo(50, 0);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    time += 0.05;
    requestAnimationFrame(animate);
  };

  animate();
}