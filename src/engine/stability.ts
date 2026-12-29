/**
 * NeerVahak - Enhanced Stability Calculator
 * Implements UK MCA MGN 526 (F) Wolfson Guidance & Free-Surface Effect
 */

import type { BoatSpec, LoadState, PhysicsResult } from './types';
import { t } from '../i18n/translations';

const G = 9.81;
const SEAWATER_DENSITY = 1.025; // tonnes/m³

// ===========================================
// PHASE 1: Wolfson Guidance (MGN 526)
// ===========================================

/**
 * Calculate Significant Wave Height thresholds per MGN 526
 * H_s,amber = sqrt(1 + 0.4 * LOA) - 1
 * H_s,red = H_s,amber / 2
 */
export function calculateWaveHeightThresholds(LOA: number): { HsAmber: number; HsRed: number } {
  const HsAmber = Math.sqrt(1 + 0.4 * LOA) - 1;
  const HsRed = HsAmber / 2;
  return { HsAmber, HsRed };
}

/**
 * Resolve deck type with traditional open-craft defaults
 */
export function resolveDeckType(boat: BoatSpec): 'open' | 'decked' {
  if (boat.deckType === 'open' || boat.deckType === 'decked') {
    return boat.deckType;
  }
  const openIds = new Set(['kattumaram', 'coracle', 'dugout_canoe', 'plank_vallam', 'vallam', 'masula_boat']);
  return openIds.has(boat.id) ? 'open' : 'decked';
}

/**
 * Calculate minimum operational freeboard (cm) per MGN 526 Annex 1 & 2
 * Open vessels ≤ 7m: ≥ 400mm (40 cm), interpolating to 690mm (69 cm) at 14.99m
 * Decked vessels ≤ 7m: ≥ 300mm (30 cm), interpolating to 627mm (62.7 cm) at 14.99m
 */
export function calculateMinFreeboard(LOA: number, deckType: 'open' | 'decked'): number {
  if (deckType === 'open') {
    if (LOA <= 7) return 40;
    return Math.min(40 + ((LOA - 7) * (69 - 40)) / (14.99 - 7), 69);
  } else {
    if (LOA <= 7) return 30;
    return Math.min(30 + ((LOA - 7) * (62.7 - 30)) / (14.99 - 7), 62.7);
  }
}

/**
 * Calculate freeboard criteria per MGN 526
 * F_amber = 100 * H_s,amber * (B / L)  [decked vessels, cm]
 * F_red = F_amber / 2                   [decked vessels, cm]
 * F_red = 2.6 * (B / L) * H_s,red * 100 [open vessels, cm]
 * Open vessels NEVER get "Green/Safe" zone - restricted to amber or red
 */
export function calculateWolfsonFreeboard(
  boat: BoatSpec,
  HsAmber: number,
  HsRed: number,
  currentFreeboard: number // meters
): {
  wolfsonZone: 'green' | 'amber' | 'red';
  freeboardCm: number;
  minFreeboardCm: number;
  FAmberCm?: number;
  FRedCm: number;
  freeboardMarkPositionM: number;
} {
  const { L, B } = boat;
  const deckType = resolveDeckType(boat);
  const minFreeboardCm = calculateMinFreeboard(L, deckType);
  const currentFreeboardCm = currentFreeboard * 100;
  const freeboardMarkPositionM = 0.25 * L; // 25% LOA forward from stern

  if (deckType === 'open') {
    // Open vessels: never green, use F_red = 2.6 * (B/L) * H_s,red (m -> cm)
    const FRedCm = 2.6 * (B / L) * HsRed * 100;
    const wolfsonZone: 'amber' | 'red' = currentFreeboardCm >= FRedCm ? 'amber' : 'red';
    return {
      wolfsonZone,
      freeboardCm: currentFreeboardCm,
      minFreeboardCm,
      FRedCm,
      freeboardMarkPositionM,
    };
  } else {
    // Decked vessels: F_amber = 100 * H_s,amber * (B/L) (cm), F_red = F_amber / 2
    const FAmberCm = 100 * HsAmber * (B / L);
    const FRedCm = FAmberCm / 2;

    let wolfsonZone: 'green' | 'amber' | 'red';
    if (currentFreeboardCm >= FAmberCm) wolfsonZone = 'green';
    else if (currentFreeboardCm >= FRedCm) wolfsonZone = 'amber';
    else wolfsonZone = 'red';

    return {
      wolfsonZone,
      freeboardCm: currentFreeboardCm,
      minFreeboardCm,
      FAmberCm,
      FRedCm,
      freeboardMarkPositionM,
    };
  }
}

