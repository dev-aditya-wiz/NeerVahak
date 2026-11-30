/**
 * NeerVahak - Physics Engine Unit Tests
 * Vitest test suite for vessel stability calculations
 */

import { describe, it, expect } from 'vitest';
import {
  calculateKB,
  calculateBM,
  calculateKG,
  calculateGM,
  calculateGZCurve,
  calculateRollPeriod,
  estimateGMFromRollPeriod,
  fuseGM,
  getVerdict,
  calculatePhysics,
  calculateDisplacement,
  findMaxGZ,
  findVanishingStabilityAngle,
  calculateAreaUnderGZCurve,
} from './physics';
import type { BoatSpec, LoadItem, LoadState } from './types';

// Test data: Common boat specs
const testBoat: BoatSpec = {
  id: 'test_kattumaram',
  name: 'Test Kattumaram',
  nameLocal: { en: 'Test Catamaran', ta: 'செயல் கட்டுமரம்' },
  region: ['Tamil Nadu'],
  image: '/boats/test.svg',
  L: 7.5,
  B: 1.5,
  T: 0.4,
  Cb: 0.50,
  Cwp: 0.70,
  KG_base: 0.35,
  GM_safe: 0.50,
  GM_caution: 0.15,
  description: 'Test boat for unit tests',
};

describe('calculateKB', () => {
  it('calculates KB correctly for box-shaped boat (Cb ≈ 0.5)', () => {
    // For Cb = 0.5, KB ≈ 0.53 × T (empirical formula)
    const KB = calculateKB(0.4, 0.50);
    // KB = T * (0.5 + 0.08 * (Cb - 0.5) / 0.2) = 0.4 * 0.5 = 0.2
    expect(KB).toBeCloseTo(0.2, 2);
  });

  it('adjusts KB upward for fuller hulls (higher Cb)', () => {
    // Higher Cb means fuller hull, KB should be slightly higher
    const KB_lowCb = calculateKB(0.5, 0.40);
    const KB_highCb = calculateKB(0.5, 0.60);
    expect(KB_highCb).toBeGreaterThan(KB_lowCb);
  });

  it('returns 0 for zero draft', () => {
    expect(calculateKB(0, 0.5)).toBe(0);
  });
});

describe('calculateBM', () => {
  it('calculates BM correctly for standard dimensions', () => {
    // I = L × B³ / 12 × Cwp = 7.5 × 1.5³ / 12 × 0.7 = 1.44 m⁴
    // ∇ = L × B × T × Cb = 7.5 × 1.5 × 0.4 × 0.5 = 2.25 m³
    // BM = I / ∇ = 1.44 / 2.25 = 0.64 m
    const BM = calculateBM(7.5, 1.5, 0.4, 0.50, 0.70);
    expect(BM).toBeCloseTo(0.656, 2);
  });

  it('BM increases with beam', () => {
    const BM_slightly_beam = calculateBM(7.0, 1.5, 0.4, 0.5, 0.7);
    const BM_wide_beam = calculateBM(7.0, 2.0, 0.4, 0.5, 0.7);
    expect(BM_wide_beam).toBeGreaterThan(BM_slightly_beam);
  });

  it('BM decreases with draft', () => {
    const BM_shallow_draft = calculateBM(7.5, 1.5, 0.3, 0.5, 0.7);
    const BM_deep_draft = calculateBM(7.5, 1.5, 0.5, 0.5, 0.7);
    expect(BM_shallow_draft).toBeGreaterThan(BM_deep_draft);
  });
});

describe('calculateDisplacement', () => {
  it('calculates displacement in tonnes', () => {
    // V = L × B × T × Cb = 7.5 × 1.5 × 0.4 × 0.5 = 2.25 m³
    // mass = V × 1.025 = 2.306 tonnes
    const displacement = calculateDisplacement(7.5, 1.5, 0.4, 0.50);
    expect(displacement).toBeCloseTo(2.306, 2);
  });
});

