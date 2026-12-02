/**
 * NeerVahak - Parametric Naval CAD Geometry, Cross Curves (KN) & STL Export
 * Zero external dependencies; runs 100% client-side for real-time 3D hull sculpting.
 */

import * as THREE from 'three';
import type { BoatSpec, PhysicsResult } from './types';

export interface LinesPlanData {
  profile: { x: number; keelY: number; sheerY: number; waterlineY: number }[];
  halfBreadthWaterlines: { label: string; points: { x: number; halfB: number }[] }[];
  bodyStations: { label: string; points: { z: number; y: number }[] }[];
}

export interface NavalHydrostaticsExtended {
  tpcTonnesPerCm: number;
  bmLongitudinalM: number;
  gmLongitudinalM: number;
  mct1CmTonneM: number;
  wettedSurfaceM2: number;
  knCurve: { angle: number; KN: number; GZ: number }[];
}

/**
 * Compute extended MetaCAD-style hydrostatics & Cross Curves (KN)
 * KN(θ) = GZ(θ) + KG * sin(θ)
 */
export function calculateExtendedHydrostatics(
  boat: BoatSpec,
  physics: PhysicsResult
): NavalHydrostaticsExtended {
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  const volume = Math.max(0.01, boat.L * boat.B * effectiveDraft * boat.Cb);

  // Tonnes per cm immersion
  const tpcTonnesPerCm = (1.025 * physics.waterplaneArea) / 100;

  // Longitudinal second moment of waterplane I_L ≈ (B * L^3 / 12) * Cwp^2
  const iLong = (boat.B * Math.pow(boat.L, 3) * Math.pow(boat.Cwp, 2)) / 12;
  const bmLongitudinalM = iLong / volume;
  const gmLongitudinalM = physics.KB + bmLongitudinalM - physics.KG;
  const mct1CmTonneM = (physics.displacement * Math.max(0.1, gmLongitudinalM)) / (100 * Math.max(0.5, boat.L));

  // Mumford wetted surface area approximation
  const wettedSurfaceM2 = 1.7 * boat.L * effectiveDraft + volume / Math.max(0.05, effectiveDraft);

  const knAngles = [10, 20, 30, 40, 50, 60];
  const knCurve = knAngles.map((angle) => {
    const pt = physics.GZCurve.find((p) => p.angle === angle);
    const gz = pt ? pt.GZ : 0;
    const kn = gz + physics.KG * Math.sin((angle * Math.PI) / 180);
    return { angle, KN: kn, GZ: gz };
  });

  return {
    tpcTonnesPerCm,
    bmLongitudinalM,
    gmLongitudinalM,
    mct1CmTonneM,
    wettedSurfaceM2,
    knCurve,
  };
}

/**
 * Evaluate parametric hull point in keel-base coordinates:
 * u: 0 (bow, -L/2) .. 1 (stern, +L/2)
 * v: 0 (keel, y=0) .. 1 (sheer/gunwale, y≈depth)
 * side: -1 (port) or +1 (starboard)
 */
export function evaluateHullPoint(
  boat: BoatSpec,
  u: number,
  v: number,
  side: 1 | -1
): { x: number; y: number; z: number } {
  const L = boat.L;
  const B = boat.B;
  const depth = boat.depth ?? boat.T * 1.5;
  const bowFlare = boat.bowFlare ?? 0.35;
  const sternType = boat.sternType ?? (boat.id === 'dugout_canoe' || boat.id === 'plank_vallam' ? 'double_ended' : 'transom');

  const x = (u - 0.5) * L;

  if (boat.id === 'coracle') {
    const theta = u * Math.PI * 2;
    const phi = v * (Math.PI / 2);
    const r = (B / 2) * Math.sin(phi);
    return {
      x: r * Math.cos(theta),
      y: depth * (1 - Math.cos(phi)),
      z: r * Math.sin(theta),
    };
  }

  // Sheer rise at bow & slight rise at stern
  const sheerRise = depth * (0.18 * Math.pow(Math.max(0, 1 - 2 * u), 2) + 0.05 * Math.pow(Math.max(0, 2 * u - 1), 2));
  const localDepth = depth + sheerRise;
  const y = v * localDepth;

  // Longitudinal beam envelope
  let beamEnv: number;
  const fullness = Math.max(0.45, Math.min(0.95, boat.Cwp));
  if (sternType === 'transom') {
    // Full parabolic forward, retaining ~65% beam at transom stern (u=1)
    if (u < 0.55) {
      beamEnv = Math.pow(Math.sin((u / 0.55) * (Math.PI / 2)), 0.85 / fullness);
    } else {
      const aftT = (u - 0.55) / 0.45;
      beamEnv = 1 - 0.32 * Math.pow(aftT, 1.8);
    }
  } else {
    beamEnv = Math.pow(Math.sin(u * Math.PI), 0.75 / fullness);
  }

  // Vertical section shape (deadrise + bilge fullness from Cb + bow flare)
  const bilgeExp = Math.max(0.28, 0.75 - (boat.Cb - 0.5) * 0.8);
  const sectionEnv = Math.pow(v, bilgeExp);
  const flareBoost = 1 + bowFlare * 0.25 * Math.pow(1 - u, 1.5) * v;

  const halfBreadth = (B / 2) * beamEnv * sectionEnv * flareBoost;
  const z = side * Math.min(B * 0.55, Math.max(0, halfBreadth));

  return { x, y, z };
}

/**
 * Build a clean lofted THREE.BufferGeometry hull mesh for 3D CAD rendering and STL export.
 */