/**
 * Get freeboard mark dimensions for painting on hull (MGN 526)
 * Height = 0.5 * F_red, Width = 0.25 * F_red
 */
export function getFreeboardMarkDimensions(wolfson: {
  FRedCm?: number;
  minFreeboardCm: number;
}): {
  heightCm: number;
  widthCm: number;
} {
  const FRed = wolfson.FRedCm ?? wolfson.minFreeboardCm;
  return {
    heightCm: 0.5 * FRed,
    widthCm: 0.25 * FRed,
  };
}

// ===========================================
// PHASE 1: Free-Surface Effect (FSE)
// ===========================================

/**
 * Calculate Free-Surface Effect (FSE) virtual rise in KG
 * ΔKG_FSE = (ρ * i) / Δ
 * where i = (l * b³) / 12 for rectangular free surface
 * ρ = seawater density, Δ = displacement
 */
export function calculateFreeSurfaceCorrection(
  boat: BoatSpec,
  load: LoadState,
  displacement: number
): number {
  const options = load.freeSurfaceOptions;
  if (!options || (!options.looseCatchOnDeck && options.bilgeWaterDepthCm <= 0)) {
    return 0;
  }

  const { L, B } = boat;
  const rho = SEAWATER_DENSITY * 1000; // kg/m³
  const displacementKg = displacement * 1000; // tonnes to kg

  let totalMomentOfInertia = 0; // m⁴

  // Loose catch on deck: assume catch spread across main deck area
  if (options.looseCatchOnDeck) {
    const catchLength = L * 0.6;
    const catchBreadth = B * 0.8;
    // i = l * b³ / 12 for rectangular free surface
    const iCatch = (catchLength * Math.pow(catchBreadth, 3)) / 12;
    totalMomentOfInertia += iCatch;
  }

  // Bilge water: assume bilge covers full breadth, length = 0.5 * L
  if (options.bilgeWaterDepthCm > 0) {
    const bilgeLength = L * 0.5;
    const bilgeBreadth = B * 0.9;
    const iBilge = (bilgeLength * Math.pow(bilgeBreadth, 3)) / 12;
    totalMomentOfInertia += iBilge;
  }

  if (totalMomentOfInertia === 0) return 0;

  // ΔKG_FSE = (ρ * i) / Δ
  const KGCorrection = (rho * totalMomentOfInertia) / displacementKg;
  return Math.min(KGCorrection, 0.5); // Cap at 0.5m for safety
}

// ===========================================
// PHASE 2: Enhanced Physics Calculations
// ===========================================

/**
 * Calculate KB (Keel to Center of Buoyancy)
 */
export function calculateKB(draft: number, Cb: number): number {
  const kbRatio = 0.5 + 0.08 * (Cb - 0.5) / 0.2;
  return draft * kbRatio;
}

/**
 * Calculate BM (Metacentric Radius) = I / ∇
 */