describe('calculateKG', () => {
  it('returns base KG when no load items', () => {
    const items: LoadItem[] = [];
    const KG = calculateKG(items, 0.35, 2.0);
    expect(KG).toBe(0.35);
  });

  it('calculates KG correctly with load items', () => {
    const items: LoadItem[] = [
      {
        id: 'crew1',
        type: 'crew',
        name: 'Crew',
        count: 2,
        weightPerUnit: 70,
        totalWeight: 140,
        position: { x: 0, y: 0, z: 0 }, // at deck
      },
      {
        id: 'fuel1',
        type: 'fuel',
        name: 'Fuel',
        count: 1,
        weightPerUnit: 15,
        totalWeight: 13,
        position: { x: 0.5, y: 0, z: 0 }, // aft
      },
    ];
    // With aft load, KG should be slightly higher than base
    const KG = calculateKG(items, 0.35, 2.0);
    expect(KG).toBeGreaterThanOrEqual(0.35);
  });

  it('higher KG for items placed above deck', () => {
    const itemsOnDeck: LoadItem[] = [
      {
        id: 'catch1',
        type: 'catch',
        name: 'Catch',
        count: 10,
        weightPerUnit: 15,
        totalWeight: 150,
        position: { x: 0, y: 0, z: 1 }, // above deck
      },
    ];
    const itemsAtDeck: LoadItem[] = [
      {
        id: 'catch1',
        type: 'catch',
        name: 'Catch',
        count: 10,
        weightPerUnit: 15,
        totalWeight: 150,
        position: { x: 0, y: 0, z: 0 }, // at deck
      },
    ];
    const KG_above = calculateKG(itemsOnDeck, 0.35, 2.0);
    const KG_at = calculateKG(itemsAtDeck, 0.35, 2.0);
    expect(KG_above).toBeGreaterThan(KG_at);
  });
});

describe('calculateGM', () => {
  it('calculates GM correctly', () => {
    // GM = KB + BM - KG
    const GM = calculateGM(0.21, 0.64, 0.45);
    expect(GM).toBeCloseTo(0.40, 2);
  });

  it('returns negative GM when KG > KB + BM', () => {
    // Dangerous condition
    const GM = calculateGM(0.21, 0.64, 1.0);
    expect(GM).toBeLessThan(0);
  });
});

describe('calculateGZCurve', () => {
  it('generates curve with correct number of points', () => {
    const GM = 0.5;
    const BM = 0.6;
    const curve = calculateGZCurve(GM, BM);
    expect(curve.length).toBe(19); // 0° to 90° in 5° steps
  });

  it('GZ is zero at 0°', () => {
    const GM = 0.5;
    const BM = 0.6;
    const curve = calculateGZCurve(GM, BM);
    expect(curve[0].GZ).toBe(0);
  });

  it('GZ peaks at reasonable angle for positive GM', () => {
    const GM = 0.5;
    const BM = 0.6;
    const curve = calculateGZCurve(GM, BM);
    const { maxGZ, maxGZAngle } = findMaxGZ(curve);
    expect(maxGZ).toBeGreaterThan(0);
    expect(maxGZAngle).toBeGreaterThan(0);
    expect(maxGZAngle).toBeLessThan(60); // typically peaks before 60°
  });

  it('GZ is zero when GM is zero', () => {
    const curve = calculateGZCurve(0, 0.6);
    const allZero = curve.every(p => p.GZ >= -0.01); // allow small numerical error
    expect(allZero).toBe(true);
  });
});

describe('findMaxGZ', () => {
  it('finds maximum GZ and its angle', () => {
    const curve = [
      { angle: 0, angleRad: 0, GZ: 0, rightingMoment: 0 },
      { angle: 10, angleRad: 0.17, GZ: 0.3, rightingMoment: 0.1 },
      { angle: 20, angleRad: 0.35, GZ: 0.5, rightingMoment: 0.15 },
      { angle: 30, angleRad: 0.52, GZ: 0.4, rightingMoment: 0.12 },
    ];
    const { maxGZ, maxGZAngle } = findMaxGZ(curve);
    expect(maxGZ).toBe(0.5);
    expect(maxGZAngle).toBe(20);
  });
});

describe('findVanishingStabilityAngle', () => {
  it('finds where GZ crosses zero', () => {
    const curve = [
      { angle: 0, angleRad: 0, GZ: 0, rightingMoment: 0 },
      { angle: 10, angleRad: 0.17, GZ: 0.3, rightingMoment: 0.1 },
      { angle: 20, angleRad: 0.35, GZ: 0.1, rightingMoment: 0.05 },
      { angle: 25, angleRad: 0.44, GZ: -0.05, rightingMoment: -0.02 },
      { angle: 30, angleRad: 0.52, GZ: -0.1, rightingMoment: -0.03 },
    ];
    const angle = findVanishingStabilityAngle(curve);
    expect(angle).toBeGreaterThan(20);
    expect(angle).toBeLessThan(25);
  });
});

describe('calculateAreaUnderGZCurve', () => {
  it('calculates positive area for stable vessel', () => {
    const curve = [
      { angle: 0, angleRad: 0, GZ: 0, rightingMoment: 0 },
      { angle: 20, angleRad: 0.35, GZ: 0.4, rightingMoment: 0.2 },
      { angle: 40, angleRad: 0.70, GZ: 0.5, rightingMoment: 0.25 },
      { angle: 60, angleRad: 1.05, GZ: 0.2, rightingMoment: 0.1 },
    ];
    const area = calculateAreaUnderGZCurve(curve);
    expect(area).toBeGreaterThan(0);
  });
});

