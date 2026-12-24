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
  modelUrl?: string;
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
  // Hull type for Wolfson guidance
  deckType: 'open' | 'decked';
  deckConfiguration?: 'continuous' | 'stepped' | 'open';
  // Optional molded depth & CAD styling
  depth?: number;  // molded depth D (m), defaults to T * 1.5 for traditional craft
  bowFlare?: number; // 0 (vertical) to 1 (strong flare)
  sternType?: 'transom' | 'double_ended';
  owner?: string;
  regNo?: string;
  isCustom?: boolean;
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
  // Free-surface effect options (MGN 526)
  freeSurfaceOptions?: {
    looseCatchOnDeck: boolean;
    bilgeWaterDepthCm: number;
  };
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
  lightshipDisplacement?: number; // tonnes (empty vessel)
  effectiveDraft?: number;   // meters (T + sinkage)
  sinkageM?: number;         // meters from added load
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
  staticHeelDeg?: number;          // signed equilibrium heel angle (degrees, + starboard / - port)
  // Sensor fusion
  GM_measured?: number;
  sensorConfidence?: number;
  // Verdict
  verdict: VerdictLevel;
  confidence: number; // 0-1
  // Wolfson & Free-Surface (MGN 526)
  wolfson?: {
    wolfsonZone: 'green' | 'amber' | 'red';
    HsAmber: number;           // Significant wave height threshold (m)
    HsRed: number;             // Red zone threshold (m)
    freeboardCm: number;       // Remaining operational freeboard (cm)
    minFreeboardCm: number;    // Minimum operational freeboard (cm)
    FAmberCm?: number;         // Amber freeboard threshold (cm, decked vessels)
    FRedCm: number;            // Red freeboard threshold (cm)
    freeboardMarkPositionM: number; // Position on hull (m from stern 25% LOA)
  };
  freeSurface?: {
    correctionM: number;      // GM reduction from free-surface effect
    looseCatchOnDeck: boolean;
    bilgeWaterDepthCm: number;
  };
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
  free_surface_warning: string;
  sunlight_mode: string;
  language_switched: string;
}

export type PhraseKey = keyof PhraseSet;

export interface AppSettings {
  language: string;
  units: 'metric' | 'imperial';
  showTechnicalDetails: boolean;
  voiceEnabled: boolean;
  hapticsEnabled: boolean;
  highContrast: boolean;
  demoMode: boolean;
}

export interface StoredSession {
  id: string;
  boatId: string;
  timestamp: number;
  load: LoadState;
  physics: PhysicsResult;
}