export function calculateBM(
  L: number,
  B: number,
  T: number,
  Cb: number,
  Cwp: number
): number {
  const secondMomentWaterplane = (L * Math.pow(B, 3) / 12) * Cwp;
  const displacementVolume = L * B * T * Cb;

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
  const volume = L * B * T * Cb;
  return volume * SEAWATER_DENSITY;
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
 * Default vertical center of gravity offset above KG_base for each load category
 * when placed at standard deck/hull position (item.position.z === 0).
 */
function getCategoryVerticalOffsetM(type: LoadState['items'][number]['type']): number {
  switch (type) {
    case 'crew':
      return 0.32; // seated crew COG above baseline
    case 'catch':
    case 'ice':
      return 0.10; // catch and ice stowed low in hull
    case 'gear':
    case 'fuel':
    case 'custom':
    default:
      return 0.18; // gear, outboard motors, fuel cans, and custom equipment
  }
}

/**
 * Calculate KG with free-surface correction
 */
export function calculateKG(
  loadItems: LoadState['items'],
  boatKGBase: number,
  boatDisplacement: number,
  freeSurfaceCorrection: number = 0
): number {
  if (loadItems.length === 0) {
    return boatKGBase + freeSurfaceCorrection;
  }

  let totalMoment = boatDisplacement * 1000 * boatKGBase;
  let totalWeight = boatDisplacement * 1000;

  for (const item of loadItems) {
    const deckHeightAboveKeel = 0.5;
    const categoryOffset = getCategoryVerticalOffsetM(item.type);
    const itemZ = boatKGBase + categoryOffset + item.position.z * deckHeightAboveKeel;
    totalMoment += item.totalWeight * itemZ;
    totalWeight += item.totalWeight;
  }

  const kg = totalWeight > 0 ? totalMoment / totalWeight : boatKGBase;
  return kg + freeSurfaceCorrection;
}

/**
 * Calculate GM (Metacentric Height)
 */
export function calculateGM(KB: number, BM: number, KG: number): number {
  return KB + BM - KG;
}

/**
 * Calculate GZ Curve with free-surface correction applied
 */
export function calculateGZCurve(
  GM: number,
  BM: number,
  angles: number[] = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90]
): { angle: number; angleRad: number; GZ: number; rightingMoment: number }[] {
  return angles.map(angle => {
    const angleRad = (angle * Math.PI) / 180;
    const sinTheta = Math.sin(angleRad);
    const tanTheta = Math.tan(angleRad);

    let GZ: number;
    if (angle <= 30) {
      GZ = GM * sinTheta + (BM / 2) * tanTheta * tanTheta * sinTheta;
    } else {
      const maxGZAngle = Math.min(45, 30 + GM * 10);
      if (angle <= maxGZAngle) {
        GZ = GM * sinTheta + (BM / 2) * tanTheta * tanTheta * sinTheta;
      } else {
        const decayFactor = Math.cos((angle - maxGZAngle) * Math.PI / 180);
        const GZAtMax = GM * Math.sin(maxGZAngle * Math.PI / 180) +
                       (BM / 2) * Math.tan(maxGZAngle * Math.PI / 180) ** 2 *
                       Math.sin(maxGZAngle * Math.PI / 180);
        GZ = GZAtMax * decayFactor;
      }
    }

    GZ = Math.max(0, GZ);
    const rightingMoment = GZ * 1 * G; // kN-m per tonne displacement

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
export function findMaxGZ(GZCurve: { angle: number; GZ: number }[]): { maxGZ: number; maxGZAngle: number } {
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
 * Find angle of vanishing stability
 */
export function findVanishingStabilityAngle(GZCurve: { angle: number; GZ: number }[]): number {
  for (let i = 1; i < GZCurve.length; i++) {
    if (GZCurve[i].GZ <= 0 && GZCurve[i - 1].GZ > 0) {
      const prev = GZCurve[i - 1];
      const curr = GZCurve[i];
      const ratio = prev.GZ / (prev.GZ - curr.GZ);
      return prev.angle + ratio * (curr.angle - prev.angle);
    }
  }
  return GZCurve[GZCurve.length - 1].angle;
}

/**
 * Calculate area under GZ curve (dynamic stability)
 */
export function calculateAreaUnderGZCurve(GZCurve: { angle: number; GZ: number }[]): number {
  let area = 0;
  for (let i = 1; i < GZCurve.length; i++) {
    const avgGZ = (GZCurve[i - 1].GZ + GZCurve[i].GZ) / 2;
    const deltaAngle = (GZCurve[i].angle - GZCurve[i - 1].angle) * Math.PI / 180;
    area += avgGZ * deltaAngle;
  }
  return area;
}

/**
 * Calculate theoretical roll period
 */
export function calculateRollPeriod(GM: number, beam: number): number {
  if (GM <= 0) return Infinity;
  const k = 0.35 * beam;
  return 2 * Math.PI * Math.sqrt((k * k) / (G * GM));
}

/**
 * Estimate GM from measured roll period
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
 * Get safety verdict based on GM thresholds
 */
export function getVerdict(
  GM: number,
  GM_safe: number,
  GM_caution: number,
  GM_measured?: number,
  sensorConfidence?: number
): { level: 'safe' | 'caution' | 'danger'; confidence: number; message: string; actionAdvice: string; color: string } {
  let effectiveGM = GM;
  let confidence = 1.0;

  if (GM_measured !== undefined && sensorConfidence !== undefined && sensorConfidence > 0.5) {
    const weight = sensorConfidence;
    effectiveGM = weight * GM_measured + (1 - weight) * GM;
    confidence = sensorConfidence;
  }

  let level: 'safe' | 'caution' | 'danger';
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

  return { level, confidence, message, actionAdvice, color };
}

/**
 * Main physics calculation with Wolfson & FSE
 */
export function calculatePhysics(boat: BoatSpec, load: LoadState): PhysicsResult {
  const safeL = Number.isFinite(boat.L) && boat.L > 0 ? boat.L : 6;
  const safeB = Number.isFinite(boat.B) && boat.B > 0 ? boat.B : 1.8;
  const safeT = Number.isFinite(boat.T) && boat.T > 0 ? boat.T : 0.4;
  const safeCb = Number.isFinite(boat.Cb) && boat.Cb > 0 ? Math.min(1, boat.Cb) : 0.5;
  const safeCwp = Number.isFinite(boat.Cwp) && boat.Cwp > 0 ? Math.min(1, boat.Cwp) : 0.72;
  const safeKGBase = Number.isFinite(boat.KG_base) ? Math.max(0, boat.KG_base) : safeT * 0.85;
  const safeTotalWeight = Number.isFinite(load.totalWeight) ? Math.max(0, load.totalWeight) : 0;

  // Lightship displacement & sinkage from load
  const lightshipDisplacement = calculateDisplacement(safeL, safeB, safeT, safeCb);
  const waterplaneArea = calculateWaterplaneArea(safeL, safeB, safeCwp);
  const addedTonnes = safeTotalWeight / 1000;
  const sinkageM = waterplaneArea > 0 ? addedTonnes / (SEAWATER_DENSITY * waterplaneArea) : 0;
  const effectiveDraft = safeT + sinkageM;
  const displacement = Math.max(0.01, lightshipDisplacement + addedTonnes);

  // Molded depth & remaining freeboard
  const depth = Number.isFinite(boat.depth) && (boat.depth ?? 0) > 0 ? (boat.depth as number) : safeT * 1.5;
  const freeboard = Math.max(0, depth - effectiveDraft);
  const isSwamped = !Number.isFinite(effectiveDraft) || effectiveDraft >= depth || safeTotalWeight >= 1e7;
  const overloadDepthM = Number.isFinite(effectiveDraft) ? Math.max(0, effectiveDraft - depth) : depth;

  // Hydrostatic calculations capped at molded depth so KB cannot grow unboundedly underwater
  const hydrostaticDraft = Math.max(0.01, Math.min(Number.isFinite(effectiveDraft) ? effectiveDraft : depth, depth));
  const KB = calculateKB(hydrostaticDraft, safeCb);
  const BM = calculateBM(safeL, safeB, hydrostaticDraft, safeCb, safeCwp);
  const secondMomentWaterplane = calculateSecondMomentWaterplane(safeL, safeB, safeCwp);

  // Free-surface correction (guarded against NaN/Infinity)
  const rawFse = calculateFreeSurfaceCorrection({ ...boat, L: safeL, B: safeB }, load, displacement);
  const freeSurfaceCorrection = Number.isFinite(rawFse) ? Math.max(0, rawFse) : 0;

  // Weight calculations (KG rises by FSE virtual rise, reducing GM before GZ & verdict)
  const safeItems = (load.items ?? []).filter(
    (item) => Number.isFinite(item.totalWeight) && Number.isFinite(item.position?.z) && Number.isFinite(item.position?.y)
  );
  const rawKG = calculateKG(safeItems, safeKGBase, lightshipDisplacement, freeSurfaceCorrection);
  const KG = Number.isFinite(rawKG) ? rawKG : safeKGBase + freeSurfaceCorrection;
  const rawGM = calculateGM(KB, BM, KG);
  // Once hull is swamped (effectiveDraft >= depth) or non-finite, GM collapses <= 0 so it never flips green
  const GM =
    !Number.isFinite(rawGM) || isSwamped
      ? Math.min(-0.05, (Number.isFinite(rawGM) ? rawGM : -0.5) - Math.min(overloadDepthM, 20) * 1.5 - 0.15)
      : rawGM;

  // GZ Curve
  const GZCurve = calculateGZCurve(GM, BM);
  const { maxGZ, maxGZAngle } = findMaxGZ(GZCurve);
  const vanishingStabilityAngle = findVanishingStabilityAngle(GZCurve);
  const areaUnderGZCurve = calculateAreaUnderGZCurve(GZCurve);

  // Roll period
  const radiusOfGyration = calculateRadiusOfGyration(safeB);
  const rollPeriod = calculateRollPeriod(GM, safeB);

  // Wolfson Guidance
  const { HsAmber, HsRed } = calculateWaveHeightThresholds(safeL);
  const wolfson = calculateWolfsonFreeboard(
    { ...boat, L: safeL, B: safeB },
    HsAmber,
    HsRed,
    isSwamped ? 0 : freeboard
  );

  // Static transverse heel angle from off-center load
  let transverseMomentKgM = 0;
  for (const item of safeItems) {
    transverseMomentKgM += item.totalWeight * item.position.y * (safeB / 2);
  }
  const dispKg = Math.max(120, displacement * 1000);
  const rawHeelRad =
    Math.abs(transverseMomentKgM) > 0
      ? Math.atan(transverseMomentKgM / (dispKg * Math.max(0.05, GM)))
      : 0;
  const computedHeel = (rawHeelRad * 180) / Math.PI;
  const staticHeelDeg = Number.isFinite(computedHeel)
    ? Math.max(-45, Math.min(45, computedHeel))
    : 0;
  const absHeelDeg = Math.abs(staticHeelDeg);

  // Verdict (without sensor fusion), factoring swamping, non-finite guards, freeboard loss & excessive static heel
  const baseVerdict = getVerdict(GM, boat.GM_safe, boat.GM_caution);
  let finalVerdict = baseVerdict.level;
  if (
    isSwamped ||
    GM <= 0 ||
    !Number.isFinite(GM) ||
    !Number.isFinite(load.totalWeight) ||
    !Number.isFinite(freeboard) ||
    wolfson.wolfsonZone === 'red' ||
    absHeelDeg > 15
  ) {
    finalVerdict = 'danger';
  } else if (absHeelDeg > 8 && finalVerdict === 'safe') {
    finalVerdict = 'caution';
  }

  return {
    KB,
    BM,
    KG,
    GM,
    displacement,
    lightshipDisplacement,
    effectiveDraft,
    sinkageM,
    waterplaneArea,
    secondMomentWaterplane,
    GZCurve,
    maxGZ,
    maxGZAngle,
    vanishingStabilityAngle,
    areaUnderGZCurve,
    rollPeriod,
    radiusOfGyration,
    staticHeelDeg,
    verdict: finalVerdict,
    confidence: baseVerdict.confidence,
    wolfson: {
      wolfsonZone: wolfson.wolfsonZone,
      HsAmber,
      HsRed,
      freeboardCm: wolfson.freeboardCm,
      minFreeboardCm: wolfson.minFreeboardCm,
      FAmberCm: wolfson.FAmberCm,
      FRedCm: wolfson.FRedCm,
      freeboardMarkPositionM: wolfson.freeboardMarkPositionM,
    },
    freeSurface: {
      correctionM: freeSurfaceCorrection,
      looseCatchOnDeck: load.freeSurfaceOptions?.looseCatchOnDeck || false,
      bilgeWaterDepthCm: load.freeSurfaceOptions?.bilgeWaterDepthCm || 0,
    },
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

  const weight = Math.min(confidence, 0.8);
  const fusedGM = weight * measuredGM + (1 - weight) * calculatedGM;
  const fusedConfidence = 0.5 + 0.5 * confidence;

  return { fusedGM, fusedConfidence };
}

export function validateAgainstSpec(
  physics: PhysicsResult,
  boat: BoatSpec
): { passed: boolean; failures: string[] } {
  if (!boat.GZ_validation || boat.GZ_validation.length === 0) {
    return { passed: true, failures: [] };
  }

  const failures = boat.GZ_validation
    .map(validation => {
      const point = physics.GZCurve.find(p => p.angle === validation.angle);
      return point && point.GZ < validation.GZ_min
        ? `GZ at ${validation.angle}° = ${point.GZ.toFixed(3)}m < required ${validation.GZ_min}m`
        : null;
    })
    .filter((failure): failure is string => failure !== null);

  return { passed: failures.length === 0, failures };
}

export function checkIMOCriteria(
  GM: number,
  displacement: number,
  length: number
): { passed: boolean; issues: string[] } {
  const issues: string[] = [];
  if (GM <= 0.2) issues.push('GM is below the 0.20 m minimum');
  if (GM <= Math.max(0.2, length / 400)) issues.push('GM does not meet the length-based criterion');
  if (displacement <= 0) issues.push('Displacement is invalid');
  return { passed: issues.length === 0, issues };
}

export function getSafetyVerdict(
  GM: number,
  GM_safe: number,
  GM_caution: number
) {
  return getVerdict(GM, GM_safe, GM_caution);
}

/**
 * Generate actionable advice based on load distribution
 */
export function generateActionAdvice(
  load: LoadState,
  physics: PhysicsResult,
  lang: string = 'en'
): string[] {
  const advice: string[] = [];
  const fseOptions = load.freeSurfaceOptions ?? { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 };
  const hasWaterInBottom = fseOptions.bilgeWaterDepthCm > 0 || fseOptions.looseCatchOnDeck;

  if (physics.verdict === 'safe') {
    advice.push(t('tipSafeContinue', lang));
    if (hasWaterInBottom) {
      advice.push(t('tipRemoveWater', lang));
    }
    return advice.slice(0, 2);
  }

  let transverseMoment = 0;
  let longitudinalMoment = 0;

  for (const item of load.items) {
    transverseMoment += item.totalWeight * item.position.y;
    longitudinalMoment += item.totalWeight * item.position.x;
  }

  if (physics.verdict === 'danger' && load.totalWeight > 0) {
    advice.push(t('tipTooHeavy', lang));
  }

  if (hasWaterInBottom || (physics.freeSurface && physics.freeSurface.correctionM > 0.02)) {
    advice.push(t('tipRemoveWater', lang));
  }

  if (Math.abs(transverseMoment) > 50) {
    advice.push(
      transverseMoment > 0
        ? t('tipMoveFromRightToMiddle', lang)
        : t('tipMoveFromLeftToMiddle', lang)
    );
  }

  if (physics.wolfson) {
    if (physics.wolfson.wolfsonZone === 'red') {
      advice.push(t('tipBoatLowInWater', lang));
    } else if (physics.wolfson.wolfsonZone === 'amber') {
      advice.push(t('tipAvoidRoughWaves', lang));
    }
  }

  if (Math.abs(longitudinalMoment) > 100) {
    advice.push(t('tipMoveFrontBack', lang));
  }

  const uniqueAdvice = Array.from(new Set(advice));
  return uniqueAdvice.length > 0 ? uniqueAdvice.slice(0, 2) : [t('tipCheckBalance', lang)];
}

// ===========================================
// PHASE 2: "ShowMath" Formula Helpers
// ===========================================

export interface FormulaExplanation {
  formula: string;
  substituted: string;
  result: string;
  standard: string;
}

/**
 * Generate structured MetaCAD-style formula explanations with live substituted values
 */
export function getFormulaExplanations(
  boat: BoatSpec,
  _load: LoadState,
  physics: PhysicsResult
): {
  GM: FormulaExplanation;
  KB: FormulaExplanation;
  BM: FormulaExplanation;
  KG: FormulaExplanation;
  rollPeriod: FormulaExplanation;
  wolfsonFreeboard: FormulaExplanation;
  freeSurfaceCorrection?: FormulaExplanation;
} {
  const { HsAmber, HsRed } = calculateWaveHeightThresholds(boat.L);
  const deckType = resolveDeckType(boat);
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  const fse = physics.freeSurface?.correctionM ?? 0;
  const solidKG = physics.KG - fse;
  const k = physics.radiusOfGyration;
  const wolfson = physics.wolfson;
  const fRedCm = wolfson?.FRedCm ?? (deckType === 'open' ? 2.6 * (boat.B / boat.L) * HsRed * 100 : (100 * HsAmber * (boat.B / boat.L)) / 2);
  const fAmberCm = wolfson?.FAmberCm;

  const wolfsonSubstituted = deckType === 'open'
    ? `Hs,amber = √(1 + 0.4 × ${boat.L.toFixed(2)}) - 1 = ${HsAmber.toFixed(2)} m; Hs,red = ${HsRed.toFixed(2)} m; F_red = 2.6 × (${boat.B.toFixed(2)} / ${boat.L.toFixed(2)}) × ${HsRed.toFixed(2)} = ${fRedCm.toFixed(1)} cm; Freeboard = ${(wolfson?.freeboardCm ?? 0).toFixed(1)} cm`
    : `Hs,amber = √(1 + 0.4 × ${boat.L.toFixed(2)}) - 1 = ${HsAmber.toFixed(2)} m; F_amber = 100 × ${HsAmber.toFixed(2)} × (${boat.B.toFixed(2)} / ${boat.L.toFixed(2)}) = ${(fAmberCm ?? 0).toFixed(1)} cm; F_red = ${fRedCm.toFixed(1)} cm; Freeboard = ${(wolfson?.freeboardCm ?? 0).toFixed(1)} cm`;

  const fseExplanation: FormulaExplanation | undefined = fse > 0
    ? {
        formula: 'ΔKG_FSE = (ρ × Σi) / Δ, where i = (l × b³) / 12',
        substituted: `ΔKG_FSE = (1025 × Σi) / ${(physics.displacement * 1000).toFixed(0)} kg = ${fse.toFixed(3)} m`,
        result: `${fse.toFixed(3)} m`,
        standard: 'IMO IS Code 2008 / UK MCA MGN 526 (Free-Surface Effect)',
      }
    : undefined;

  return {
    GM: {
      formula: 'GM = KB + BM - KG_solid - ΔKG_FSE',
      substituted: `GM = KB (${physics.KB.toFixed(2)} m) + BM (${physics.BM.toFixed(2)} m) - KG (${solidKG.toFixed(2)} m) - FSE (${fse.toFixed(2)} m) = ${physics.GM.toFixed(2)} m`,
      result: `${physics.GM.toFixed(3)} m`,
      standard: 'IMO Intact Stability (IS) Code 2008, Part A & B',
    },
    KB: {
      formula: 'KB = T_eff × [0.5 + 0.08 × (Cb - 0.5) / 0.2]',
      substituted: `KB = ${effectiveDraft.toFixed(2)} m × [0.5 + 0.08 × (${boat.Cb.toFixed(2)} - 0.5) / 0.2] = ${physics.KB.toFixed(3)} m`,
      result: `${physics.KB.toFixed(3)} m`,
      standard: 'Hydrostatic Center of Buoyancy Approximation (Morrish / Posdunine)',
    },
    BM: {
      formula: 'BM = I_T / ∇ = [(L × B³ / 12) × Cwp] / (L × B × T_eff × Cb)',
      substituted: `BM = ${physics.secondMomentWaterplane.toFixed(3)} m⁴ / ${(boat.L * boat.B * effectiveDraft * boat.Cb).toFixed(3)} m³ = ${physics.BM.toFixed(3)} m`,
      result: `${physics.BM.toFixed(3)} m`,
      standard: 'IMO IS Code 2008 / Transverse Metacentric Radius',
    },
    KG: {
      formula: 'KG_eff = [Σ(mᵢ × zᵢ) / Σmᵢ] + ΔKG_FSE',
      substituted: `KG_eff = ${solidKG.toFixed(3)} m + FSE (${fse.toFixed(3)} m) = ${physics.KG.toFixed(3)} m`,
      result: `${physics.KG.toFixed(3)} m`,
      standard: 'Principle of Moments + Free-Surface Virtual Rise',
    },
    rollPeriod: {
      formula: 'T_roll = 2π × √(k² / (g × GM)), k = 0.35 × B',
      substituted: Number.isFinite(physics.rollPeriod)
        ? `T_roll = 2π × √(${k.toFixed(3)}² / (9.81 × ${physics.GM.toFixed(3)})) = ${physics.rollPeriod.toFixed(2)} s`
        : 'GM ≤ 0 → Vessel lacks positive restoring period (T → ∞)',
      result: Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞',
      standard: 'IMO IS Code 2008 Rolling Period Formula / MARIN Guidelines',
    },
    wolfsonFreeboard: {
      formula: deckType === 'open'
        ? 'Hs,amber = √(1 + 0.4·LOA) - 1; F_red = 2.6 × (B/L) × Hs,red (No Green Zone)'
        : 'Hs,amber = √(1 + 0.4·LOA) - 1; F_amber = 100·Hs,amber·(B/L); F_red = F_amber / 2',
      substituted: wolfsonSubstituted,
      result: `${(wolfson?.freeboardCm ?? 0).toFixed(1)} cm (${(wolfson?.wolfsonZone ?? 'amber').toUpperCase()})`,
      standard: 'UK MCA MGN 526 (F) Wolfson Stability Guidance Method',
    },
    freeSurfaceCorrection: fseExplanation,
  };
}