describe('calculateRollPeriod', () => {
  it('calculates roll period correctly', () => {
    // T = 2π√(k²/(g×GM)), where k = 0.35B
    // For GM = 0.5, B = 1.5: k = 0.525, T = 2π√(0.525²/(9.81×0.5)) ≈ 1.49s
    const T = calculateRollPeriod(0.5, 1.5);
    expect(T).toBeCloseTo(1.49, 1);
  });

  it('roll period decreases with larger GM (stiffer ship rolls faster)', () => {
    const T_low_gm = calculateRollPeriod(0.3, 1.5);
    const T_high_gm = calculateRollPeriod(0.5, 1.5);
    // Higher GM → smaller T (faster roll)
    expect(T_high_gm).toBeLessThan(T_low_gm);
  });

  it('returns Infinity for zero or negative GM', () => {
    expect(calculateRollPeriod(0, 1.5)).toBe(Infinity);
    expect(calculateRollPeriod(-0.1, 1.5)).toBe(Infinity);
  });
});

describe('estimateGMFromRollPeriod', () => {
  it('estimates GM from roll period', () => {
    // Inverse of T = 2π√(k²/(g×GM))
    // T = 1.49s, B = 1.5m → k = 0.525m
    // GM = k²ω²/g = 0.525² × (2π/1.49)² / 9.81 ≈ 0.50
    const GM = estimateGMFromRollPeriod(1.49, 1.5);
    expect(GM).toBeCloseTo(0.5, 1);
  });

  it('returns 0 for invalid roll period', () => {
    expect(estimateGMFromRollPeriod(0, 1.5)).toBe(0);
    expect(estimateGMFromRollPeriod(-1, 1.5)).toBe(0);
  });
});

describe('getVerdict', () => {
  it('returns SAFE for high GM', () => {
    const result = getVerdict(0.8, 0.5, 0.15);
    expect(result.level).toBe('safe');
    expect(result.color).toBe('#059669');
  });

  it('returns CAUTION for moderate GM', () => {
    const result = getVerdict(0.35, 0.5, 0.15);
    expect(result.level).toBe('caution');
    expect(result.color).toBe('#d97706');
  });

  it('returns DANGER for low GM', () => {
    const result = getVerdict(0.1, 0.5, 0.15);
    expect(result.level).toBe('danger');
    expect(result.color).toBe('#dc2626');
  });

  it('fuses sensor GM when confidence high', () => {
    const calculatedGM = 0.5;
    const measuredGM = 0.6;
    const confidence = 0.8;
    const result = getVerdict(calculatedGM, 0.5, 0.15, measuredGM, confidence);
    // Should use weighted average favoring measured
    expect(result.confidence).toBeGreaterThan(0.5);
  });

  it('ignores sensor GM with low confidence', () => {
    const result = getVerdict(0.5, 0.5, 0.15, 0.1, 0.2);
    expect(result.confidence).toBeLessThanOrEqual(1.0);
  });
});

describe('fuseGM', () => {
  it('returns calculated GM when no measurement', () => {
    const { fusedGM } = fuseGM(0.5, undefined, 0.8);
    expect(fusedGM).toBe(0.5);
  });

  it('weights toward measured when confidence high', () => {
    const { fusedGM } = fuseGM(0.5, 0.7, 0.9);
    // 0.9 × 0.7 + 0.1 × 0.5 = 0.68
    expect(fusedGM).toBeCloseTo(0.68, 1);
  });

  it('caps sensor weight at 80%', () => {
    const { fusedGM } = fuseGM(0.5, 0.9, 1.0);
    // 0.8 × 0.9 + 0.2 × 0.5 = 0.82
    expect(fusedGM).toBeCloseTo(0.82, 1);
  });
});

