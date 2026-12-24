/**
 * NeerVahak - Roll Period Sensor Hook
 * Uses DeviceOrientationEvent / DeviceMotionEvent / Accelerometer API for 50 Hz roll & pitch capture.
 * Includes async error fallback, iOS permission handling, sensor-absence detection,
 * realistic 50 Hz sea-roll simulation mode for desktop/demo testing,
 * stable band-pass filtering, peak detection, offline Radix-2 FFT,
 * parametric roll risk detection, and CSV export.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { analyzeRollAndPitchSpectrum } from '../engine/fft';

export interface RollSessionSample {
  timestamp: number;
  rawRollDeg: number;
  filteredRollDeg: number;
  pitchDeg: number;
  filteredPitchDeg?: number;
}

export type SensorStatus =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'no-sensor'
  | 'denied'
  | 'simulated';

export interface RollPeriodResult {
  period: number | null;             // seconds (dominant roll period T_roll)
  pitchPeriod: number | null;        // seconds (dominant pitch period T_pitch)
  confidence: number;                // 0-1 combined confidence
  spectralConfidence: number;        // 0-1 FFT peak-to-noise confidence
  samples: number;                   // number of roll cycles / buffer count
  isMeasuring: boolean;
  peaks: number[];                   // timestamps of detected peaks
  currentAngle: number;              // current roll angle in degrees
  parametricRollRisk: boolean;       // T_roll ≈ 2 * T_pitch or wave resonance
  parametricRollReason: string | null;
  sessionSamples: RollSessionSample[];
  sensorStatus: SensorStatus;
  errorMessage: string | null;
}

const SAMPLE_RATE = 50; // Hz
const SAMPLE_INTERVAL = 1000 / SAMPLE_RATE;
const CALIBRATION_DURATION = 30000; // 30 seconds
const BANDPASS_LOW = 0.08; // Hz - removes DC drift
const BANDPASS_HIGH = 1.5; // Hz - attenuates >1.5 Hz engine vibration

/**
 * Unconditionally stable cascaded 1st-order high-pass + 2nd-order Butterworth low-pass filter
 */
export class BandPassFilter {
  private hpAlpha: number;
  private hpPrevInput = 0;
  private hpPrevOutput = 0;

  private lpB0: number;
  private lpB1: number;
  private lpB2: number;
  private lpA1: number;
  private lpA2: number;
  private lpX1 = 0;
  private lpX2 = 0;
  private lpY1 = 0;
  private lpY2 = 0;

  constructor(sampleRate: number = SAMPLE_RATE, lowFreq: number = BANDPASS_LOW, highFreq: number = BANDPASS_HIGH) {
    const dt = 1 / sampleRate;
    const rc = 1 / (2 * Math.PI * Math.max(0.01, lowFreq));
    this.hpAlpha = rc / (rc + dt);

    const k = Math.tan((Math.PI * Math.min(highFreq, sampleRate * 0.45)) / sampleRate);
    const norm = 1 / (1 + Math.SQRT2 * k + k * k);
    this.lpB0 = k * k * norm;
    this.lpB1 = 2 * this.lpB0;
    this.lpB2 = this.lpB0;
    this.lpA1 = 2 * (k * k - 1) * norm;
    this.lpA2 = (1 - Math.SQRT2 * k + k * k) * norm;
  }

  process(input: number): number {
    const hpOut = this.hpAlpha * (this.hpPrevOutput + input - this.hpPrevInput);
    this.hpPrevInput = input;
    this.hpPrevOutput = hpOut;

    const lpOut =
      this.lpB0 * hpOut +
      this.lpB1 * this.lpX1 +
      this.lpB2 * this.lpX2 -
      this.lpA1 * this.lpY1 -
      this.lpA2 * this.lpY2;

    this.lpX2 = this.lpX1;
    this.lpX1 = hpOut;
    this.lpY2 = this.lpY1;
    this.lpY1 = lpOut;

    return lpOut;
  }

  reset(): void {
    this.hpPrevInput = 0;
    this.hpPrevOutput = 0;
    this.lpX1 = this.lpX2 = this.lpY1 = this.lpY2 = 0;
  }
}

/**
 * Peak detection over positive roll maxima with minimum distance constraint
 */
