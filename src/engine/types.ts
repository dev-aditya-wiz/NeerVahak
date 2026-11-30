/**
 * NeerVahak - Physics Engine Types
 * TypeScript interfaces for vessel stability calculations
 */

export interface BoatSpec {
  id: string;
  name: string;
  nameLocal: Record<string, string>;
  region: string[];
  image: string;
  // Hull geometry (meters)
  L: number;       // Length overall
  B: number;       // Beam
  T: number;       // Draft
  Cb: number;      // Block coefficient
  Cwp: number;     // Waterplane coefficient
  KG_base: number; // Base KG empty (m)
  // Stability thresholds (meters)
  GM_safe: number;
  GM_caution: number;
  // Optional validation points
  GZ_validation?: { angle: number; GZ_min: number }[];
  description: string;
}

export interface LoadItem {
  id: string;
  type: 'catch' | 'crew' | 'fuel' | 'gear' | 'ice' | 'custom';
  name: string;
  count: number;
  weightPerUnit: number; // kg per unit
  totalWeight: number;   // calculated: count * weightPerUnit
  // Position (longitudinal, transverse)
  // x: -1 (fore) to +1 (aft), y: -1 (port) to +1 (starboard), z: 0 (deck) to 1 (above deck)
  position: {
    x: number; // fore/aft: -1 = fore, 0 = mid, +1 = aft
    y: number; // port/stbd: -1 = port, 0 = center, +1 = starboard
    z: number; // vertical: 0 = deck level, 1 = above deck
  };
  speciesId?: string; // for catch items
}

export interface LoadState {
  items: LoadItem[];
  totalWeight: number;
  totalCatchWeight: number;
  totalCrewWeight: number;
  totalFuelWeight: number;
  totalGearWeight: number;
  totalIceWeight: number;
}

export interface GZPoint {
  angle: number;  // degrees
  angleRad: number; // radians
  GZ: number;     // meters
  rightingMoment: number; // kN-m (approximate)
}

export interface PhysicsResult {
  // Core stability metrics
  KB: number;        // Keel to Center of Buoyancy (m)
  BM: number;        // Metacentric Radius (m)
  KG: number;        // Vertical Center of Gravity (m)
  GM: number;        // Metacentric Height (m)
  // Derived metrics
  displacement: number;      // tonnes
  waterplaneArea: number;    // m²
  secondMomentWaterplane: number; // m⁴
  // GZ Curve
  GZCurve: GZPoint[];
  maxGZ: number;
  maxGZAngle: number;
  vanishingStabilityAngle: number; // degrees
  areaUnderGZCurve: number;        // m-rad (dynamic stability)
  // Roll period
  rollPeriod: number;              // seconds
  radiusOfGyration: number;        // meters
  // Sensor fusion
  GM_measured?: number;
  sensorConfidence?: number;
  // Verdict
  verdict: VerdictLevel;
  confidence: number; // 0-1
}

export type VerdictLevel = 'safe' | 'caution' | 'danger';

export interface VerdictResult {
  level: VerdictLevel;
  confidence: number;
  message: string;
  actionAdvice: string;
  color: string;
}

export interface SensorReading {
  timestamp: number;
  x: number;  // roll axis (m/s² or degrees)
  y: number;  // pitch axis
  z: number;  // vertical
}

export interface RollPeriodResult {
  period: number | null;       // seconds
  confidence: number;          // 0-1
  samples: number;             // number of cycles detected
  isMeasuring: boolean;
  peaks: number[];             // timestamps of detected peaks
}

export interface CalibrationState {
  isCalibrating: boolean;
  progress: number;            // 0-1
  timeRemaining: number;       // seconds
  readings: SensorReading[];
  result: RollPeriodResult | null;
}

export interface BoatWithSpecs {
  spec: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
}

export interface Species {
  id: string;
  name: string;
  nameLocal: Record<string, string>;
  avgWeightKg: number;
  bucketWeightKg: number;
  icon: string;
  description: string;
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  region: string;
  flag: string;
  ttsLang: string;
}

export interface PhraseSet {
  safe: string;
  caution: string;
  danger: string;
  calibration_start: string;
  calibration_complete: string;
  calibration_failed: string;
  move_weight_fore: string;
  move_weight_aft: string;
  move_weight_port: string;
  move_weight_starboard: string;
  reduce_speed: string;
  greeting: string;
}

export interface AppSettings {
  language: string;
  units: 'metric' | 'imperial';
  showTechnicalDetails: boolean;
  voiceEnabled: boolean;
  hapticsEnabled: boolean;
  highContrast: boolean;
  demoMode: boolean;
}