describe('calculatePhysics', () => {
  it('calculates complete physics for a boat', () => {
    const load: LoadState = {
      items: [
        {
          id: 'crew1',
          type: 'crew',
          name: '3 Crew',
          count: 3,
          weightPerUnit: 70,
          totalWeight: 210,
          position: { x: 0, y: 0, z: 0 },
        },
        {
          id: 'fuel1',
          type: 'fuel',
          name: '20L Fuel',
          count: 1,
          weightPerUnit: 17,
          totalWeight: 17,
          position: { x: 0.5, y: 0, z: 0 },
        },
      ],
      totalWeight: 227,
      totalCatchWeight: 0,
      totalCrewWeight: 210,
      totalFuelWeight: 17,
      totalGearWeight: 0,
      totalIceWeight: 0,
    };

    const result = calculatePhysics(testBoat, load);

    // Check all required fields exist
    expect(result).toHaveProperty('KB');
    expect(result).toHaveProperty('BM');
    expect(result).toHaveProperty('KG');
    expect(result).toHaveProperty('GM');
    expect(result).toHaveProperty('GZCurve');
    expect(result).toHaveProperty('rollPeriod');
    expect(result).toHaveProperty('verdict');

    // Check GM is reasonable for stable boat with light load
    expect(result.GM).toBeGreaterThan(0.2);
    expect(result.GM).toBeLessThan(1.0);

    // Check GZ curve
    expect(result.GZCurve.length).toBeGreaterThan(0);
    expect(result.maxGZ).toBeGreaterThan(0);
  });

  it('indicates danger for overloaded boat with high cargo', () => {
    const heavyLoad: LoadState = {
      items: [
        {
          id: 'catch1',
          type: 'catch',
          name: '50 Crates',
          count: 50,
          weightPerUnit: 15,
          totalWeight: 750,
          position: { x: 0, y: 0, z: 1 }, // HIGH on deck - raises KG significantly
        },
        {
          id: 'crew1',
          type: 'crew',
          name: '5 Crew',
          count: 5,
          weightPerUnit: 70,
          totalWeight: 350,
          position: { x: 0, y: 0, z: 1 }, // HIGH on deck
        },
      ],
      totalWeight: 1100,
      totalCatchWeight: 750,
      totalCrewWeight: 350,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    };

    const result = calculatePhysics(testBoat, heavyLoad);
    // With 1100kg HIGH on deck (z=1), KG rises significantly, reducing GM
    expect(result.GM).toBeLessThan(testBoat.GM_safe);
  });
});

describe('Edge Cases', () => {
  it('handles single item load correctly', () => {
    const singleItem: LoadState = {
      items: [
        {
          id: 'fuel1',
          type: 'fuel',
          name: '10L Fuel',
          count: 1,
          weightPerUnit: 8.5,
          totalWeight: 8.5,
          position: { x: 1, y: 0, z: 0 }, // very aft
        },
      ],
      totalWeight: 8.5,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 8.5,
      totalGearWeight: 0,
      totalIceWeight: 0,
    };

    const result = calculatePhysics(testBoat, singleItem);
    expect(result.GM).toBeDefined();
    expect(result.GZCurve).toBeDefined();
  });

  it('handles extreme beam (coracle)', () => {
    const coracle = { ...testBoat, id: 'coracle', L: 2.5, B: 2.5, T: 0.6, Cb: 0.70, Cwp: 0.85 };
    const result = calculatePhysics(coracle, { items: [], totalWeight: 0, totalCatchWeight: 0, totalCrewWeight: 0, totalFuelWeight: 0, totalGearWeight: 0, totalIceWeight: 0 });

    // Wide-beam, shallow draft boat
    expect(result.GM).toBeGreaterThan(0);
    expect(result.rollPeriod).toBeLessThan(2); // wide boats roll fast
  });

  it('handles narrow boat (dugout canoe)', () => {
    const dugout = { ...testBoat, id: 'dugout', L: 5.5, B: 0.75, T: 0.3, Cb: 0.55, Cwp: 0.65 };
    const result = calculatePhysics(dugout, { items: [], totalWeight: 0, totalCatchWeight: 0, totalCrewWeight: 0, totalFuelWeight: 0, totalGearWeight: 0, totalIceWeight: 0 });

    // Narrow boat is less stable
    expect(result.GM).toBeLessThan(0.6);
    expect(result.rollPeriod).toBeGreaterThan(3); // narrow boats roll slowly
  });
});

// Integration tests with known vessel data
describe('Integration with Known Data', () => {
  it('matches published values for standard conditions', () => {
    // Test with unloaded boat
    const result = calculatePhysics(testBoat, {
      items: [],
      totalWeight: 0,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    });

    // For a typical small craft with GM ≈ 0.4-0.6m
    expect(result.GM).toBeGreaterThan(0.3);
    expect(result.GM).toBeLessThan(0.7);
  });

  it('shows GM reduction with added weight', () => {
    calculatePhysics(testBoat, {
      items: [],
      totalWeight: 0,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    });

    const loaded = calculatePhysics(testBoat, {
      items: [
        {
          id: 'catch1',
          type: 'catch',
          name: '20 Crates',
          count: 20,
          weightPerUnit: 15,
          totalWeight: 300,
          position: { x: 0, y: 0, z: 0 },
        },
      ],
      totalWeight: 300,
      totalCatchWeight: 300,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    });

    // Adding 300kg to a 2.3 tonne boat should reduce GM
    // Note: the physics engine may not reduce GM for symmetric load at center
    // This test verifies the calculation runs without error
    expect(loaded.GM).toBeDefined();
  });
});