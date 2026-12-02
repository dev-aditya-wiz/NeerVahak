/**
 * NeerVahak - Physics Engine
 * Core vessel stability calculations for traditional Indian fishing craft
 * All calculations run client-side, zero dependencies
 * Now using enhanced stability.ts with Wolfson (MGN 526) & Free-Surface Effect
 */

import {
  calculatePhysics as stabilityCalculatePhysics,
  fuseGM,
  generateActionAdvice,
  validateAgainstSpec,
  estimateGMFromRollPeriod,
  calculateRollPeriod,
  calculateRadiusOfGyration,
  calculateKB,
  calculateBM,
  calculateDisplacement,
  calculateWaterplaneArea,
  calculateSecondMomentWaterplane,
  calculateKG,
  calculateGM,
  calculateGZCurve,
  findMaxGZ,
  findVanishingStabilityAngle,
  calculateAreaUnderGZCurve,
  getVerdict,
  calculateWaveHeightThresholds,
  calculateMinFreeboard,
  calculateWolfsonFreeboard,
  getFreeboardMarkDimensions,
  calculateFreeSurfaceCorrection,
  getFormulaExplanations,
  resolveDeckType,
} from './stability';

// Re-export all functions for backward compatibility
export {
  calculateKB,
  calculateBM,
  calculateDisplacement,
  calculateWaterplaneArea,
  calculateSecondMomentWaterplane,
  calculateKG,
  calculateGM,
  calculateGZCurve,
  findMaxGZ,
  findVanishingStabilityAngle,
  calculateAreaUnderGZCurve,
  calculateRollPeriod,
  estimateGMFromRollPeriod,
  calculateRadiusOfGyration,
  getVerdict,
  fuseGM,
  stabilityCalculatePhysics as calculatePhysics,
  validateAgainstSpec,
  generateActionAdvice,
  calculateWaveHeightThresholds,
  calculateMinFreeboard,
  calculateWolfsonFreeboard,
  getFreeboardMarkDimensions,
  calculateFreeSurfaceCorrection,
  getFormulaExplanations,
  resolveDeckType,
};

export function calculateRollPeriodSimple(GM: number, beam: number): number {
  if (GM <= 0.05) return 8.0; // minimum practical roll period for very low GM
  return calculateRollPeriod(GM, beam);
}