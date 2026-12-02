/**
 * NeerVahak - Vessel.js Integration Adapter
 * Bridge between NeerVahak boat models & Vessel.js physics library
 */

import { Ship } from '../vesseljs/vessel.js';
import type { BoatSpec, LoadState, PhysicsResult } from './types';
import { calculatePhysics as fallbackCalculatePhysics } from './physics';

/**
 * Generates a Vessel.js compatible specification object from NeerVahak BoatSpec & LoadState
 */
export function createVesselSpec(boat: BoatSpec, load: LoadState) {
  const L = boat.L;
  const B = boat.B;
  const T = boat.T;
  const Depth = boat.depth ?? boat.T * 1.5;

  // Normalized waterlines [0..1] and stations [0..1] expected by Vessel.js Hull.js
  const waterlines = [0, 0.25, 0.5, 0.75, 1.0];
  const stations = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];

  // Normalized half-breadth table [0..1] (Hull.js multiplies by 0.5 * BOA)
  const table: number[][] = [];
  for (let wlIdx = 0; wlIdx < waterlines.length; wlIdx++) {
    const wlRatio = waterlines[wlIdx];
    const row: number[] = [];

    for (let stIdx = 0; stIdx < stations.length; stIdx++) {
      const st = stations[stIdx];
      const lengthFactor = Math.sin(st * Math.PI);
      const heightFactor = Math.pow(Math.max(0.05, wlRatio), 0.35);
      const halfBreadthNorm = lengthFactor * heightFactor * (boat.Cwp / 0.75);
      row.push(Math.max(0, Math.min(1, halfBreadthNorm)));
    }
    table.push(row);
  }

  const baseObjects = [
    {
      id: 'cargo_base',
      boxDimensions: { length: L * 0.3, breadth: B * 0.6, height: 0.4 },
      weightInformation: {
        contentDensity: 1000,
        volumeCapacity: 0.5,
        lightweight: 0,
      },
    },
    {
      id: 'crew_base',
      boxDimensions: { length: 0.5, breadth: 0.5, height: 1.0 },
      weightInformation: {
        contentDensity: 1000,
        volumeCapacity: 0,
        lightweight: 70,
      },
    },
  ];

  // Derived Objects (Placed load items)
  const derivedObjects = load.items.map((item, index) => ({
    id: `item_${index}_${item.id}`,
    baseObject: item.type === 'crew' ? 'crew_base' : 'cargo_base',
    referenceState: {
      xCentre: L * 0.5 + item.position.x * (L * 0.4),
      yCentre: item.position.y * (B * 0.4),
      zBase: boat.KG_base + item.position.z * 0.5,
    },
    affiliations: { group: item.type },
  }));

  return {
    attributes: {
      LOA: L,
      BOA: B,
      Depth: Depth,
    },
    structure: {
      hull: {
        attributes: {
          LOA: L,
          BOA: B,
          Depth: Depth,
          APP: 0,
        },
        halfBreadths: {
          waterlines: waterlines,
          stations: stations,
          table: table,
        },
      },
      decks: {},
      bulkheads: {},
    },
    baseObjects,
    derivedObjects,
    designState: {
      calculationParameters: {
        K: 0.032,
        speed: 6,
        Draft_design: T,
        LWL_design: L * 0.95,
        Cb_design: boat.Cb,
      },
      objectOverrides: {},
    },
  };
}

/**
 * Calculates stability using vessel.js library, falling back to analytical formulas if needed
 */
export function calculateVesselJsPhysics(boat: BoatSpec, load: LoadState): PhysicsResult {
  const fallback = fallbackCalculatePhysics(boat, load);

  try {
    const spec = createVesselSpec(boat, load);
    const ship = new Ship(spec);
    const vResult = ship.calculateStability();

    const isValid =
      vResult &&
      Number.isFinite(vResult.GMt) &&
      Number.isFinite(vResult.KB) &&
      Number.isFinite(vResult.BMt) &&
      vResult.KB > 0 &&
      vResult.BMt > 0 &&
      vResult.GMt > -5 &&
      vResult.GMt < 10;

    if (isValid) {
      // Vessel.js mass is in kg -> convert to tonnes; apply our FSE correction if active
      const fse = fallback.freeSurface?.correctionM ?? 0;
      const adjustedGM = vResult.GMt - fse;
      return {
        ...fallback,
        KB: vResult.KB,
        BM: vResult.BMt,
        KG: (vResult.KG || fallback.KG) + fse,
        GM: adjustedGM,
        displacement: vResult.w?.mass ? vResult.w.mass / 1000 : fallback.displacement,
      };
    }
  } catch {
    // Clean fallback to analytical engine
  }

  return fallback;
}