export function detectPeaks(angles: number[], timestamps: number[], minDistanceMs = 800): number[] {
  const peaks: number[] = [];
  let lastPeakTime = -Infinity;

  for (let i = 1; i < angles.length - 1; i++) {
    if (angles[i] > 0.35 && angles[i] > angles[i - 1] && angles[i] > angles[i + 1]) {
      const timeSinceLastPeak = timestamps[i] - lastPeakTime;
      if (timeSinceLastPeak >= minDistanceMs) {
        peaks.push(timestamps[i]);
        lastPeakTime = timestamps[i];
      }
    }
  }

  return peaks;
}

/**
 * Calculate roll period (seconds) from consecutive positive peaks.
 */
export function calculatePeriodFromPeaks(peaks: number[], halfCycles: boolean = false): number | null {
  if (peaks.length < 2) return null;

  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  const meanIntervalMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  return (halfCycles ? meanIntervalMs * 2 : meanIntervalMs) / 1000;
}

/**
 * Calculate confidence based on peak-interval consistency
 */
export function calculatePeakConfidence(peaks: number[]): number {
  if (peaks.length < 3) return 0;

  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }

  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (mean <= 0) return 0;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;
  return Math.max(0, Math.min(1, 1 - cv));
}

/**
 * Format recorded roll/pitch samples as CSV for inclinometer / wave-tank validation
 */
export function formatRollSessionCSV(samples: RollSessionSample[]): string {
  const header = 'timestamp,rawRollDeg,filteredRollDeg,pitchDeg';
  const rows = samples.map(
    (s) => `${s.timestamp},${s.rawRollDeg.toFixed(4)},${s.filteredRollDeg.toFixed(4)},${s.pitchDeg.toFixed(4)}`
  );
  return [header, ...rows].join('\n');
}

