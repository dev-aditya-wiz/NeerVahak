/**
 * NeerVahak - Complete UK MCA MGN 526 (F) Engine & Knowledge Base
 * Implements all analytical formulas, operational limits, lifting/tank rules,
 * Figure 1 assessment flowchart, and wheelhouse Stability Notice data
 * from MGN 526 (F): Stability Guidance for Fishing Vessels - Using the Wolfson Method.
 */

import type { BoatSpec, PhysicsResult } from './types';
import {
  calculateWaveHeightThresholds,
  calculateMinFreeboard,
  resolveDeckType,
} from './stability';

// ===========================================
// 1. MGN 526 Section 6 Data Rounding Rules
// ===========================================

export function roundWolfsonValues(LOA: number, HsAmber: number, HsRed: number, FAmberCm?: number, FRedCm?: number) {
  // Section 6: Vessels < 8m calculate freeboard to 2 decimal places (m); >= 8m to 1 decimal place (m).
  // Sea states rounded to 1 decimal place (m) for wheelhouse Stability Notice readability.
  const fbDecimals = LOA < 8 ? 2 : 1;
  return {
    HsAmberRounded: Math.round(HsAmber * 10) / 10,
    HsRedRounded: Math.round(HsRed * 10) / 10,
    FAmberCmRounded: FAmberCm !== undefined ? Math.ceil(FAmberCm) : undefined,
    FRedCmRounded: FRedCm !== undefined ? Math.ceil(FRedCm) : undefined,
    freeboardDecimalPlacesM: fbDecimals,
  };
}

// ===========================================
// 2. Annex 1: Stepped / Recessed Deck & MGN 503 20-Mile Limit
// ===========================================

export function calculateAnnex1FreeboardRequirement(
  LOA: number,
  deckType: 'open' | 'decked',
  deckConfiguration: 'continuous' | 'stepped' | 'open' = deckType === 'open' ? 'open' : 'continuous'
): {
  minFreeboardCm: number;
  averageMinFreeboardCm: number;
  stations: string[];
  mgn503ThresholdCm: number;
} {
  if (deckType === 'open' || deckConfiguration === 'open') {
    const minCm = calculateMinFreeboard(LOA, 'open');
    return {
      minFreeboardCm: minCm,
      averageMinFreeboardCm: minCm,
      stations: ['Lowest point of gunwale / capping / wash strake'],
      mgn503ThresholdCm: 40, // 400mm for open boats per Section 6.1 / MGN 503
    };
  }

  if (deckConfiguration === 'stepped') {
    // Annex 1: Stepped, recessed or raised weather deck:
    // Lowest point >= 200mm (<=7m) to 345mm (14.99m), AND 6-station average >= standard continuous deck (300..627mm)
    const steppedMinCm =
      LOA <= 7 ? 20 : Math.min(20 + ((LOA - 7) * (34.5 - 20)) / (14.99 - 7), 34.5);
    const avgMinCm = calculateMinFreeboard(LOA, 'decked');
    return {
      minFreeboardCm: steppedMinCm,
      averageMinFreeboardCm: avgMinCm,
      stations: ['A.P.', '1/6 L from A.P.', '1/3 L from A.P.', 'Amidships', '1/3 L from F.P.', '1/6 L from F.P.', 'F.P.'],
      mgn503ThresholdCm: 30, // 300mm for decked vessels per Section 6.1 / MGN 503
    };
  }

  const continuousMinCm = calculateMinFreeboard(LOA, 'decked');
  return {
    minFreeboardCm: continuousMinCm,
    averageMinFreeboardCm: continuousMinCm,
    stations: ['Lowest point of continuous watertight weather deck'],
    mgn503ThresholdCm: 30,
  };
}

export function checkMgn503OperationalLimit(
  freeboardCm: number,
  deckType: 'open' | 'decked'
): {
  restrictedTo20Miles: boolean;
  thresholdCm: number;
  message: string;
} {
  const thresholdCm = deckType === 'open' ? 40 : 30;
  const restricted = freeboardCm < thresholdCm;
  return {
    restrictedTo20Miles: restricted,
    thresholdCm,
    message: restricted
      ? `Operational freeboard (${freeboardCm.toFixed(1)} cm) is below MGN 503 ${thresholdCm} cm minimum — restrict operations to ≤ 20 miles from a safe haven in favourable weather.`
      : `Meets MGN 503 ${thresholdCm} cm minimum operational freeboard baseline.`,
  };
}

