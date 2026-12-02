/**
 * NeerVahak - Smooth Scroll Provider
 * Using Lenis for buttery smooth scrolling
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Lenis from 'lenis';

interface SmoothScrollProviderProps {
  children: ReactNode;
  smoothWheel?: boolean;
  lerp?: number;
  duration?: number;
  easing?: (t: number) => number;
}

export function SmoothScrollProvider({
  children,
  smoothWheel = true,
  lerp = 0.08,
  duration = 1.2,
  easing = (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
}: SmoothScrollProviderProps): ReactNode {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    lenisRef.current = new Lenis({
      smoothWheel,
      lerp,
      duration,
      easing,
      touchMultiplier: 2,
      wheelMultiplier: 1,
      infinite: false,
    });

    function raf(time: number) {
      lenisRef.current?.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenisRef.current?.destroy();
    };
  }, [smoothWheel, lerp, duration, easing]);

  return <>{children}</>;
}

// Hook for scrolling to elements
export function useScrollTo() {
  const scrollTo = (target: string | HTMLElement, options?: { offset?: number; duration?: number }) => {
    const element = typeof target === 'string' ? document.querySelector(target) : target;
    if (!element) return;

    const lenis = (window as any).lenis;
    if (lenis) {
      lenis.scrollTo(element, {
        offset: options?.offset ?? 0,
        duration: options?.duration ?? 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    } else {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return { scrollTo };
}

// Scroll-triggered animations
export function useScrollReveal(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin: '50px' }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}
