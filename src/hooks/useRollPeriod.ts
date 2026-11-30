/**
 * NeerVahak - Roll Period Sensor Hook
 * Uses DeviceOrientationEvent / Accelerometer API for real-time roll measurement
 * Implements band-pass filter, peak detection, and confidence scoring
 */

import { useState, useEffect, useRef, useCallback } from 'react';

export interface RollPeriodResult {
  period: number | null;       // seconds
  confidence: number;          // 0-1 based on peak consistency
  samples: number;             // number of cycles detected
  isMeasuring: boolean;
  peaks: number[];             // timestamps of detected peaks
  currentAngle: number;        // current roll angle in degrees
}

interface SensorReading {
  timestamp: number;
  angle: number;  // roll angle in degrees
}

const SAMPLE_RATE = 50; // Hz
const SAMPLE_INTERVAL = 1000 / SAMPLE_RATE;
const MIN_CYCLES = 3;
const CALIBRATION_DURATION = 30000; // 30 seconds
const BANDPASS_LOW = 0.1;  // Hz - minimum roll frequency (10s period)
const BANDPASS_HIGH = 1.0; // Hz - maximum roll frequency (1s period)

// Simple 2nd order Butterworth band-pass filter implementation
class BandPassFilter {
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  private b0!: number;
  private b1!: number;
  private b2!: number;
  private a1!: number;
  private a2!: number;

  constructor(sampleRate: number, lowFreq: number, highFreq: number) {
    // Simplified band-pass: cascade of high-pass and low-pass
    // For simplicity, we'll use a basic IIR band-pass approximation
    const omegaLow = 2 * Math.PI * lowFreq / sampleRate;
    const omegaHigh = 2 * Math.PI * highFreq / sampleRate;

    // Using a simple 2nd order band-pass
    const bw = omegaHigh - omegaLow;
    const center = (omegaLow + omegaHigh) / 2;
    const alpha = Math.sin(bw / 2) / Math.sin(center);

    this.b0 = alpha / 2;
    this.b1 = 0;
    this.b2 = -alpha / 2;
    this.a1 = -2 * Math.cos(center);
    this.a2 = 1 - alpha;
  }

  process(input: number): number {
    const output = this.b0 * input + this.b1 * this.x1 + this.b2 * this.x2
                 - this.a1 * this.y1 - this.a2 * this.y2;

    this.x2 = this.x1;
    this.x1 = input;
    this.y2 = this.y1;
    this.y1 = output;

    return output;
  }

  reset() {
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
  }
}

// Peak detection with minimum distance constraint
function detectPeaks(angles: number[], timestamps: number[], minDistanceMs = 1000): number[] {
  const peaks: number[] = [];
  let lastPeakTime = -Infinity;

  for (let i = 1; i < angles.length - 1; i++) {
    if (angles[i] > angles[i - 1] && angles[i] > angles[i + 1]) {
      const timeSinceLastPeak = timestamps[i] - lastPeakTime;
      if (timeSinceLastPeak >= minDistanceMs) {
        peaks.push(timestamps[i]);
        lastPeakTime = timestamps[i];
      }
    }
  }

  return peaks;
}

// Calculate period from peaks
function calculatePeriodFromPeaks(peaks: number[]): number | null {
  if (peaks.length < 2) return null;

  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  // Roll period is 2x the peak-to-peak interval (full cycle)
  const meanInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  return (meanInterval * 2) / 1000; // Convert to seconds
}

// Calculate confidence based on peak consistency
function calculateConfidence(peaks: number[]): number {
  if (peaks.length < 3) return 0;

  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);

  // Confidence = 1 - (coefficient of variation), clamped
  const cv = stdDev / mean;
  return Math.max(0, Math.min(1, 1 - cv));
}