// ===========================================
// 3. Annex 2 §3.1: Full-Stability Wolfson Criterion
// Range * sqrt(RM_max) >= 20 * B * Hs
// ===========================================

export interface WolfsonFullStabilityResult {
  rangeDeg: number;
  rmMaxTonneM: number;
  wolfsonNumber: number; // Range * sqrt(RM_max)
  requiredAmber: number; // 20 * B * Hs_amber
  requiredRed: number;   // 20 * B * Hs_red
  zone: 'green' | 'amber' | 'red';
  HsAmber: number;
  HsRed: number;
}

export function calculateWolfsonFullStability(
  boat: BoatSpec,
  physics: PhysicsResult,
  downfloodingAngleDeg: number = 60,
  heelingMomentTonneM: number = 0
): WolfsonFullStabilityResult {
  const { HsAmber, HsRed } = calculateWaveHeightThresholds(boat.L);
  const deckType = resolveDeckType(boat);

  // Residual range terminated at downflooding angle and reduced by any offset/lifting/wind heeling lever
  const heelLever = physics.displacement > 0 ? heelingMomentTonneM / physics.displacement : 0;
  let maxResidualGZ = 0;
  let residualRange = 0;

  for (const pt of physics.GZCurve) {
    if (pt.angle > downfloodingAngleDeg) break;
    const residualGZ = Math.max(0, pt.GZ - heelLever);
    if (residualGZ > maxResidualGZ) {
      maxResidualGZ = residualGZ;
    }
    if (pt.angle > 0 && residualGZ > 0) {
      residualRange = pt.angle;
    }
  }

  const effectiveRange = Math.min(residualRange, physics.vanishingStabilityAngle, downfloodingAngleDeg);
  const rmMaxTonneM = Math.max(0, physics.displacement * maxResidualGZ);
  const wolfsonNumber = effectiveRange * Math.sqrt(rmMaxTonneM);

  const requiredAmber = 20 * boat.B * HsAmber;
  const requiredRed = 20 * boat.B * HsRed;

  let zone: 'green' | 'amber' | 'red';
  if (deckType === 'open') {
    zone = wolfsonNumber >= requiredRed ? 'amber' : 'red';
  } else {
    if (wolfsonNumber >= requiredAmber) zone = 'green';
    else if (wolfsonNumber >= requiredRed) zone = 'amber';
    else zone = 'red';
  }

  return {
    rangeDeg: effectiveRange,
    rmMaxTonneM,
    wolfsonNumber,
    requiredAmber,
    requiredRed,
    zone,
    HsAmber,
    HsRed,
  };
}

// ===========================================
// 4. MGN 526 §3 / p. 6-7: Derrick Lifting & Snagging Simulator
// Load acts at POINT OF SUSPENSION! Stop if freeboard < 50% upright.
// ===========================================

export interface LiftingSimulationInput {
  liftWeightKg: number;
  suspensionHeightM: number; // height of derrick block/tip above keel
  outreachM: number;         // transverse outreach from centerline
}

export interface LiftingSimulationResult {
  newKG: number;
  deltaKG: number;
  residualGM: number;
  heelAngleDeg: number;
  deckEdgeImmersionCm: number;
  residualFreeboardCm: number;
  uprightFreeboardCm: number;
  freeboardRatioPct: number;
  exceeds50PctRule: boolean;
  deckSubmerged: boolean;
  status: 'safe' | 'caution' | 'danger';
  advice: string;
}