export function buildLoftedHullGeometry(
  boat: BoatSpec,
  uSteps: number = 28,
  vSteps: number = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  if (boat.id === 'coracle') {
    const geom = new THREE.SphereGeometry(boat.B / 2, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const depth = boat.depth ?? boat.T * 1.5;
    geom.scale(1, depth / Math.max(0.1, boat.B / 2), 1);
    geom.translate(0, depth, 0);
    return geom;
  }

  const cols = vSteps + 1;
  const rows = uSteps + 1;

  // Starboard grid (index offset 0), Port grid (offset rows * cols)
  for (const side of [1, -1] as const) {
    for (let i = 0; i <= uSteps; i++) {
      const u = i / uSteps;
      for (let j = 0; j <= vSteps; j++) {
        const v = j / vSteps;
        const pt = evaluateHullPoint(boat, u, v, side);
        positions.push(pt.x, pt.y, pt.z);
      }
    }
  }

  const buildSideTriangles = (baseOffset: number, flipWinding: boolean) => {
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < vSteps; j++) {
        const a = baseOffset + i * cols + j;
        const b = baseOffset + (i + 1) * cols + j;
        const c = baseOffset + (i + 1) * cols + (j + 1);
        const d = baseOffset + i * cols + (j + 1);

        if (flipWinding) {
          indices.push(a, d, b);
          indices.push(b, d, c);
        } else {
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }
    }
  };

  buildSideTriangles(0, false);
  buildSideTriangles(rows * cols, true);

  // Close deck if decked, or transom at u = 1
  const sternType = boat.sternType ?? (boat.id === 'dugout_canoe' || boat.id === 'plank_vallam' ? 'double_ended' : 'transom');
  if (sternType === 'transom') {
    const stbdSternStart = uSteps * cols;
    const portSternStart = rows * cols + uSteps * cols;
    for (let j = 0; j < vSteps; j++) {
      const s0 = stbdSternStart + j;
      const s1 = stbdSternStart + j + 1;
      const p0 = portSternStart + j;
      const p1 = portSternStart + j + 1;
      indices.push(s0, p0, s1);
      indices.push(s1, p0, p1);
    }
  }

  if (boat.deckType === 'decked') {
    for (let i = 0; i < uSteps; i++) {
      const s0 = i * cols + vSteps;
      const s1 = (i + 1) * cols + vSteps;
      const p0 = rows * cols + i * cols + vSteps;
      const p1 = rows * cols + (i + 1) * cols + vSteps;
      indices.push(s0, s1, p0);
      indices.push(s1, p1, p0);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Compute 2D Naval Lines Plan (Profile, Half-Breadth Waterlines, Body Plan Stations)
 */
export function generateLinesPlan(boat: BoatSpec, effectiveDraft: number = boat.T): LinesPlanData {
  const profile: LinesPlanData['profile'] = [];
  const uSamples = 24;
  for (let i = 0; i <= uSamples; i++) {
    const u = i / uSamples;
    const keel = evaluateHullPoint(boat, u, 0, 1);
    const sheer = evaluateHullPoint(boat, u, 1, 1);
    profile.push({
      x: keel.x,
      keelY: keel.y,
      sheerY: sheer.y,
      waterlineY: effectiveDraft,
    });
  }

  const depth = boat.depth ?? boat.T * 1.5;
  const wlFractions = [0.25, 0.5, 0.75, 1.0];
  const halfBreadthWaterlines = wlFractions.map((vFrac) => {
    const pts: { x: number; halfB: number }[] = [];
    for (let i = 0; i <= uSamples; i++) {
      const u = i / uSamples;
      const pt = evaluateHullPoint(boat, u, vFrac, 1);
      pts.push({ x: pt.x, halfB: pt.z });
    }
    return {
      label: `WL ${(vFrac * depth).toFixed(2)}m`,
      points: pts,
    };
  });

  const stationUs = [0.15, 0.35, 0.5, 0.7, 0.9];
  const bodyStations = stationUs.map((uVal) => {
    const pts: { z: number; y: number }[] = [];
    for (let j = 0; j <= 10; j++) {
      const v = j / 10;
      const pt = evaluateHullPoint(boat, uVal, v, 1);
      pts.push({ z: pt.z, y: pt.y });
    }
    return {
      label: `${Math.round(uVal * 100)}% LOA`,
      points: pts,
    };
  });

  return { profile, halfBreadthWaterlines, bodyStations };
}

/**
 * Export parametric hull BufferGeometry as an ASCII STL file string (100% offline).
 */
export function generateHullSTL(boat: BoatSpec): string {
  const geometry = buildLoftedHullGeometry(boat, 28, 10);
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const pos = nonIndexed.getAttribute('position');

  const lines: string[] = [`solid ${boat.id || 'neervahak_hull'}`];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);

    ab.subVectors(b, a);
    ac.subVectors(c, a);
    normal.crossVectors(ab, ac).normalize();
    if (!Number.isFinite(normal.x)) normal.set(0, 1, 0);

    lines.push(`  facet normal ${normal.x.toFixed(6)} ${normal.y.toFixed(6)} ${normal.z.toFixed(6)}`);
    lines.push('    outer loop');
    lines.push(`      vertex ${a.x.toFixed(5)} ${a.y.toFixed(5)} ${a.z.toFixed(5)}`);
    lines.push(`      vertex ${b.x.toFixed(5)} ${b.y.toFixed(5)} ${b.z.toFixed(5)}`);
    lines.push(`      vertex ${c.x.toFixed(5)} ${c.y.toFixed(5)} ${c.z.toFixed(5)}`);
    lines.push('    endloop');
    lines.push('  endfacet');
  }

  lines.push(`endsolid ${boat.id || 'neervahak_hull'}`);
  geometry.dispose();
  if (nonIndexed !== geometry) nonIndexed.dispose();

  return lines.join('\n');
}
