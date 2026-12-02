/**
 * NeerVahak - Water Animation Hook
 * Manages water animation state, battery/memory throttling, mobile adaptation, and reduced motion
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { RefObject } from 'react';

interface UseWaterAnimationOptions {
  autoPerformanceMode?: boolean;
  batteryCheckInterval?: number;
  memoryCheckInterval?: number;
  initialWaveSpeed?: number;
  initialFoamIntensity?: number;
}

export interface WaveConfig {
  waveHeight: number;
  waveSpeed: number;
  waveCount: number;
  foamIntensity: number;
  showReflection: boolean;
  dpr: number;
  meshSegments: number;
}

export interface WaterAnimationState {
  performanceMode: 'high' | 'medium' | 'low';
  isBatteryLow: boolean;
  isMemoryConstrained: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  waveComplexity: 'simple' | 'medium' | 'full';
  animationEnabled: boolean;
  supportsWebGL: boolean;
  waveConfig: WaveConfig;
  setWaveSpeed: (speed: number) => void;
  setFoamIntensity: (intensity: number) => void;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function useWaterAnimation(
  options: UseWaterAnimationOptions = {}
): WaterAnimationState {
  const {
    autoPerformanceMode = true,
    batteryCheckInterval = 30000,
    memoryCheckInterval = 15000,
    initialWaveSpeed = 0.6,
    initialFoamIntensity = 0.5,
  } = options;

  const [isBatteryLow, setIsBatteryLow] = useState(false);
  const [isMemoryConstrained, setIsMemoryConstrained] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 768px)').matches
      : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [customWaveSpeed, setCustomWaveSpeed] = useState<number | null>(null);
  const [foamIntensity, setFoamIntensity] = useState(initialFoamIntensity);
  const [supportsWebGL] = useState(() => detectWebGLSupport());

  const checkPerformance = useCallback(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      const nav = navigator as Navigator & {
        getBattery?: () => Promise<{ level: number; charging?: boolean }>;
      };
      nav
        .getBattery?.()
        .then((battery) => {
          setIsBatteryLow(battery.level < 0.2 && !battery.charging);
        })
        .catch(() => {});
    }

    if (typeof performance !== 'undefined' && 'memory' in performance) {
      try {
        const mem = (performance as Performance & {
          memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
        }).memory;
        if (mem && mem.jsHeapSizeLimit > 0) {
          setIsMemoryConstrained(mem.usedJSHeapSize / mem.jsHeapSizeLimit > 0.8);
        }
      } catch {
        // Memory API unavailable
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 768px)');

    const onMotionChange = () => setPrefersReducedMotion(motionQuery.matches);
    const onMobileChange = () => setIsMobile(mobileQuery.matches);

    onMotionChange();
    onMobileChange();

    motionQuery.addEventListener('change', onMotionChange);
    mobileQuery.addEventListener('change', onMobileChange);

    return () => {
      motionQuery.removeEventListener('change', onMotionChange);
      mobileQuery.removeEventListener('change', onMobileChange);
    };
  }, []);

  useEffect(() => {
    if (!autoPerformanceMode) return;

    const initialTimer = setTimeout(checkPerformance, 0);
    const batteryTimer =
      batteryCheckInterval > 0 ? setInterval(checkPerformance, batteryCheckInterval) : null;
    const memoryTimer =
      memoryCheckInterval > 0 ? setInterval(checkPerformance, memoryCheckInterval) : null;

    return () => {
      clearTimeout(initialTimer);
      if (batteryTimer) clearInterval(batteryTimer);
      if (memoryTimer) clearInterval(memoryTimer);
    };
  }, [autoPerformanceMode, batteryCheckInterval, memoryCheckInterval, checkPerformance]);

  const performanceMode: 'high' | 'medium' | 'low' = useMemo(() => {
    if (prefersReducedMotion || isBatteryLow || isMemoryConstrained || !supportsWebGL) {
      return 'low';
    }
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4;
    if (isMobile || cores <= 4) {
      return 'medium';
    }
    return 'high';
  }, [prefersReducedMotion, isBatteryLow, isMemoryConstrained, supportsWebGL, isMobile]);

  const animationEnabled = !prefersReducedMotion;

  const waveComplexity: 'simple' | 'medium' | 'full' = useMemo(() => {
    if (performanceMode === 'low' || !animationEnabled) return 'simple';
    if (performanceMode === 'medium') return 'medium';
    return 'full';
  }, [performanceMode, animationEnabled]);

  const waveConfig = useMemo((): WaveConfig => {
    const baseSpeed = customWaveSpeed ?? initialWaveSpeed;
    const baseHeight = 28;
    const baseCount = {
      simple: 2,
      medium: 3,
      full: 5,
    }[waveComplexity];

    let speed = baseSpeed;
    let height = baseHeight;
    let dpr = 1.5;
    let meshSegments = 64;

    if (performanceMode === 'low') {
      speed *= 0.5;
      height *= 0.65;
      dpr = 1;
      meshSegments = 24;
    } else if (performanceMode === 'medium') {
      speed *= 0.8;
      height *= 0.85;
      dpr = Math.min(1.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      meshSegments = 40;
    } else {
      dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
      meshSegments = 72;
    }

    return {
      waveHeight: height,
      waveSpeed: animationEnabled ? speed : 0,
      waveCount: baseCount,
      foamIntensity: Math.min(1, Math.max(0, foamIntensity)),
      showReflection: performanceMode === 'high' && animationEnabled,
      dpr,
      meshSegments,
    };
  }, [
    customWaveSpeed,
    initialWaveSpeed,
    waveComplexity,
    performanceMode,
    animationEnabled,
    foamIntensity,
  ]);

  return {
    performanceMode,
    isBatteryLow,
    isMemoryConstrained,
    isMobile,
    prefersReducedMotion,
    waveComplexity,
    animationEnabled,
    supportsWebGL,
    waveConfig,
    setWaveSpeed: setCustomWaveSpeed,
    setFoamIntensity,
  };
}

export interface RipplePoint {
  id: number;
  x: number;
  y: number;
  createdAt: number;
}

/**
 * Hook for water ripple effects on user interaction (CSS-animated, zero rAF churn)
 */
export function useRippleEffect(durationMs = 650) {
  const [ripples, setRipples] = useState<RipplePoint[]>([]);
  const rippleId = useRef(0);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const addRipple = useCallback(
    (x: number, y: number) => {
      const id = rippleId.current++;
      setRipples((prev) => [...prev.slice(-5), { id, x, y, createdAt: Date.now() }]);

      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, durationMs);
      timersRef.current.add(timer);
    },
    [durationMs]
  );

  return { ripples, addRipple };
}

/**
 * Hook for detecting device orientation with smoothing
 */
export function useDeviceOrientation(dampener = 0.12) {
  const [rotation, setRotation] = useState({ alpha: 0, beta: 0, gamma: 0 });
  const isAvailable =
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

  useEffect(() => {
    if (!isAvailable) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      setRotation((prev) => ({
        alpha: (event.alpha ?? 0) * dampener + prev.alpha * (1 - dampener),
        beta: (event.beta ?? 0) * dampener + prev.beta * (1 - dampener),
        gamma: (event.gamma ?? 0) * dampener + prev.gamma * (1 - dampener),
      }));
    };

    window.addEventListener('deviceorientation', handleOrientation);

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [dampener, isAvailable]);

  return { rotation, isAvailable };
}

/**
 * Hook for smooth scrolling with water resistance feel
 */
export function useFluidScroll(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.style.scrollBehavior = 'smooth';
  }, [containerRef]);
}