export function simulateDerrickLift(
  boat: BoatSpec,
  physics: PhysicsResult,
  input: LiftingSimulationInput
): LiftingSimulationResult {
  const depth = boat.depth ?? boat.T * 1.5;
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  const uprightFreeboardCm = Math.max(0, (depth - effectiveDraft) * 100);

  if (input.liftWeightKg <= 0) {
    return {
      newKG: physics.KG,
      deltaKG: 0,
      residualGM: physics.GM,
      heelAngleDeg: 0,
      deckEdgeImmersionCm: 0,
      residualFreeboardCm: uprightFreeboardCm,
      uprightFreeboardCm,
      freeboardRatioPct: 100,
      exceeds50PctRule: false,
      deckSubmerged: uprightFreeboardCm <= 0,
      status: 'safe',
      advice: 'No active lifting load.',
    };
  }

  const dispKg = Math.max(100, physics.displacement * 1000);
  // Load acts at point of suspension (MGN 526 p. 6)
  const newDispKg = dispKg + input.liftWeightKg;
  const newKG = (dispKg * physics.KG + input.liftWeightKg * input.suspensionHeightM) / newDispKg;
  const deltaKG = newKG - physics.KG;
  const residualGM = physics.KB + physics.BM - newKG;

  // Added sinkage from lifted mass
  const addedSinkageM =
    physics.waterplaneArea > 0 ? (input.liftWeightKg / 1000) / (1.025 * physics.waterplaneArea) : 0;
  const uprightAfterSinkageCm = Math.max(0, (depth - (effectiveDraft + addedSinkageM)) * 100);

  // Heel angle from suspended outreach moment
  const heelingMomentKgM = input.liftWeightKg * input.outreachM;
  const heelRad =
    residualGM > 0.02
      ? Math.atan(heelingMomentKgM / (newDispKg * residualGM))
      : (45 * Math.PI) / 180;
  const heelAngleDeg = Math.min(60, (heelRad * 180) / Math.PI);

  const deckEdgeImmersionCm = (boat.B / 2) * Math.tan(heelRad) * 100;
  const residualFreeboardCm = uprightAfterSinkageCm - deckEdgeImmersionCm;
  const freeboardRatioPct = uprightFreeboardCm > 0 ? Math.max(0, (residualFreeboardCm / uprightFreeboardCm) * 100) : 0;
  const deckSubmerged = residualFreeboardCm <= 0;
  const exceeds50PctRule = freeboardRatioPct < 50;

  let status: 'safe' | 'caution' | 'danger' = 'safe';
  let advice = 'Within lifting margin. Keep suspension point as low as possible.';
  if (deckSubmerged || residualGM <= boat.GM_caution) {
    status = 'danger';
    advice = 'STOP LIFTING IMMEDIATELY — Deck edge submerged or GM critical. Jettison/buoy snagged gear (MGN 526 p. 7).';
  } else if (exceeds50PctRule || residualGM <= boat.GM_safe) {
    status = 'caution';
    advice = 'CAUTION — Freeboard reduced below 50% of upright freeboard (MGN 526 rule of thumb). Lower derrick block & bring warp inboard.';
  }

  return {
    newKG,
    deltaKG,
    residualGM,
    heelAngleDeg,
    deckEdgeImmersionCm,
    residualFreeboardCm,
    uprightFreeboardCm,
    freeboardRatioPct,
    exceeds50PctRule,
    deckSubmerged,
    status,
    advice,
  };
}

// ===========================================
// 5. MGN 526 p. 5 & p. 8: Tank & Hopper Longitudinal Subdivision
// Splitting width B into n equal longitudinal bays reduces i by 1 / n²!
// ===========================================

export interface TankSubdivisionResult {
  undividedDeltaKGM: number;
  subdividedDeltaKGM: number;
  reductionPct: number;
  divisions: number;
}

export function calculateSubdividedFSE(
  tankLengthM: number,
  tankBreadthM: number,
  displacementTonnes: number,
  divisions: number = 1,
  fluidDensityKgM3: number = 1025
): TankSubdivisionResult {
  const n = Math.max(1, Math.round(divisions));
  const dispKg = Math.max(100, displacementTonnes * 1000);
  const iUndivided = (tankLengthM * Math.pow(tankBreadthM, 3)) / 12;
  const iSubdivided = iUndivided / (n * n);

  const undividedDeltaKGM = (fluidDensityKgM3 * iUndivided) / dispKg;
  const subdividedDeltaKGM = (fluidDensityKgM3 * iSubdivided) / dispKg;
  const reductionPct = n > 1 ? (1 - 1 / (n * n)) * 100 : 0;

  return {
    undividedDeltaKGM,
    subdividedDeltaKGM,
    reductionPct,
    divisions: n,
  };
}