export function useRollPeriod(
  isCalibrating: boolean = false,
  calibrationDuration: number = CALIBRATION_DURATION
): RollPeriodResult & {
  startCalibration: () => void;
  stopCalibration: () => void;
  calibrationProgress: number;
  timeRemaining: number;
} {
  const [result, setResult] = useState<RollPeriodResult>({
    period: null,
    confidence: 0,
    samples: 0,
    isMeasuring: false,
    peaks: [],
    currentAngle: 0,
  });

  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);

  const readingsRef = useRef<SensorReading[]>([]);
  const filterRef = useRef<BandPassFilter | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const calibrationStartRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const isActiveRef = useRef(false);

  // Initialize filter
  useEffect(() => {
    filterRef.current = new BandPassFilter(SAMPLE_RATE, BANDPASS_LOW, BANDPASS_HIGH);
  }, []);

  // Sensor reading handler
  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    if (!isActiveRef.current) return;

    const now = Date.now();
    if (now - lastSampleTimeRef.current < SAMPLE_INTERVAL) return;
    lastSampleTimeRef.current = now;

    // event.gamma = roll (left/right tilt) in degrees [-90, 90]
    // event.beta = pitch (forward/back tilt) in degrees [-180, 180]
    const rollAngle = event.gamma ?? 0;

    // Apply band-pass filter
    const filtered = filterRef.current?.process(rollAngle) ?? rollAngle;

    readingsRef.current.push({ timestamp: now, angle: filtered });

    // Keep only recent readings (last 60 seconds)
    const cutoff = now - 60000;
    readingsRef.current = readingsRef.current.filter(r => r.timestamp > cutoff);

    // Update current angle display
    setResult(prev => ({ ...prev, currentAngle: rollAngle }));

    // Detect peaks and calculate period
    if (readingsRef.current.length >= 10) {
      const angles = readingsRef.current.map(r => r.angle);
      const timestamps = readingsRef.current.map(r => r.timestamp);
      const peaks = detectPeaks(angles, timestamps);

      if (peaks.length >= 2) {
        const period = calculatePeriodFromPeaks(peaks);
        const confidence = calculateConfidence(peaks);

        setResult(prev => ({
          ...prev,
          period,
          confidence,
          samples: peaks.length - 1,
          peaks,
        }));
      }
    }
  }, []);

  // Accelerometer fallback
  const handleAccelerometer = useCallback((event: any) => {
    if (!isActiveRef.current) return;

    // Accelerometer gives m/s² in x, y, z
    // When phone is flat, z ≈ 9.81, x=y≈0
    // Roll = atan2(y, z) * 180/PI
    const { x, y, z } = event.reading ?? event;
    const rollAngle = Math.atan2(y, z) * (180 / Math.PI);

    // Create synthetic DeviceOrientationEvent
    handleOrientation({ gamma: rollAngle, beta: 0, alpha: 0 } as DeviceOrientationEvent);
  }, [handleOrientation]);

  const startCalibration = useCallback(() => {
    if (isActiveRef.current) return;

    // Check for Accelerometer API
    if ('Accelerometer' in window) {
      try {
        const accelerometer = new (window as any).Accelerometer({ frequency: SAMPLE_RATE });
        accelerometer.addEventListener('reading', handleAccelerometer);
        accelerometer.start();
        isActiveRef.current = true;
        (window as any).__neervahak_accelerometer = accelerometer;
      } catch (e) {
        console.warn('Accelerometer API failed, falling back to DeviceOrientation');
        fallbackToOrientation();
      }
    } else {
      fallbackToOrientation();
    }

    function fallbackToOrientation() {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        (DeviceOrientationEvent as any).requestPermission().then((permission: string) => {
          if (permission === 'granted') {
            window.addEventListener('deviceorientation', handleOrientation);
            isActiveRef.current = true;
          }
        });
      } else {
        window.addEventListener('deviceorientation', handleOrientation);
        isActiveRef.current = true;
      }
    }

    // Reset state
    readingsRef.current = [];
    filterRef.current?.reset();
    calibrationStartRef.current = Date.now();
    setResult(prev => ({ ...prev, isMeasuring: true }));
  }, [handleOrientation, handleAccelerometer]);

  const stopCalibration = useCallback(() => {
    isActiveRef.current = false;

    // Clean up accelerometer
    const accelerometer = (window as any).__neervahak_accelerometer;
    if (accelerometer) {
      accelerometer.removeEventListener('reading', handleAccelerometer);
      accelerometer.stop();
      (window as any).__neervahak_accelerometer = null;
    }

    // Clean up orientation
    window.removeEventListener('deviceorientation', handleOrientation);

    // Reset progress
    setCalibrationProgress(0);
    setTimeRemaining(0);

    // Compute final result
    if (readingsRef.current.length >= 10) {
      const angles = readingsRef.current.map(r => r.angle);
      const timestamps = readingsRef.current.map(r => r.timestamp);
      const peaks = detectPeaks(angles, timestamps);

      if (peaks.length >= 2) {
        const period = calculatePeriodFromPeaks(peaks);
        const confidence = calculateConfidence(peaks);

        setResult({
          period,
          confidence,
          samples: peaks.length - 1,
          isMeasuring: false,
          peaks,
          currentAngle: 0,
        });
      }
    }
  }, [handleOrientation, handleAccelerometer]);

  // Calibration progress timer
  useEffect(() => {
    if (!isCalibrating || !isActiveRef.current) return;

    const updateProgress = () => {
      const elapsed = Date.now() - calibrationStartRef.current;
      const progress = Math.min(1, elapsed / calibrationDuration);
      const remaining = Math.max(0, (calibrationDuration - elapsed) / 1000);

      setCalibrationProgress(progress);
      setTimeRemaining(Math.ceil(remaining));

      if (progress >= 1) {
        stopCalibration();
      } else {
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      }
    };

    animationFrameRef.current = requestAnimationFrame(updateProgress);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isCalibrating, calibrationDuration, stopCalibration]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCalibration();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [stopCalibration]);

  return {
    ...result,
    startCalibration,
    stopCalibration,
    calibrationProgress,
    timeRemaining,
  };
}