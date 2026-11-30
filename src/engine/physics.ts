/**
 * NeerVahak - Physics Engine
 * Core vessel stability calculations for traditional Indian fishing craft
 * All calculations run client-side, zero dependencies
 */

import type {
  BoatSpec,
  LoadItem,
  LoadState,
  PhysicsResult,
  GZPoint,
  VerdictLevel,
  VerdictResult,
} from './types';

const G = 9.81; // m/s²
const SEAWATER_DENSITY = 1.025; // tonnes/m³

/**
 * Calculate KB (Keel to Center of Buoyancy)
 * For traditional craft, use empirical approximation based on draft and block coefficient
 * KB ≈ 0.53 × T for box-shaped; adjusted for Cb
 */
export function calculateKB(draft: number, Cb: number): number {
  // For traditional craft with varying Cb, use refined approximation
  // KB/T ratio varies from ~0.5 (Cb=0.5) to ~0.58 (Cb=0.7)
  const kbRatio = 0.5 + 0.08 * (Cb - 0.5) / 0.2;
  return draft * kbRatio;
}

/**
 * Calculate BM (Metacentric Radius) = I / ∇
 * I = Second moment of waterplane area ≈ (L × B³) / 12 × Cwp
 * ∇ = Displacement volume = L × B × T × Cb
 */
export function calculateBM(
  L: number,
  B: number,
  T: number,
  Cb: number,
  Cwp: number
): number {
  const secondMomentWaterplane = (L * Math.pow(B, 3) / 12) * Cwp;
  const displacementVolume = L * B * T * Cb; // m³

  if (displacementVolume <= 0) return 0;
  return secondMomentWaterplane / displacementVolume;
}

/**
 * Calculate displacement in tonnes
 */
export function calculateDisplacement(
  L: number,
  B: number,
  T: number,
  Cb: number
): number {
  const volume = L * B * T * Cb; // m³
  return volume * SEAWATER_DENSITY; // tonnes
}

/**
 * Calculate waterplane area
 */
export function calculateWaterplaneArea(L: number, B: number, Cwp: number): number {
  return L * B * Cwp;
}

/**
 * Calculate second moment of waterplane area
 */
export function calculateSecondMomentWaterplane(L: number, B: number, Cwp: number): number {
  return (L * Math.pow(B, 3) / 12) * Cwp;
}

/**
 * Calculate KG (Vertical Center of Gravity) from load items
 * KG = Σ(mᵢ × zᵢ) / Σmᵢ
 * zᵢ is vertical position of each weight item
 */
export function calculateKG(loadItems: LoadItem[], boatKGBase: number, boatDisplacement: number): number {
  if (loadItems.length === 0) {
    return boatKGBase;
  }

  let totalMoment = boatDisplacement * 1000 * boatKGBase; // convert tonnes to kg
  let totalWeight = boatDisplacement * 1000; // kg

  for (const item of loadItems) {
    // z position: boatKGBase + item.position.z * height_above_deck
    // Assume deck height above keel ≈ draft + freeboard (approx 0.5m for traditional craft)
    const deckHeightAboveKeel = 0.5; // approximate freeboard
    const itemZ = boatKGBase + item.position.z * deckHeightAboveKeel;

    totalMoment += item.totalWeight * itemZ;
    totalWeight += item.totalWeight;
  }

  return totalWeight > 0 ? totalMoment / totalWeight : boatKGBase;
}

/**
 * Calculate GM (Metacentric Height)
 * GM = KB + BM - KG
 */
export function calculateGM(KB: number, BM: number, KG: number): number {
  return KB + BM - KG;
}

/**
 * Calculate GZ Curve (Righting Arm) for angles 0° to 90°
 * GZ(θ) = GM × sin(θ) + (BM/2) × tan²(θ) × sin(θ)  (simplified Wall-sided formula)
 * For small angles: GZ ≈ GM × sin(θ)
 */
export function calculateGZCurve(
  GM: number,
  BM: number,
  angles: number[] = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]
): GZPoint[] {
  return angles.map(angle => {
    const angleRad = (angle * Math.PI) / 180;
    const sinTheta = Math.sin(angleRad);
    const tanTheta = Math.tan(angleRad);

    // Wall-sided formula (valid up to ~30-40°, then use more accurate)
    let GZ: number;
    if (angle <= 30) {
      // Small angle approximation with wall-sided correction
      GZ = GM * sinTheta + (BM / 2) * tanTheta * tanTheta * sinTheta;
    } else {
      // For larger angles, use simplified approach
      // GZ starts decreasing after max due to deck immersion
      const maxGZAngle = Math.min(45, 30 + GM * 10); // empirical
      if (angle <= maxGZAngle) {
        GZ = GM * sinTheta + (BM / 2) * tanTheta * tanTheta * sinTheta;
      } else {
        // Decreasing GZ after max angle (deck edge immersion)
        const decayFactor = Math.cos((angle - maxGZAngle) * Math.PI / 180);
        const GZAtMax = GM * Math.sin(maxGZAngle * Math.PI / 180) +
                       (BM / 2) * Math.tan(maxGZAngle * Math.PI / 180) ** 2 *
                       Math.sin(maxGZAngle * Math.PI / 180);
        GZ = GZAtMax * decayFactor;
      }
    }

    // Ensure GZ doesn't go negative before 90° (vanishing stability)
    GZ = Math.max(0, GZ);

    // Righting moment ≈ displacement × GZ (in kN-m, assuming 1 tonne = 9.81 kN)
    const displacement = 1; // placeholder, will be multiplied by actual displacement
    const rightingMoment = displacement * GZ * G; // kN-m per tonne displacement

    return {
      angle,
      angleRad,
      GZ,
      rightingMoment,
    };
  });
}