// ===========================================
// 6. Annex 2 Figure 1: Assessment & Guidance Flowchart Classifier
// ===========================================

export interface Figure1FlowchartInput {
  loaUnder15m: boolean;
  newUnder12mPostOct2017: boolean;
  towing: boolean;
  warpPullOver10Tonnes: boolean;
  lifting: boolean;
  beamTrawler: boolean;
}

export interface Figure1FlowchartOutput {
  requiresStabilityBooklet: boolean;
  requiresFreeboardMark: boolean;
  complyMinCriteria: boolean;
  requiresWarpTensionMonitoring: boolean;
  requiresHeelTestMonitoring: boolean;
  requiresStabilityNotice: boolean;
  summary: string;
}

export function evaluateFigure1Flowchart(input: Figure1FlowchartInput): Figure1FlowchartOutput {
  // Per MGN 526 Annex 2 Fig 1 & Sec 1:
  // Vessels >= 15m LOA or >= 12m RL to <15m LOA built after 23 Oct 2017 require Stability Booklet.
  const requiresStabilityBooklet = !input.loaUnder15m || input.newUnder12mPostOct2017;
  let requiresFreeboardMark = false;
  let complyMinCriteria = false;
  let requiresWarpTensionMonitoring = false;

  if (!requiresStabilityBooklet) {
    if (input.towing && input.warpPullOver10Tonnes && input.newUnder12mPostOct2017) {
      complyMinCriteria = true;
    } else if (input.towing && !input.warpPullOver10Tonnes) {
      requiresFreeboardMark = true;
    } else if (!input.towing && input.lifting) {
      requiresFreeboardMark = true;
    } else if (!input.towing && !input.lifting) {
      requiresFreeboardMark = true;
    } else {
      complyMinCriteria = true;
    }
  } else {
    if (input.lifting && input.beamTrawler && input.newUnder12mPostOct2017) {
      requiresWarpTensionMonitoring = true;
    }
  }

  const summaryParts: string[] = [];
  if (requiresStabilityBooklet) summaryParts.push('Approved Stability Information Booklet');
  if (requiresFreeboardMark) summaryParts.push('Wolfson Freeboard Guidance Mark (25% LOA from stern)');
  if (complyMinCriteria) summaryParts.push('Comply with Minimum Stability Criteria');
  if (requiresWarpTensionMonitoring) summaryParts.push('Warp Tension Monitoring');
  summaryParts.push('Heel Test for Condition Monitoring (MGN 503)');
  summaryParts.push('Wheelhouse Wolfson Stability Notice');

  return {
    requiresStabilityBooklet,
    requiresFreeboardMark,
    complyMinCriteria,
    requiresWarpTensionMonitoring,
    requiresHeelTestMonitoring: true,
    requiresStabilityNotice: true,
    summary: summaryParts.join(' + '),
  };
}

// ===========================================
// 7. Complete MGN 526 (F) Structured Knowledge Base (Sections 1-7 & Annexes)
// ===========================================

export interface Mgn526Section {
  id: string;
  sectionRef: string;
  title: string;
  keyPoints: string[];
  criticalWarning?: string;
}