export function useRollPeriod(
  isCalibrating: boolean = false,
  calibrationDuration: number = CALIBRATION_DURATION
): RollPeriodResult & {
  startCalibration: () => Promise<void>;
  startSimulatedCalibration: (targetRollPeriodSec?: number) => void;
  stopCalibration: () => void;
  exportCSV: () => string;
  calibrationProgress: number;
  timeRemaining: number;
} {
  const [result, setResult] = useState<RollPeriodResult>({
    period: null,
    pitchPeriod: null,
    confidence: 0,
    spectralConfidence: 0,
    samples: 0,
    isMeasuring: false,
    peaks: [],
    currentAngle: 0,
    parametricRollRisk: false,
    parametricRollReason: null,
    sessionSamples: [],
    sensorStatus: 'idle',
    errorMessage: null,
  });

  const [calibrationProgress, setCalibrationProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(Math.ceil(calibrationDuration / 1000));
  const [sessionId, setSessionId] = useState(0);

  const readingsRef = useRef<RollSessionSample[]>([]);
  const rollFilterRef = useRef<BandPassFilter | null>(null);
  const pitchFilterRef = useRef<BandPassFilter | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const noSensorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const calibrationStartRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const isActiveRef = useRef(false);
  const isSimulatedRef = useRef(false);

  useEffect(() => {
    rollFilterRef.current = new BandPassFilter(SAMPLE_RATE, BANDPASS_LOW, BANDPASS_HIGH);
    pitchFilterRef.current = new BandPassFilter(SAMPLE_RATE, BANDPASS_LOW, 2.0);
  }, []);

  const evaluateBuffer = useCallback((isMeasuringNow: boolean, currentAngle: number) => {
    const buffer = readingsRef.current;
    if (buffer.length < 10) {
      setResult((prev) => ({
        ...prev,
        isMeasuring: isMeasuringNow,
        currentAngle,
        sessionSamples: [...buffer],
        errorMessage:
          !isMeasuringNow && buffer.length < 10
            ? prev.errorMessage ||
              'Not enough motion data was recorded. Place a phone on the boat (or use Simulated Rocking on a laptop).'
            : prev.errorMessage,
      }));
      return;
    }

    const filteredRoll = buffer.map((r) => r.filteredRollDeg);
    const filteredPitch = buffer.map((r) => r.filteredPitchDeg ?? r.pitchDeg);
    const timestamps = buffer.map((r) => r.timestamp);

    const peaks = detectPeaks(filteredRoll, timestamps);
    const peakPeriod = calculatePeriodFromPeaks(peaks);
    const peakConfidence = calculatePeakConfidence(peaks);

    const fftResult =
      filteredRoll.length >= 64
        ? analyzeRollAndPitchSpectrum(filteredRoll, filteredPitch, SAMPLE_RATE)
        : {
            rollPeriod: null,
            rollFreqHz: null,
            pitchPeriod: null,
            pitchFreqHz: null,
            confidence: 0,
            parametricRollRisk: false,
            parametricRollReason: null,
          };

    const chosenPeriod =
      fftResult.rollPeriod && fftResult.confidence >= 0.35
        ? fftResult.rollPeriod
        : peakPeriod;

    const combinedConfidence =
      fftResult.confidence > 0 && peakConfidence > 0
        ? Math.min(1, 0.65 * fftResult.confidence + 0.35 * peakConfidence)
        : Math.max(fftResult.confidence, peakConfidence);

    setResult((prev) => ({
      ...prev,
      period: chosenPeriod,
      pitchPeriod: fftResult.pitchPeriod,
      confidence: combinedConfidence,
      spectralConfidence: fftResult.confidence,
      samples: Math.max(peaks.length - 1, 0),
      isMeasuring: isMeasuringNow,
      peaks,
      currentAngle,
      parametricRollRisk: fftResult.parametricRollRisk,
      parametricRollReason: fftResult.parametricRollReason,
      sessionSamples: [...buffer],
      errorMessage:
        !isMeasuringNow && !chosenPeriod
          ? 'The device stayed too still to detect a rocking cycle. Gently rock the phone side-to-side or try Simulation Mode.'
          : null,
    }));
  }, []);

  const pushSample = useCallback(
    (rawRollDeg: number, pitchDeg: number, fromSimulation = false) => {
      if (!isActiveRef.current) return;

      const now = Date.now();
      if (!fromSimulation && now - lastSampleTimeRef.current < SAMPLE_INTERVAL * 0.8) return;
      lastSampleTimeRef.current = now;

      if (noSensorTimerRef.current) {
        clearTimeout(noSensorTimerRef.current);
        noSensorTimerRef.current = null;
      }

      const filteredRollDeg = rollFilterRef.current?.process(rawRollDeg) ?? rawRollDeg;
      const filteredPitchDeg = pitchFilterRef.current?.process(pitchDeg) ?? pitchDeg;

      readingsRef.current.push({
        timestamp: now,
        rawRollDeg,
        filteredRollDeg,
        pitchDeg,
        filteredPitchDeg,
      });

      const cutoff = now - 120000;
      if (readingsRef.current.length > 6000) {
        readingsRef.current = readingsRef.current.filter((r) => r.timestamp > cutoff);
      }

      if (readingsRef.current.length === 1) {
        setResult((prev) => ({
          ...prev,
          sensorStatus: fromSimulation ? 'simulated' : 'active',
          errorMessage: null,
        }));
      }

      if (readingsRef.current.length % 10 === 0 || readingsRef.current.length < 20) {
        evaluateBuffer(true, rawRollDeg);
      } else {
        setResult((prev) => ({ ...prev, currentAngle: rawRollDeg }));
      }
    },
    [evaluateBuffer]
  );

  // Primary browser orientation handler
  const handleOrientation = useCallback(
    (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return;
      pushSample(event.gamma ?? 0, event.beta ?? 0, false);
    },
    [pushSample]
  );

  // Secondary fallback via DeviceMotion (gravity vector)
  const handleDeviceMotion = useCallback(
    (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 9.81;
      const rollAngle = Math.atan2(x, z) * (180 / Math.PI);
      const pitchAngle = Math.atan2(y, Math.sqrt(x * x + z * z)) * (180 / Math.PI);
      pushSample(rollAngle, pitchAngle, false);
    },
    [pushSample]
  );

  const cleanupSensors = useCallback(() => {
    if (noSensorTimerRef.current) {
      clearTimeout(noSensorTimerRef.current);
      noSensorTimerRef.current = null;
    }
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
    window.removeEventListener('deviceorientation', handleOrientation);
    window.removeEventListener('devicemotion', handleDeviceMotion);
  }, [handleOrientation, handleDeviceMotion]);

  const stopCalibration = useCallback(() => {
    const wasActive = isActiveRef.current;
    isActiveRef.current = false;
    isSimulatedRef.current = false;

    cleanupSensors();

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    setCalibrationProgress(0);
    setTimeRemaining(0);

    if (wasActive) {
      evaluateBuffer(false, 0);
    }
  }, [cleanupSensors, evaluateBuffer]);

  const resetCaptureState = useCallback((status: SensorStatus) => {
    readingsRef.current = [];
    rollFilterRef.current?.reset();
    pitchFilterRef.current?.reset();
    calibrationStartRef.current = Date.now();
    lastSampleTimeRef.current = 0;
    setCalibrationProgress(0);
    setTimeRemaining(Math.ceil(calibrationDuration / 1000));
    setResult({
      period: null,
      pitchPeriod: null,
      confidence: 0,
      spectralConfidence: 0,
      samples: 0,
      isMeasuring: true,
      peaks: [],
      currentAngle: 0,
      parametricRollRisk: false,
      parametricRollReason: null,
      sessionSamples: [],
      sensorStatus: status,
      errorMessage: null,
    });
  }, [calibrationDuration]);

  const startCalibration = useCallback(async () => {
    cleanupSensors();
    isSimulatedRef.current = false;
    resetCaptureState('requesting');

    // Request iOS 13+ permission inside the user click gesture
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
        .requestPermission === 'function'
    ) {
      try {
        const permission = await (
          DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> }
        ).requestPermission();
        if (permission !== 'granted') {
          isActiveRef.current = false;
          setResult((prev) => ({
            ...prev,
            isMeasuring: false,
            sensorStatus: 'denied',
            errorMessage:
              'Motion sensor permission was denied. Allow Motion & Orientation access in your phone browser settings, or try Simulation Mode.',
          }));
          return;
        }
      } catch {
        isActiveRef.current = false;
        setResult((prev) => ({
          ...prev,
          isMeasuring: false,
          sensorStatus: 'denied',
          errorMessage:
            'Could not access motion sensors (HTTPS + mobile browser required). You can still test with Simulation Mode below.',
        }));
        return;
      }
    }

    isActiveRef.current = true;
    window.addEventListener('deviceorientation', handleOrientation);

    // If deviceorientation doesn't fire within 800ms, also attach devicemotion;
    // if neither fires within 2200ms, flag 'no-sensor' (typical on desktop/laptops)
    noSensorTimerRef.current = setTimeout(() => {
      if (!isActiveRef.current || readingsRef.current.length > 0) return;
      window.addEventListener('devicemotion', handleDeviceMotion);

      noSensorTimerRef.current = setTimeout(() => {
        if (!isActiveRef.current || readingsRef.current.length > 0) return;
        setResult((prev) => ({
          ...prev,
          sensorStatus: 'no-sensor',
          errorMessage:
            'No motion sensor detected on this device (laptops/desktops do not have a boat tilt sensor). Open on a smartphone or tap "Simulate Boat Rocking" below.',
        }));
      }, 1400);
    }, 800);

    setSessionId((n) => n + 1);
  }, [cleanupSensors, resetCaptureState, handleOrientation, handleDeviceMotion]);

  const startSimulatedCalibration = useCallback(
    (targetRollPeriodSec = 2.6) => {
      cleanupSensors();
      isSimulatedRef.current = true;
      isActiveRef.current = true;
      resetCaptureState('simulated');

      const startMs = Date.now();
      const rollFreq = 1 / Math.max(1.2, Math.min(8, targetRollPeriodSec));
      const pitchFreq = rollFreq * 1.45; // non-resonant normal sea pitch

      simIntervalRef.current = setInterval(() => {
        if (!isActiveRef.current) return;
        const t = (Date.now() - startMs) / 1000;
        // Realistic boat roll wave + slight wave-group modulation + high-freq engine vibration (which FFT+bandpass rejects)
        const envelope = 1 + 0.18 * Math.sin(2 * Math.PI * 0.08 * t);
        const engineNoise = 0.65 * Math.sin(2 * Math.PI * 14 * t) + (Math.random() - 0.5) * 0.4;
        const rawRollDeg = 8.5 * envelope * Math.sin(2 * Math.PI * rollFreq * t) + engineNoise;
        const pitchDeg = 3.2 * Math.sin(2 * Math.PI * pitchFreq * t + 0.7) + (Math.random() - 0.5) * 0.3;

        pushSample(rawRollDeg, pitchDeg, true);
      }, SAMPLE_INTERVAL);

      setSessionId((n) => n + 1);
    },
    [cleanupSensors, resetCaptureState, pushSample]
  );

  const exportCSV = useCallback(() => {
    return formatRollSessionCSV(readingsRef.current);
  }, []);

  useEffect(() => {
    if (!isCalibrating || !isActiveRef.current) return;

    const updateProgress = () => {
      if (!isActiveRef.current) return;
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
  }, [isCalibrating, sessionId, calibrationDuration, stopCalibration]);

  useEffect(() => {
    return () => {
      stopCalibration();
    };
  }, [stopCalibration]);

  return {
    ...result,
    startCalibration,
    startSimulatedCalibration,
    stopCalibration,
    exportCSV,
    calibrationProgress,
    timeRemaining,
  };
}