/**
 * Find maximum GZ and its angle
 */
export function findMaxGZ(GZCurve: GZPoint[]): { maxGZ: number; maxGZAngle: number } {
  let maxGZ = 0;
  let maxGZAngle = 0;

  for (const point of GZCurve) {
    if (point.GZ > maxGZ) {
      maxGZ = point.GZ;
      maxGZAngle = point.angle;
    }
  }

  return { maxGZ, maxGZAngle };
}

/**
 * Find angle of vanishing stability (where GZ = 0)
 */
export function findVanishingStabilityAngle(GZCurve: GZPoint[]): number {
  for (let i = 1; i < GZCurve.length; i++) {
    if (GZCurve[i].GZ <= 0 && GZCurve[i - 1].GZ > 0) {
      // Linear interpolation
      const prev = GZCurve[i - 1];
      const curr = GZCurve[i];
      const ratio = prev.GZ / (prev.GZ - curr.GZ);
      return prev.angle + ratio * (curr.angle - prev.angle);
    }
  }
  // If never crosses zero, return 90 (or max angle)
  return GZCurve[GZCurve.length - 1].angle;
}

/**
 * Calculate area under GZ curve (dynamic stability)
 * Using trapezoidal rule
 */
export function calculateAreaUnderGZCurve(GZCurve: GZPoint[]): number {
  let area = 0;
  for (let i = 1; i < GZCurve.length; i++) {
    const avgGZ = (GZCurve[i - 1].GZ + GZCurve[i].GZ) / 2;
    const deltaAngle = (GZCurve[i].angle - GZCurve[i - 1].angle) * Math.PI / 180;
    area += avgGZ * deltaAngle;
  }
  return area; // m-rad
}

/**
 * Calculate theoretical roll period
 * T = 2π × √(k² / (g × GM))
 * k = radius of gyration ≈ 0.35 × B for traditional craft
 */
export function calculateRollPeriod(GM: number, beam: number): number {
  if (GM <= 0) return Infinity;
  const k = 0.35 * beam; // radius of gyration
  return 2 * Math.PI * Math.sqrt((k * k) / (G * GM));
}

/**
 * Calculate roll period - simplified for small GM values
 * For very small GM, use a minimum practical period
 */
export function calculateRollPeriodSimple(GM: number, beam: number): number {
  if (GM <= 0.05) return 8.0; // minimum practical roll period for very low GM
  return calculateRollPeriod(GM, beam);
}

/**
 * Estimate GM from measured roll period (inverse formula)
 * GM = (2π / T)² × k² / g
 */
export function estimateGMFromRollPeriod(rollPeriod: number, beam: number): number {
  if (rollPeriod <= 0) return 0;
  const k = 0.35 * beam;
  const omega = 2 * Math.PI / rollPeriod;
  return (omega * omega * k * k) / G;
}

/**
 * Calculate radius of gyration
 */
export function calculateRadiusOfGyration(beam: number): number {
  return 0.35 * beam;
}

/**
 * Get verdict based on GM and optional measured GM
 */
export function getVerdict(
  GM: number,
  GM_safe: number,
  GM_caution: number,
  GM_measured?: number,
  sensorConfidence?: number
): VerdictResult {
  let effectiveGM = GM;
  let confidence = 1.0;

  // If we have sensor measurement with good confidence, fuse them
  if (GM_measured !== undefined && sensorConfidence !== undefined && sensorConfidence > 0.5) {
    // Weighted average: favor measured if confidence high
    const weight = sensorConfidence;
    effectiveGM = weight * GM_measured + (1 - weight) * GM;
    confidence = sensorConfidence;
  }

  let level: VerdictLevel;
  let message: string;
  let actionAdvice: string;
  let color: string;

  if (effectiveGM > GM_safe) {
    level = 'safe';
    message = 'SAFE — Stable condition';
    actionAdvice = 'Continue fishing';
    color = '#059669';
  } else if (effectiveGM > GM_caution) {
    level = 'caution';
    message = 'CAUTION — Reduced stability';
    actionAdvice = 'Shift weight to improve balance';
    color = '#d97706';
  } else {
    level = 'danger';
    message = 'DANGER — Unstable, risk of capsize';
    actionAdvice = 'Return to shore immediately!';
    color = '#dc2626';
  }

  return {
    level,
    confidence,
    message,
    actionAdvice,
    color,
  };
}