export const MGN_526_SECTIONS: Mgn526Section[] = [
  {
    id: 'modifications',
    sectionRef: 'MGN 526 §1.6 & §3.2 (MSN 1871)',
    title: 'Modifications & Cumulative Weight Growth',
    keyPoints: [
      'Substantial modifications must be investigated and approved by the Maritime Authority before changes.',
      'Watch out for: fitting a lighter replacement engine, bigger/higher winches or net drums, shelter decks, taller derricks/gantries, bigger cranes, fish hoppers, tipping doors, or deck processing gear.',
      'Do NOT simply add ballast to counter top-weight modifications — it dangerously reduces reserve freeboard.',
      'Repeat Heel Test / Roll Test (MGN 503) before & after modifications using identical test weights.',
    ],
    criticalWarning: 'Never offset high deck additions simply by adding bottom ballast without checking freeboard.',
  },
  {
    id: 'watertight',
    sectionRef: 'MGN 526 §3.2 (Doors, Hatches & Watertight Integrity)',
    title: 'Watertight Integrity & Water Freeing',
    keyPoints: [
      'Keep external doors, hatches, and watertight openings closed at sea unless actively in use.',
      'Maintain hull, deck, windows, hatches, and seawater pipework; inspect pipework regularly for leaks.',
      'Keep seacocks accessible and maintained so they can be closed rapidly in an emergency.',
      'Install and regularly test bilge water alarms and bilge pumps in every watertight compartment.',
      'Keep ALL scuppers and freeing ports open and clear of obstructions — never block or close them.',
    ],
    criticalWarning: 'Blocked freeing ports trap water on deck, causing rapid free-surface rise in KG and capsize.',
  },
  {
    id: 'freesurface',
    sectionRef: 'MGN 526 §3.2 & p. 5, 8 (Free-Surface Effect)',
    title: 'Free-Surface Effect: Liquids, Catch & Tanks',
    keyPoints: [
      'Water or loose bulk fish on deck shifts to the low side when heeled, raising the effective Centre of Gravity (G).',
      'Install longitudinal pound boards on deck and dividers inside hoppers until catch is boxed or bagged and stowed below.',
      'Use two or more small tanks rather than one wide tank; orient longest dimension fore-and-aft and shortest athwartships.',
      'Adding longitudinal watertight subdivisions cuts tank free-surface inertia by 1/n² (2 bays = 75% reduction).',
    ],
    criticalWarning: 'If water cannot escape over the bulwark, KG rises sharply as the vessel heels.',
  },
  {
    id: 'lifting',
    sectionRef: 'MGN 526 §3.2 & p. 6-7 (Lifting, Snagging & Towing)',
    title: 'Lifting Weights, Snagging & Towing',
    keyPoints: [
      'A suspended load acts at the POINT OF SUSPENSION (derrick/block tip), even when the load is just above deck or water.',
      'Keep suspension points and towing points as low and far inboard as possible; never exceed SWL.',
      'Rule of thumb: STOP any lifting operation if residual freeboard drops below 50% of upright freeboard.',
      'Before freeing snagged gear: muster crew on deck wearing PFDs/lifejackets, prepare quick-release winch/rope attachments, and keep axe/angle grinder/bolt cutters to hand.',
      'If lift exceeds safe limits, buoy and jettison the gear for later recovery.',
    ],
    criticalWarning: 'A snagged trawl or high derrick lift can overwhelm any vessel regardless of static GM.',
  },
  {
    id: 'overloading',
    sectionRef: 'MGN 526 §4, §5 & §6 (Overloading & Roll Period)',
    title: 'Overloading, Roll Period & MGN 503 Limits',
    keyPoints: [
      'EVERY vessel can capsize if overloaded — check annual drafts/freeboards for cumulative weight growth.',
      'Common misconception: a slow roll is NOT safer. A fast roll feels stiffer (higher GM), whereas a lengthening roll period means the vessel is becoming tender/less stable.',
      'MGN 503 Minimum Operational Freeboard: 400 mm (40 cm) for open boats; 300 mm (30 cm) for decked vessels. Vessels below these limits must stay within 20 miles of a safe haven in favourable weather.',
      'Stow catch below in the fish hold as soon as practicable rather than leaving weight high on deck.',
    ],
  },
  {
    id: 'legal',
    sectionRef: 'MGN 526 §1.11, §2 & §7 (Legal & Wheelhouse Notice)',
    title: 'Legal Responsibilities & Wheelhouse Stability Notice',
    keyPoints: [
      'Under Health & Safety at Work Regulations, owners and skippers owe a legal duty for safe work systems, stowage, and crew training (whether crew are share fishermen or not).',
      'Display the traffic-light Wolfson Stability Notice prominently in the wheelhouse and paint contrasting Freeboard Marks on both sides at 25% LOA forward from the stern.',
      'Recommended training: Fishermen Stability Awareness course (Seafish / approved training providers).',
    ],
  },
];