/**
 * Main physics calculation function
 * Takes boat spec and load state, returns complete physics result
 */
export function calculatePhysics(boat: BoatSpec, load: LoadState): PhysicsResult {
  // Hydrostatic calculations
  const KB = calculateKB(boat.T, boat.Cb);
  const BM = calculateBM(boat.L, boat.B, boat.T, boat.Cb, boat.Cwp);
  const displacement = calculateDisplacement(boat.L, boat.B, boat.T, boat.Cb);
  const waterplaneArea = calculateWaterplaneArea(boat.L, boat.B, boat.Cwp);
  const secondMomentWaterplane = calculateSecondMomentWaterplane(boat.L, boat.B, boat.Cwp);

  // Weight calculations
  const KG = calculateKG(load.items, boat.KG_base, displacement);
  const GM = calculateGM(KB, BM, KG);

  // GZ Curve
  const GZCurve = calculateGZCurve(GM, BM);
  const { maxGZ, maxGZAngle } = findMaxGZ(GZCurve);
  const vanishingStabilityAngle = findVanishingStabilityAngle(GZCurve);
  const areaUnderGZCurve = calculateAreaUnderGZCurve(GZCurve);

  // Roll period
  const radiusOfGyration = calculateRadiusOfGyration(boat.B);
  const rollPeriod = calculateRollPeriod(GM, boat.B);

  // Verdict (without sensor fusion yet)
  const verdict = getVerdict(GM, boat.GM_safe, boat.GM_caution);

  return {
    KB,
    BM,
    KG,
    GM,
    displacement,
    waterplaneArea,
    secondMomentWaterplane,
    GZCurve,
    maxGZ,
    maxGZAngle,
    vanishingStabilityAngle,
    areaUnderGZCurve,
    rollPeriod,
    radiusOfGyration,
    verdict: verdict.level,
    confidence: verdict.confidence,
  };
}

/**
 * Fuse calculated GM with sensor-measured GM
 */
export function fuseGM(
  calculatedGM: number,
  measuredGM: number | undefined,
  confidence: number
): { fusedGM: number; fusedConfidence: number } {
  if (measuredGM === undefined || confidence < 0.3) {
    return { fusedGM: calculatedGM, fusedConfidence: 1.0 };
  }

  // Weighted fusion based on sensor confidence
  const weight = Math.min(confidence, 0.8); // cap at 80% weight for sensor
  const fusedGM = weight * measuredGM + (1 - weight) * calculatedGM;
  const fusedConfidence = 0.5 + 0.5 * confidence; // 0.5 to 1.0

  return { fusedGM, fusedConfidence };
}

/**
 * Validate physics result against boat's GZ validation points
 */
export function validateAgainstSpec(physics: PhysicsResult, boat: BoatSpec): {
  passed: boolean;
  failures: string[];
} {
  const failures: string[] = [];

  if (!boat.GZ_validation || boat.GZ_validation.length === 0) {
    return { passed: true, failures: [] };
  }

  for (const validation of boat.GZ_validation) {
    const point = physics.GZCurve.find(p => p.angle === validation.angle);
    if (point && point.GZ < validation.GZ_min) {
      failures.push(
        `GZ at ${validation.angle}° = ${point.GZ.toFixed(3)}m < required ${validation.GZ_min}m`
      );
    }
  }

  return {
    passed: failures.length === 0,
    failures,
  };
}

/**
 * Generate actionable advice based on load distribution
 */
export function generateActionAdvice(
  load: LoadState,
  physics: PhysicsResult
): string[] {
  const advice: string[] = [];

  if (physics.verdict === 'safe') {
    advice.push('Stable — Continue fishing');
    return advice;
  }

  // Calculate transverse moment (port/starboard imbalance)
  let transverseMoment = 0;
  let longitudinalMoment = 0;

  for (const item of load.items) {
    transverseMoment += item.totalWeight * item.position.y;
    longitudinalMoment += item.totalWeight * item.position.x;
  }

  // Transverse advice (heel)
  if (Math.abs(transverseMoment) > 50) { // threshold in kg-m
    if (transverseMoment > 0) {
      advice.push(`Move ${Math.round(Math.abs(transverseMoment) / 15)} buckets/crates from STARBOARD to PORT`);
    } else {
      advice.push(`Move ${Math.round(Math.abs(transverseMoment) / 15)} buckets/crates from PORT to STARBOARD`);
    }
  }

  // Longitudinal advice (trim)
  if (Math.abs(longitudinalMoment) > 100) {
    if (longitudinalMoment > 0) {
      advice.push('Move weight FORWARD to correct aft trim');
    } else {
      advice.push('Move weight AFT to correct forward trim');
    }
  }

  // General weight reduction if danger
  if (physics.verdict === 'danger') {
    advice.unshift('REDUCE TOTAL WEIGHT — Offload catch or return to shore');
  }

  return advice.length > 0 ? advice : ['Adjust load distribution for better stability'];
}