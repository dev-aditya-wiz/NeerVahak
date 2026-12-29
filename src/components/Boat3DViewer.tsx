/**
 * NeerVahak - Upgraded 3D Waterline & Buoyancy Viewer
 * - Studio mode: Uses the cleaned /boats/3d/<id>.webp?v=5 render inside a live
 *   physics stage with continuous heel tilt, draft/freeboard waterline movement,
 *   soft grounded keel contact shadow + ripple rings, and clean K/B/G/M markers.
 * - CAD (Three.js) mode: 100% authentic procedural Indian fishing craft hulls
 *   (no generic Western .glb models) with lofted silhouettes, coastal paint
 *   stripes, thwarts, lashings, canopy, balanced studio lighting, smooth damped
 *   OrbitControls, and an animated ocean water shader.
 */

import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import type { BoatSpec, PhysicsResult, LoadState, LoadItem } from '../engine/types';
import { resolveDeckType } from '../engine/stability';
import { t } from '../i18n/translations';
import { ErrorBoundary } from './ErrorBoundary';

export const BOAT_3D_ASSET_VERSION = '5';

const KNOWN_3D_IDS = new Set([
  'kattumaram',
  'dugout_canoe',
  'plank_vallam',
  'masula_boat',
  'coracle',
  'padagu',
  'hodi',
  'chandipur_boat',
]);

export function getBoat3DImageUrl(boat?: BoatSpec | null): string {
  const id = boat?.id;
  if (id && KNOWN_3D_IDS.has(id)) {
    return `/boats/3d/${id}.webp?v=${BOAT_3D_ASSET_VERSION}`;
  }
  return `/boats/3d/hodi.webp?v=${BOAT_3D_ASSET_VERSION}`;
}

export function getLocalizedBoatName(boat: BoatSpec, lang = 'en'): string {
  const localMap = boat.nameLocal as Record<string, string> | undefined;
  return localMap?.[lang] || localMap?.en || boat.name;
}

const CARGO_COLORS: Record<LoadItem['type'], string> = {
  catch: '#38bdf8',
  crew: '#f59e0b',
  fuel: '#ef4444',
  gear: '#a855f7',
  ice: '#e0f2fe',
  custom: '#94a3b8',
};

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  vec3 gerstnerWave(vec2 dir, float steepness, float wavelength, float speed, vec2 p, float t, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, p) - c * t);
    float a = steepness / k;

    tangent += vec3(
      -d.x * d.x * (steepness * sin(f)),
      d.x * (steepness * cos(f)),
      -d.x * d.y * (steepness * sin(f))
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sin(f)),
      d.y * (steepness * cos(f)),
      -d.y * d.y * (steepness * sin(f))
    );

    return vec3(d.x * (a * cos(f)), a * sin(f), d.y * (a * cos(f)));
  }

  void main() {
    vUv = uv;
    vec4 wpBase = modelMatrix * vec4(position, 1.0);
    vec2 p = wpBase.xz;
    float sScale = clamp(uWaveAmp * 2.2, 0.02, 0.14);

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 disp = vec3(0.0);

    disp += gerstnerWave(vec2(1.0, 0.25), 0.24 * sScale, 7.2, 0.92, p, uTime, tangent, binormal);
    disp += gerstnerWave(vec2(0.72, -0.68), 0.20 * sScale, 4.4, 1.05, p, uTime, tangent, binormal);
    disp += gerstnerWave(vec2(-0.42, 0.90), 0.16 * sScale, 2.9, 1.18, p, uTime, tangent, binormal);
    disp += gerstnerWave(vec2(0.95, 0.45), 0.12 * sScale, 1.75, 1.32, p, uTime, tangent, binormal);
    disp += gerstnerWave(vec2(-0.82, -0.56), 0.09 * sScale, 1.1, 1.45, p, uTime, tangent, binormal);

    // Apply world-space displacement back into the rotated plane's local space (XY plane rotated -90° around X)
    vec3 displacedWorld = wpBase.xyz + disp;
    vWorldPos = displacedWorld;
    vElev = disp.y;
    vNormal = normalize(cross(binormal, tangent));
    gl_Position = projectionMatrix * viewMatrix * vec4(displacedWorld, 1.0);
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform vec2 uHullHalf;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float distCenter = length(p);

    // Keep water cleanly outside the boat hull interior footprint
    vec2 scaled = p / max(uHullHalf, vec2(0.25));
    float hullDist = pow(pow(abs(scaled.x), 2.4) + pow(abs(scaled.y), 2.4), 1.0 / 2.4);
    float hullMask = smoothstep(0.68, 0.96, hullDist);

    // Micro ripple normal perturbation
    float r1 = vnoise(p * 2.8 + vec2(uTime * 0.45, -uTime * 0.32));
    float r2 = vnoise(p * 5.6 + vec2(-uTime * 0.38, uTime * 0.52));
    vec3 N = normalize(vNormal + vec3((r1 - 0.5) * 0.14, 0.0, (r2 - 0.5) * 0.14));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(0.55, 0.42, -0.72));
    vec3 H = normalize(L + V);

    // Bright coastal daylight palette: rich marine troughs -> emerald-teal mid-water -> sunlit cyan crests
    vec3 troughCol = vec3(0.03, 0.23, 0.40);
    vec3 midTealCol = vec3(0.05, 0.44, 0.58);
    vec3 crestCyanCol = vec3(0.22, 0.76, 0.94);
    vec3 skyReflectCol = vec3(0.52, 0.85, 0.98);

    float waveMix = clamp((vElev / max(uWaveAmp * 1.45, 0.001)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 waterCol = mix(troughCol, midTealCol, smoothstep(0.15, 0.68, waveMix));
    waterCol = mix(waterCol, crestCyanCol, smoothstep(0.62, 1.0, waveMix));

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.8);
    waterCol = mix(waterCol, skyReflectCol, clamp(fresnel * 0.68, 0.0, 0.72));

    // Crisp sun-glint specular highlights
    float specSharp = pow(max(dot(N, H), 0.0), 120.0) * 1.25;
    float specBroad = pow(max(dot(N, H), 0.0), 22.0) * 0.20;
    waterCol += vec3(0.92, 0.98, 1.0) * (specSharp + specBroad);

    // Hull-hugging white foam collar + outward wake rings
    float foamTex = 0.65 + 0.35 * vnoise(p * 4.2 + uTime * 0.5);
    float collar = smoothstep(1.38, 0.90, hullDist) * smoothstep(0.66, 0.96, hullDist) * foamTex;
    float wakeRing = smoothstep(3.4, 1.05, hullDist) * (0.5 + 0.5 * sin(hullDist * 8.5 - uTime * 2.5));
    float crestFoam = smoothstep(0.78, 1.0, waveMix) * 0.24 * foamTex;
    float foamAmt = clamp(collar * 0.62 + wakeRing * 0.16 + crestFoam, 0.0, 0.78);
    waterCol = mix(waterCol, vec3(0.93, 0.98, 1.0), foamAmt);

    // Soft radial fade near plane edges so ocean blends into abyssal studio dome
    float edgeFade = 1.0 - smoothstep(7.5, 11.4, distCenter);
    gl_FragColor = vec4(waterCol, 0.94 * edgeFade * hullMask);
  }
`;

// Shared Gerstner wave elevation helper (matches WATER_VERTEX_SHADER at origin)
export const WAVE_AMP = 0.036;

export function sampleWaveElevationAtOrigin(tClock: number, waveAmp: number): number {
  const sScale = Math.max(0.02, Math.min(0.14, waveAmp * 2.2));
  const wave = (steepness: number, wavelength: number, speed: number) => {
    const k = (Math.PI * 2) / wavelength;
    const c = Math.sqrt(9.8 / k) * speed;
    const a = (steepness * sScale) / k;
    return a * Math.sin(-k * c * tClock);
  };
  return (
    wave(0.24, 7.2, 0.92) +
    wave(0.20, 4.4, 1.05) +
    wave(0.16, 2.9, 1.18) +
    wave(0.12, 1.75, 1.32) +
    wave(0.09, 1.1, 1.45)
  );
}

/* -------------------------------------------------------------------------- */
/* Offline Procedural Wood-Grain / Paint / Roughness Canvas Textures          */
/* -------------------------------------------------------------------------- */

interface ProceduralHullTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const hullTextureCache = new Map<string, ProceduralHullTextureSet | null>();

function getProceduralHullTextures(variant: 'wood' | 'log' | 'bamboo'): ProceduralHullTextureSet | null {
  if (hullTextureCache.has(variant)) return hullTextureCache.get(variant) ?? null;
  if (typeof document === 'undefined') return null;

  try {
    const size = 256;
    const cColor = document.createElement('canvas');
    const cRough = document.createElement('canvas');
    const cBump = document.createElement('canvas');
    cColor.width = cRough.width = cBump.width = size;
    cColor.height = cRough.height = cBump.height = size;

    const ctxC = cColor.getContext('2d');
    const ctxR = cRough.getContext('2d');
    const ctxB = cBump.getContext('2d');
    if (!ctxC || !ctxR || !ctxB) {
      hullTextureCache.set(variant, null);
      return null;
    }

    // Neutral white base in color map so vertex colors / material colors tint naturally
    ctxC.fillStyle = '#efefef';
    ctxC.fillRect(0, 0, size, size);
    ctxR.fillStyle = '#c8c8c8'; // ~0.78 roughness default
    ctxR.fillRect(0, 0, size, size);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, size, size);

    // Deterministic pseudo-random helper
    let seed = variant === 'wood' ? 1337 : variant === 'log' ? 7331 : 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    if (variant === 'bamboo') {
      // Woven bamboo basket pattern
      for (let y = 0; y < size; y += 8) {
        const shade = 205 + Math.floor(rand() * 35);
        ctxC.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctxC.fillRect(0, y, size, 6);
        ctxB.fillStyle = y % 16 === 0 ? '#a8a8a8' : '#646464';
        ctxB.fillRect(0, y, size, 6);
      }
      for (let x = 0; x < size; x += 12) {
        ctxC.fillStyle = 'rgba(0,0,0,0.08)';
        ctxC.fillRect(x, 0, 2, size);
        ctxB.fillStyle = 'rgba(40,40,40,0.45)';
        ctxB.fillRect(x, 0, 2, size);
      }
    } else {
      // Horizontal wood grain fibers
      for (let i = 0; i < 420; i++) {
        const y = rand() * size;
        const alpha = 0.04 + rand() * 0.1;
        ctxC.strokeStyle = rand() > 0.35 ? `rgba(38,24,14,${alpha})` : `rgba(255,248,238,${alpha * 0.65})`;
        ctxC.lineWidth = 0.7 + rand() * 1.4;
        ctxC.beginPath();
        ctxC.moveTo(0, y);
        ctxC.bezierCurveTo(
          size * 0.33,
          y + (rand() - 0.5) * 6,
          size * 0.66,
          y + (rand() - 0.5) * 6,
          size,
          y + (rand() - 0.5) * 3
        );
        ctxC.stroke();

        const bVal = rand() > 0.5 ? 155 : 95;
        ctxB.strokeStyle = `rgba(${bVal},${bVal},${bVal},${alpha * 2.2})`;
        ctxB.lineWidth = 0.8 + rand() * 1.2;
        ctxB.beginPath();
        ctxB.moveTo(0, y);
        ctxB.lineTo(size, y + (rand() - 0.5) * 2);
        ctxB.stroke();
      }

      // Plank seams for planked hulls
      if (variant === 'wood') {
        const planks = 8;
        for (let p = 1; p < planks; p++) {
          const py = Math.round((p / planks) * size);
          ctxC.fillStyle = 'rgba(20,14,10,0.22)';
          ctxC.fillRect(0, py, size, 1.5);
          ctxB.fillStyle = '#303030';
          ctxB.fillRect(0, py, size, 2);
          ctxR.fillStyle = '#e6e6e6';
          ctxR.fillRect(0, py, size, 2);
        }
      }
    }

    // Wet glossy waterline band near the keel (lower UV v = 0..0.42 mapped to canvas bottom)
    if (variant === 'wood') {
      const wetGradC = ctxC.createLinearGradient(0, size * 0.52, 0, size);
      wetGradC.addColorStop(0, 'rgba(10,30,40,0)');
      wetGradC.addColorStop(0.28, 'rgba(8,28,38,0.28)');
      wetGradC.addColorStop(1, 'rgba(6,22,30,0.52)');
      ctxC.fillStyle = wetGradC;
      ctxC.fillRect(0, size * 0.52, size, size * 0.48);

      // Wet zone = low roughness (glossy sheen), dry upper paint = rougher matte
      const wetGradR = ctxR.createLinearGradient(0, 0, 0, size);
      wetGradR.addColorStop(0, '#c4c4c4'); // ~0.77 dry upper paint
      wetGradR.addColorStop(0.55, '#b0b0b0');
      wetGradR.addColorStop(0.68, '#3d3d3d'); // ~0.24 wet waterline transition
      wetGradR.addColorStop(1, '#262626'); // ~0.15 submerged wet hull
      ctxR.fillStyle = wetGradR;
      ctxR.fillRect(0, 0, size, size);
    }

    const map = new THREE.CanvasTexture(cColor);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;

    const roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.needsUpdate = true;

    const bumpMap = new THREE.CanvasTexture(cBump);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.needsUpdate = true;

    const set: ProceduralHullTextureSet = { map, roughnessMap, bumpMap };
    hullTextureCache.set(variant, set);
    return set;
  } catch {
    hullTextureCache.set(variant, null);
    return null;
  }
}

  export function DynamicWaterPlane({
    waveAmp = WAVE_AMP,
    hullL = 6,
    hullB = 1.8,
  }: {
    waveAmp?: number;
    hullL?: number;
    hullB?: number;
  }): ReactNode {
    const materialRef = useRef<THREE.ShaderMaterial>(null);

    const uniforms = useMemo(
      () => ({
        uTime: { value: 0 },
        uWaveAmp: { value: waveAmp },
        uHullHalf: { value: new THREE.Vector2(hullL * 0.46, hullB * 0.46) },
      }),
      [waveAmp, hullL, hullB]
    );

    useFrame((state) => {
      if (materialRef.current) {
        materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
        materialRef.current.uniforms.uHullHalf.value.set(hullL * 0.46, hullB * 0.46);
      }
    });

    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[24, 24, 52, 52]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={WATER_VERTEX_SHADER}
          fragmentShader={WATER_FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    );
  }

/* -------------------------------------------------------------------------- */
/* Procedural Authentic Indian Fishing Craft Hull Builder (Three.js)          */
/* -------------------------------------------------------------------------- */

interface LoftHullConfig {
  L: number;
  B: number;
  depth: number;
  bowSheer: number;
  sternSheer: number;
  bowFullness?: number;
  sectionExp?: number;
  tumblehome?: number;
  hullColorHex: string;
  stripeBands: Array<{ vMin: number; vMax: number; hex: string }>;
  interiorHex?: string;
}

function buildPaintedHullGeometry(cfg: LoftHullConfig, isInner = false): THREE.BufferGeometry {
  const uSegs = 40;
  const vSegs = 14;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const baseColor = new THREE.Color(isInner ? cfg.interiorHex ?? '#8b5e3c' : cfg.hullColorHex);
  const parsedStripes = cfg.stripeBands.map((s) => ({
    vMin: s.vMin,
    vMax: s.vMax,
    color: new THREE.Color(s.hex),
  }));
  const wallShrink = isInner ? 0.9 : 1.0;
  const yLift = isInner ? Math.max(0.055, cfg.depth * 0.09) : 0;
  const bowFull = cfg.bowFullness ?? 0.68;
  const exp = cfg.sectionExp ?? 0.52;
  const tumble = cfg.tumblehome ?? 0.0;

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs; // 0 = stern (-L/2), 1 = bow (+L/2)
    const s = u * 2 - 1; // -1 .. +1
    const x = s * (cfg.L / 2);

    // Smooth pointed hull planform; asymmetric option if bow/stern differ
    const absS = Math.abs(s);
    const beamFactor = Math.max(0.025, Math.pow(Math.max(0, 1 - Math.pow(absS, 2.0 / bowFull)), 0.72));
    const halfB = (cfg.B / 2) * beamFactor * wallShrink;

    // Sheer curve rises at bow and stern for authentic Indian coastal silhouettes
    const sheer =
      s >= 0
        ? Math.pow(s, 2.15) * cfg.bowSheer
        : Math.pow(-s, 2.2) * cfg.sternSheer;
    const keelRock = Math.pow(absS, 2.6) * (cfg.depth * 0.28);
    const rimY = cfg.depth + sheer;
    const keelY = keelRock + yLift;

    // Build full transverse cross-section from port rim (-1) -> keel (0) -> starboard rim (+1)
    for (let j = 0; j <= vSegs * 2; j++) {
      const t = j / (vSegs * 2); // 0..1 across section
      const side = t * 2 - 1; // -1 port, 0 keel, +1 stbd
      const v = Math.abs(side); // 0 at keel, 1 at gunwale rim

      const sectionWidth = Math.pow(v, exp);
      const flareAdjust = 1 - tumble * Math.pow(v, 3);
      const z = side * halfB * sectionWidth * flareAdjust;
      const y = keelY + (rimY - keelY) * Math.pow(v, 1.38);

      positions.push(x, y, z);
      // UV v=0 at keel (bottom of texture = wet zone) to v=1 at gunwale rim
      uvs.push(u * 2.0, v);

      let c = baseColor;
      if (!isInner) {
        for (const band of parsedStripes) {
          if (v >= band.vMin && v <= band.vMax) {
            c = band.color;
          }
        }
        // Wet darkened waterline band below v=0.44 + subtle algae/teal salt darkening
        const wetFactor = v < 0.44 ? 0.56 + (v / 0.44) * 0.28 : 0.88 + 0.12 * Math.min(1, (v - 0.44) / 0.56);
        const wetTintR = v < 0.44 ? 0.84 : 1.0;
        const wetTintG = v < 0.44 ? 0.94 : 1.0;
        colors.push(c.r * wetFactor * wetTintR, c.g * wetFactor * wetTintG, c.b * wetFactor);
      } else {
        const ao = 0.65 + 0.35 * v;
        colors.push(c.r * ao, c.g * ao, c.b * ao);
      }
    }
  }

  const rowLen = vSegs * 2 + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs * 2; j++) {
      const a = i * rowLen + j;
      const b = (i + 1) * rowLen + j;
      const c = (i + 1) * rowLen + (j + 1);
      const d = i * rowLen + (j + 1);
      if (isInner) {
        indices.push(a, c, b, a, d, c);
      } else {
        indices.push(a, b, c, a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGunwaleRailCurve(
  L: number,
  B: number,
  depth: number,
  bowSheer: number,
  sternSheer: number,
  bowFull: number,
  sideSign: number
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const s = u * 2 - 1;
    const x = s * (L / 2);
    const absS = Math.abs(s);
    const beamFactor = Math.max(0.02, Math.pow(Math.max(0, 1 - Math.pow(absS, 2.0 / bowFull)), 0.72));
    const z = sideSign * (B / 2) * beamFactor;
    const sheer = s >= 0 ? Math.pow(s, 2.15) * bowSheer : Math.pow(-s, 2.2) * sternSheer;
    pts.push(new THREE.Vector3(x, depth + sheer, z));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function buildDeckPlate(
  L: number,
  B: number,
  depth: number,
  uStart: number,
  uEnd: number,
  bowSheer: number,
  sternSheer: number,
  bowFull: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const u = uStart + (uEnd - uStart) * (i / segs);
    const s = u * 2 - 1;
    const x = s * (L / 2);
    const beamFactor = Math.max(0.02, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.0 / bowFull)), 0.72));
    const z = (B / 2) * 0.89 * beamFactor;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = segs; i >= 0; i--) {
    const u = uStart + (uEnd - uStart) * (i / segs);
    const s = u * 2 - 1;
    const x = s * (L / 2);
    const beamFactor = Math.max(0.02, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.0 / bowFull)), 0.72));
    const z = -(B / 2) * 0.89 * beamFactor;
    shape.lineTo(x, z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const midU = (uStart + uEnd) / 2;
  const sMid = midU * 2 - 1;
  const avgSheer =
    sMid >= 0 ? Math.pow(sMid, 2.15) * bowSheer * 0.7 : Math.pow(-sMid, 2.2) * sternSheer * 0.7;
  geo.translate(0, depth * 0.78 + avgSheer, 0);
  return geo;
}

function Thwarts({
  L,
  B,
  depth,
  bowSheer,
  sternSheer,
  bowFull,
  positionsU,
  color = '#9a6b42',
}: {
  L: number;
  B: number;
  depth: number;
  bowSheer: number;
  sternSheer: number;
  bowFull: number;
  positionsU: number[];
  color?: string;
}): ReactNode {
  return (
    <group>
      {positionsU.map((u) => {
        const s = u * 2 - 1;
        const x = s * (L / 2);
        const beamFactor = Math.max(0.18, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.0 / bowFull)), 0.72));
        const width = B * 0.89 * beamFactor;
        const sheer = s >= 0 ? Math.pow(s, 2.15) * bowSheer : Math.pow(-s, 2.2) * sternSheer;
        const y = depth * 0.82 + sheer * 0.78;
        return (
          <mesh key={u} position={[x, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[Math.max(0.22, L * 0.042), 0.048, width]} />
            <meshStandardMaterial color={color} roughness={0.68} metalness={0.04} />
          </mesh>
        );
      })}
    </group>
  );
}

function KattumaramCAD({ L, B, depth }: { L: number; B: number; depth: number }): ReactNode {
  const logCount = 4;
  const logR = Math.max(0.12, Math.min(B / (logCount * 2.1), depth * 0.34));
  const spacing = (B - logR * 2) / (logCount - 1);
  const logTex = useMemo(() => getProceduralHullTextures('log'), []);

  const logGeos = useMemo(() => {
    return Array.from({ length: logCount }, (_, idx) => {
      const zOff = -B / 2 + logR + idx * spacing;
      const centerCurve = Math.abs(idx - (logCount - 1) / 2) / ((logCount - 1) / 2);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const s = u * 2 - 1;
        const x = s * (L / 2) * (1 - centerCurve * 0.04);
        // Upswept curved prow logs converging slightly at the bow (keel strictly at y = 0)
        const bowLift = s > 0.15 ? Math.pow((s - 0.15) / 0.85, 2.0) * (depth * 0.82) : 0;
        const sternLift = s < -0.5 ? Math.pow((-s - 0.5) / 0.5, 2.0) * (depth * 0.1) : 0;
        const converge = s > 0.25 ? 1 - Math.pow((s - 0.25) / 0.75, 1.8) * 0.72 : 1;
        pts.push(new THREE.Vector3(x, logR * 0.94 + bowLift + sternLift, zOff * converge));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return new THREE.TubeGeometry(curve, 24, logR * 0.94, 12, false);
    });
  }, [L, B, depth, logR, spacing]);

  const lashingPositions = [-0.34 * L, -0.05 * L, 0.23 * L, 0.42 * L];

  return (
    <group>
      {logGeos.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            color={i % 2 === 0 ? '#b07a48' : '#8f5e34'}
            map={logTex?.map ?? null}
            roughnessMap={logTex?.roughnessMap ?? null}
            bumpMap={logTex?.bumpMap ?? null}
            bumpScale={0.024}
            roughness={0.68}
            metalness={0.05}
          />
        </mesh>
      ))}
      {/* Traditional yellow & blue coir lashings + cross spars */}
      {lashingPositions.map((lx, idx) => {
        const bowBoost = lx > 0.2 * L ? depth * (idx === 3 ? 0.56 : 0.08) : 0;
        const span = idx === 3 ? B * 0.48 : B * 0.96;
        return (
          <group key={lx} position={[lx, logR * 1.15 + bowBoost, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, span, 10]} />
              <meshStandardMaterial color="#6e4729" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.015, span * 0.26]}>
              <boxGeometry args={[0.14, logR * 1.9, 0.14]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#eab308' : '#0284c7'} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.015, -span * 0.26]}>
              <boxGeometry args={[0.14, logR * 1.9, 0.14]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#0284c7' : '#eab308'} roughness={0.85} />
            </mesh>
          </group>
        );
      })}
      {/* Wooden paddle resting along deck */}
      <group position={[0.04 * L, logR * 2.08, 0.06 * B]} rotation={[0, 0.18, 0.03]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.028, 0.028, L * 0.34, 8]} />
          <meshStandardMaterial color="#784f2b" roughness={0.72} />
        </mesh>
        <mesh position={[-L * 0.18, 0, 0]}>
          <boxGeometry args={[L * 0.12, 0.025, B * 0.14]} />
          <meshStandardMaterial color="#a47148" roughness={0.68} />
        </mesh>
      </group>
    </group>
  );
}

function CoracleCAD({ B, depth }: { B: number; depth: number }): ReactNode {
  const radius = B / 2;
  const bambooTex = useMemo(() => getProceduralHullTextures('bamboo'), []);
  const { outerBowl, innerBowl } = useMemo(() => {
    const outerPts: THREE.Vector2[] = [];
    const innerPts: THREE.Vector2[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = Math.max(0.002, radius * Math.pow(t, 0.62));
      const y = depth * Math.pow(t, 2.15);
      outerPts.push(new THREE.Vector2(r, y));
      innerPts.push(new THREE.Vector2(Math.max(0.002, r * 0.93), y + 0.055));
    }
    return {
      outerBowl: new THREE.LatheGeometry(outerPts, 40),
      innerBowl: new THREE.LatheGeometry(innerPts, 40),
    };
  }, [radius, depth]);

  return (
    <group>
      {/* Outer dark tarred woven bamboo shell */}
      <mesh geometry={outerBowl} castShadow receiveShadow>
        <meshStandardMaterial
          color="#23201c"
          map={bambooTex?.map ?? null}
          bumpMap={bambooTex?.bumpMap ?? null}
          bumpScale={0.025}
          roughness={0.48}
          metalness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Inner natural bamboo weave */}
      <mesh geometry={innerBowl} receiveShadow>
        <meshStandardMaterial
          color="#c89f63"
          map={bambooTex?.map ?? null}
          bumpMap={bambooTex?.bumpMap ?? null}
          bumpScale={0.022}
          roughness={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Dual iconic blue + orange painted bamboo rim rings */}
      <mesh position={[0, depth - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius * 0.98, 0.055, 12, 48]} />
        <meshStandardMaterial color="#2563eb" roughness={0.5} />
      </mesh>
      <mesh position={[0, depth + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius * 0.985, 0.058, 12, 48]} />
        <meshStandardMaterial color="#d96b27" roughness={0.48} />
      </mesh>
      {/* Lashed bamboo rim bindings */}
      {Array.from({ length: 14 }, (_, i) => {
        const ang = (i / 14) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * radius * 0.98, depth + 0.015, Math.sin(ang) * radius * 0.98]}
            rotation={[0, -ang, 0]}
          >
            <boxGeometry args={[0.14, 0.14, 0.045]} />
            <meshStandardMaterial color="#bfa27a" roughness={0.85} />
          </mesh>
        );
      })}
      {/* Cross paddle inside */}
      <group position={[0.04, depth * 0.42, 0]} rotation={[0.08, 0.55, 0.25]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.026, radius * 1.45, 8]} />
          <meshStandardMaterial color="#7b502c" roughness={0.72} />
        </mesh>
        <mesh position={[-radius * 0.5, 0, 0]}>
          <boxGeometry args={[radius * 0.46, 0.026, radius * 0.22]} />
          <meshStandardMaterial color="#9c6a3e" roughness={0.68} />
        </mesh>
      </group>
    </group>
  );
}

function PlankedCraftCAD({
  boat,
  depth,
}: {
  boat: BoatSpec;
  depth: number;
}): ReactNode {
  const { id, L, B } = boat;

  const config = useMemo<LoftHullConfig>(() => {
    switch (id) {
      case 'dugout_canoe':
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.42,
          sternSheer: depth * 0.36,
          bowFullness: 0.62,
          sectionExp: 0.48,
          hullColorHex: '#5c3a21',
          interiorHex: '#6c492c',
          stripeBands: [
            { vMin: 0.78, vMax: 0.89, hex: '#b91c1c' },
            { vMin: 0.89, vMax: 1.0, hex: '#0f766e' },
          ],
        };
      case 'plank_vallam':
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.54,
          sternSheer: depth * 0.48,
          bowFullness: 0.72,
          sectionExp: 0.5,
          hullColorHex: '#6f4a2d',
          interiorHex: '#8d623e',
          stripeBands: [
            { vMin: 0.38, vMax: 0.52, hex: '#0e7490' },
            { vMin: 0.52, vMax: 0.66, hex: '#eab308' },
            { vMin: 0.66, vMax: 0.82, hex: '#dc2626' },
            { vMin: 0.82, vMax: 0.96, hex: '#0891b2' },
          ],
        };
      case 'masula_boat':
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.56,
          sternSheer: depth * 0.52,
          bowFullness: 0.82,
          sectionExp: 0.56,
          hullColorHex: '#7c5333',
          interiorHex: '#966b47',
          stripeBands: [
            { vMin: 0.78, vMax: 0.86, hex: '#d97706' },
            { vMin: 0.86, vMax: 0.97, hex: '#0d9488' },
          ],
        };
      case 'padagu':
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.78,
          sternSheer: depth * 0.54,
          bowFullness: 0.72,
          sectionExp: 0.52,
          hullColorHex: '#15803d',
          interiorHex: '#8f633e',
          stripeBands: [
            { vMin: 0.42, vMax: 0.8, hex: '#1d4ed8' },
            { vMin: 0.8, vMax: 0.93, hex: '#eab308' },
            { vMin: 0.93, vMax: 1.0, hex: '#dc2626' },
          ],
        };
      case 'hodi':
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.48,
          sternSheer: depth * 0.28,
          bowFullness: 0.78,
          sectionExp: 0.54,
          hullColorHex: '#6c492b',
          interiorHex: '#8f643e',
          stripeBands: [
            { vMin: 0.45, vMax: 0.62, hex: '#1d4ed8' },
            { vMin: 0.62, vMax: 0.78, hex: '#f8fafc' },
            { vMin: 0.78, vMax: 0.96, hex: '#dc2626' },
          ],
        };
      case 'chandipur_boat':
      default:
        return {
          L,
          B,
          depth,
          bowSheer: depth * 0.52,
          sternSheer: depth * 0.42,
          bowFullness: 0.76,
          sectionExp: 0.52,
          hullColorHex: '#7d4f2a',
          interiorHex: '#9d6e44',
          stripeBands: [
            { vMin: 0.74, vMax: 0.81, hex: '#eab308' },
            { vMin: 0.81, vMax: 0.91, hex: '#0d9488' },
            { vMin: 0.91, vMax: 1.0, hex: '#db2777' },
          ],
        };
    }
  }, [id, L, B, depth]);

  const { outerGeo, innerGeo, portRail, stbdRail, foreDeck, aftDeck } = useMemo(() => {
    const bowFull = config.bowFullness ?? 0.72;
    const outer = buildPaintedHullGeometry(config, false);
    const inner = buildPaintedHullGeometry(config, true);
    const pCurve = buildGunwaleRailCurve(
      config.L,
      config.B,
      config.depth,
      config.bowSheer,
      config.sternSheer,
      bowFull,
      -1
    );
    const sCurve = buildGunwaleRailCurve(
      config.L,
      config.B,
      config.depth,
      config.bowSheer,
      config.sternSheer,
      bowFull,
      1
    );
    const isDecked = id === 'hodi' || id === 'chandipur_boat';
    return {
      outerGeo: outer,
      innerGeo: inner,
      portRail: new THREE.TubeGeometry(pCurve, 28, Math.max(0.032, config.B * 0.022), 8, false),
      stbdRail: new THREE.TubeGeometry(sCurve, 28, Math.max(0.032, config.B * 0.022), 8, false),
      foreDeck: isDecked
        ? buildDeckPlate(config.L, config.B, config.depth, 0.72, 0.96, config.bowSheer, config.sternSheer, bowFull)
        : null,
      aftDeck:
        isDecked || id === 'padagu' || id === 'masula_boat'
          ? buildDeckPlate(config.L, config.B, config.depth, 0.05, 0.24, config.bowSheer, config.sternSheer, bowFull)
          : null,
    };
  }, [config, id]);

  const thwartPositions = useMemo(() => {
    if (id === 'dugout_canoe') return [0.28, 0.5, 0.72];
    if (id === 'padagu') return [0.28, 0.42, 0.56, 0.7, 0.82];
    if (id === 'hodi') return [0.35, 0.52, 0.68];
    return [0.3, 0.45, 0.6, 0.75];
  }, [id]);

  const woodTex = useMemo(() => getProceduralHullTextures('wood'), []);
  const prowHeight =
    id === 'padagu'
      ? config.depth * 0.82
      : id === 'masula_boat' || id === 'plank_vallam'
      ? config.depth * 0.48
      : config.depth * 0.36;
  const prowColor =
    id === 'padagu'
      ? '#eab308'
      : id === 'chandipur_boat'
      ? '#db2777'
      : id === 'hodi'
      ? '#dc2626'
      : '#6d4729';

  return (
    <group>
      <mesh geometry={outerGeo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={woodTex?.map ?? null}
          roughnessMap={woodTex?.roughnessMap ?? null}
          bumpMap={woodTex?.bumpMap ?? null}
          bumpScale={0.022}
          roughness={0.82}
          metalness={0.08}
          side={THREE.FrontSide}
        />
      </mesh>
      <mesh geometry={innerGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={woodTex?.map ?? null}
          bumpMap={woodTex?.bumpMap ?? null}
          bumpScale={0.016}
          roughness={0.82}
          metalness={0.02}
          side={THREE.FrontSide}
        />
      </mesh>
      {/* Rounded wooden gunwale cap rails */}
      <mesh geometry={portRail} castShadow>
        <meshStandardMaterial color="#8c5e35" roughness={0.62} />
      </mesh>
      <mesh geometry={stbdRail} castShadow>
        <meshStandardMaterial color="#8c5e35" roughness={0.62} />
      </mesh>
      {/* Deck platforms */}
      {foreDeck && (
        <mesh geometry={foreDeck} castShadow receiveShadow>
          <meshStandardMaterial color="#9e7248" roughness={0.74} />
        </mesh>
      )}
      {aftDeck && (
        <mesh geometry={aftDeck} castShadow receiveShadow>
          <meshStandardMaterial color="#9e7248" roughness={0.74} />
        </mesh>
      )}
      {/* Cross thwarts */}
      <Thwarts
        L={config.L}
        B={config.B}
        depth={config.depth}
        bowSheer={config.bowSheer}
        sternSheer={config.sternSheer}
        bowFull={config.bowFullness ?? 0.72}
        positionsU={thwartPositions}
      />
      {/* Elevated Bow Stem Post */}
      <mesh
        position={[config.L / 2 - 0.08, config.depth + config.bowSheer + prowHeight * 0.36, 0]}
        rotation={[0, 0, -0.2]}
        castShadow
      >
        <boxGeometry args={[0.14, prowHeight, Math.max(0.11, config.B * 0.075)]} />
        <meshStandardMaterial color={prowColor} roughness={0.52} />
      </mesh>
      {/* Elevated Stern Post */}
      {id !== 'dugout_canoe' && (
        <mesh
          position={[-config.L / 2 + 0.08, config.depth + config.sternSheer + prowHeight * 0.22, 0]}
          rotation={[0, 0, 0.16]}
          castShadow
        >
          <boxGeometry args={[0.12, prowHeight * 0.72, Math.max(0.1, config.B * 0.07)]} />
          <meshStandardMaterial color="#7b5230" roughness={0.58} />
        </mesh>
      )}
      {/* Signature Hodi Stern Wooden Lattice Canopy */}
      {id === 'hodi' && (
        <group position={[-config.L * 0.28, config.depth + config.sternSheer * 0.45, 0]}>
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}-${sz}`}
                position={[sx * (config.L * 0.11), config.depth * 0.62, sz * (config.B * 0.34)]}
                castShadow
              >
                <cylinderGeometry args={[0.032, 0.036, config.depth * 1.24, 8]} />
                <meshStandardMaterial color="#7c5331" roughness={0.76} />
              </mesh>
            ))
          )}
          {/* Canopy cross lattice beams */}
          {[-0.36, -0.18, 0, 0.18, 0.36].map((frac) => (
            <mesh key={frac} position={[0, config.depth * 1.26, frac * config.B * 0.96]} castShadow>
              <boxGeometry args={[config.L * 0.28, 0.032, 0.036]} />
              <meshStandardMaterial color="#a47448" roughness={0.72} />
            </mesh>
          ))}
          {[-0.11, 0, 0.11].map((frac) => (
            <mesh key={frac} position={[frac * config.L, config.depth * 1.28, 0]} castShadow>
              <boxGeometry args={[0.036, 0.032, config.B * 0.76]} />
              <meshStandardMaterial color="#96683f" roughness={0.74} />
            </mesh>
          ))}
        </group>
      )}
      {/* Decorative rudder tiller bar for Chandipur Boat */}
      {id === 'chandipur_boat' && (
        <mesh position={[-config.L * 0.38, config.depth + config.sternSheer * 0.8 + 0.14, 0]} rotation={[0, 0, -0.12]}>
          <boxGeometry args={[config.L * 0.22, 0.045, 0.055]} />
          <meshStandardMaterial color="#7d4f2a" roughness={0.68} />
        </mesh>
      )}
    </group>
  );
}

export function HullMesh({ boat, depth }: { boat: BoatSpec; depth: number }): ReactNode {
  if (boat.id === 'kattumaram') {
    return <KattumaramCAD L={boat.L} B={boat.B} depth={depth} />;
  }
  if (boat.id === 'coracle') {
    return <CoracleCAD B={boat.B} depth={depth} />;
  }
  return <PlankedCraftCAD boat={boat} depth={depth} />;
}

function WolfsonHullMark({ boat, physics, depth }: { boat: BoatSpec; physics: PhysicsResult; depth: number }): ReactNode {
  const deckType = resolveDeckType(boat);
  const markX = boat.L / 2 - (physics.wolfson?.freeboardMarkPositionM ?? 0.25 * boat.L);
  const fRedM = Math.min(depth * 0.45, (physics.wolfson?.FRedCm ?? 30) / 100);
  const markW = Math.max(0.14, fRedM * 0.45);
  const stripeH = Math.max(0.07, fRedM * 0.45);
  // Follow the hull's local beam taper so the freeboard mark stays flush on curved prows & Kattumaram logs
  const s = Math.max(-0.95, Math.min(0.95, markX / Math.max(0.1, boat.L / 2)));
  const taper =
    boat.id === 'kattumaram'
      ? s > 0.25
        ? 1 - Math.pow((s - 0.25) / 0.75, 1.8) * 0.72
        : 0.92
      : boat.id === 'coracle'
      ? 1.0
      : Math.max(0.22, Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 2.0 / 0.74)), 0.72));
  const zOffset = (boat.B / 2) * taper + 0.03;
  const topY = Math.max(stripeH * 2, boat.id === 'kattumaram' ? depth * 0.62 : depth - 0.05);

  const renderMark = (sideSign: number) => (
    <group key={sideSign} position={[markX, topY, sideSign * zOffset]}>
      {deckType === 'decked' ? (
        <>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[markW, stripeH, 0.028]} />
            <meshBasicMaterial color="#059669" />
          </mesh>
          <mesh position={[0, -stripeH, 0]}>
            <boxGeometry args={[markW, stripeH, 0.028]} />
            <meshBasicMaterial color="#d97706" />
          </mesh>
          <mesh position={[0, -stripeH * 2, 0]}>
            <boxGeometry args={[markW, stripeH, 0.028]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[markW, stripeH, 0.028]} />
            <meshBasicMaterial color="#d97706" />
          </mesh>
          <mesh position={[0, -stripeH, 0]}>
            <boxGeometry args={[markW, stripeH, 0.028]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </>
      )}
    </group>
  );

  return (
    <group>
      {renderMark(1)}
      {renderMark(-1)}
    </group>
  );
}

function StabilityMarkers({ physics, depth }: { physics: PhysicsResult; depth: number }): ReactNode {
  const kY = 0;
  const bY = Math.max(0.05, physics.KB);
  const gY = Math.max(0.05, physics.KG);
  const mY = Math.max(0.1, physics.KB + physics.BM);
  const mastHeight = Math.max(depth + 0.55, mY + 0.18, gY + 0.18);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, mastHeight / 2, 0]}>
        <cylinderGeometry args={[0.016, 0.016, mastHeight, 8]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, kY, 0]}>
        <sphereGeometry args={[0.07, 14, 14]} />
        <meshBasicMaterial color="#64748b" />
      </mesh>
      <mesh position={[0, bY, 0]}>
        <sphereGeometry args={[0.08, 14, 14]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh position={[0, gY, 0]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0, mY, 0]}>
        <sphereGeometry args={[0.085, 14, 14]} />
        <meshBasicMaterial color="#10b981" />
      </mesh>
    </group>
  );
}

function CargoCrates({ boat, load, depth }: { boat: BoatSpec; load: LoadState; depth: number }): ReactNode {
  return (
    <group>
      {load.items
        .filter((item) => item.count > 0 && item.totalWeight > 0)
        .map((item, idx) => {
          const x = item.position.x * (boat.L * 0.3);
          const z = item.position.y * (boat.B * 0.28);
          const y = depth * 0.85 + item.position.z * 0.32 + 0.08;
          const size = Math.min(0.42, Math.max(0.15, 0.13 + item.totalWeight / 800));
          const color = CARGO_COLORS[item.type] ?? CARGO_COLORS.custom;

          return (
            <mesh key={item.id || idx} position={[x, y, z]} castShadow>
              <boxGeometry args={[size, size * 0.78, size]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.22} roughness={0.42} />
            </mesh>
          );
        })}
    </group>
  );
}

export const BoatHologram = ({
  boat,
  physics,
  load,
  previewHeelDeg,
  showMarkers = true,
  waveAmp = WAVE_AMP,
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  load: LoadState;
  previewHeelDeg?: number;
  showMarkers?: boolean;
  waveAmp?: number;
}): ReactNode => {
  const groupRef = useRef<THREE.Group>(null);
  const depth = boat.depth ?? boat.T * 1.5;
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  // Guarantee realistic flotation: hull sits firmly IN the water (wet keel submerged)
  const maxDraftRatio = physics.verdict === 'danger' ? 0.82 : 0.68;
  const visualDraft = Math.max(depth * 0.24, Math.min(effectiveDraft, depth * maxDraftRatio));

  const { staticHeelRad, staticTrimRad } = useMemo(() => {
    let transverseMomentKgM = 0;
    let longitudinalMomentKgM = 0;
    for (const item of load.items) {
      transverseMomentKgM += item.totalWeight * item.position.y * (boat.B / 2);
      longitudinalMomentKgM += item.totalWeight * item.position.x * (boat.L / 2);
    }

    const dispKg = Math.max(100, physics.displacement * 1000);
    const gmSafe = Math.max(0.05, physics.GM);
    const computedHeel =
      previewHeelDeg !== undefined && previewHeelDeg > 0
        ? (previewHeelDeg * Math.PI) / 180
        : Math.max(-0.55, Math.min(0.55, Math.atan(transverseMomentKgM / (dispKg * gmSafe))));

    const computedTrim = Math.max(
      -0.2,
      Math.min(0.2, Math.atan(longitudinalMomentKgM / (dispKg * Math.max(boat.L * 0.4, 0.5))))
    );

    return { staticHeelRad: computedHeel, staticTrimRad: computedTrim };
  }, [load.items, boat.B, boat.L, physics.displacement, physics.GM, previewHeelDeg]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const tClock = state.clock.elapsedTime;
    const period = Number.isFinite(physics.rollPeriod) ? Math.max(1.2, Math.min(10, physics.rollPeriod)) : 6;
    const omega = (2 * Math.PI) / period;
    const waveRock =
      previewHeelDeg && previewHeelDeg > 0 ? Math.sin(tClock * omega) * 0.014 : Math.sin(tClock * omega) * 0.036;

    const targetHeel = staticHeelRad + waveRock;
    const targetTrim = -staticTrimRad + Math.cos(tClock * omega * 0.7) * 0.009;
    // Buoyant heave sits firmly IN the Gerstner wave surface (never floating above water)
    const waveHeave = sampleWaveElevationAtOrigin(tClock, waveAmp) - 0.025;

    groupRef.current.rotation.x += (targetHeel - groupRef.current.rotation.x) * 0.12;
    groupRef.current.rotation.z += (targetTrim - groupRef.current.rotation.z) * 0.12;
    groupRef.current.position.y += (waveHeave - groupRef.current.position.y) * 0.18;
  });

  return (
    <group ref={groupRef}>
      <group position={[0, -visualDraft, 0]}>
        <HullMesh boat={boat} depth={depth} />
        <WolfsonHullMark boat={boat} physics={physics} depth={depth} />
        <CargoCrates boat={boat} load={load} depth={depth} />
        {showMarkers && <StabilityMarkers physics={physics} depth={depth} />}
      </group>
    </group>
  );
};

export const Boat3DViewer = ({
  boat,
  physics,
  load,
  className = '',
  previewHeelDeg,
  currentLanguage = 'en',
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  load: LoadState;
  className?: string;
  previewHeelDeg?: number;
  currentLanguage?: string;
}): ReactNode => {
  const [showLegend, setShowLegend] = useState(true);
  const [viewMode, setViewMode] = useState<'studio' | 'cad'>('cad');
  const camDist = Math.max(4.6, boat.L * 0.88);
  const depth = boat.depth ?? boat.T * 1.5;
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  const freeboardCm = physics.wolfson?.freeboardCm ?? Math.max(0, depth - effectiveDraft) * 100;
  const draftRatio = Math.max(0.18, Math.min(0.85, effectiveDraft / Math.max(depth, 0.4)));
  const localizedBoatName = getLocalizedBoatName(boat, currentLanguage);

  // Compute live static heel degrees for the Studio 3D Physics Stage
  const heelDeg = useMemo(() => {
    if (previewHeelDeg !== undefined && previewHeelDeg > 0) return previewHeelDeg;
    let transverseMomentKgM = 0;
    for (const item of load.items) {
      transverseMomentKgM += item.totalWeight * item.position.y * (boat.B / 2);
    }
    const dispKg = Math.max(100, physics.displacement * 1000);
    const gmSafe = Math.max(0.05, physics.GM);
    const rad = Math.atan(transverseMomentKgM / (dispKg * gmSafe));
    return Math.max(-24, Math.min(24, (rad * 180) / Math.PI));
  }, [load.items, boat.B, physics.displacement, physics.GM, previewHeelDeg]);

  const imgSrc = getBoat3DImageUrl(boat);
  // Seat boat firmly IN the waterline: light load sits snugly in water, heavy load sinks deeper
  const sinkPx = Math.max(4, Math.min(30, Math.round(4 + draftRatio * 26)));
  const frontWaterPct = Math.round(25 + draftRatio * 10); // 25%–35%, kisses & wraps lower hull firmly

  return (
    <div
      className={`h-[400px] w-full rounded-3xl relative overflow-hidden shadow-2xl border border-sky-400/35 bg-[radial-gradient(ellipse_at_50%_26%,#154168_0%,#0a1e33_56%,#040d18_100%)] ${className}`}
    >
      {viewMode === 'studio' ? (
        <div
          style={{ perspective: '1200px' }}
          className="relative h-full w-full flex items-center justify-center px-6 pb-16 pt-10 select-none"
        >
          {/* Ambient studio rim glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_38%,rgba(56,189,248,0.22),transparent_62%)]"
          />

          {/* BACK Ocean Layer (z-0): Distant horizon behind the floating boat */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[36%] bg-gradient-to-t from-[#025587]/82 via-[#0284C7]/40 to-transparent border-t border-sky-300/35"
          >
            <div className="neervahak-caustic-sheen absolute inset-0 opacity-45 mix-blend-screen" />
            <svg
              viewBox="0 0 800 40"
              preserveAspectRatio="none"
              className="nv-waterline-drift absolute -top-2.5 left-0 w-[112%] h-5 opacity-45"
            >
              <path
                d="M0,20 Q100,6 200,20 T400,20 T600,20 T800,20"
                fill="none"
                stroke="rgba(186,230,253,0.55)"
                strokeWidth="1.75"
              />
            </svg>
          </div>

          {/* Live Floating 3D Studio Boat (z-10) riding ON the water surface */}
          <div
            style={{
              transform: `translate3d(0, ${sinkPx}px, 0) rotate(${heelDeg.toFixed(1)}deg) rotateX(4deg)`,
              transformStyle: 'preserve-3d',
              transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative z-10 flex items-center justify-center w-full max-w-[440px]"
          >
            {/* Grounded soft elliptical contact shadow + perspective waterline ripple rings */}
            <div
              aria-hidden="true"
              style={{ transform: 'translate(-50%, 38%) rotateX(72deg)' }}
              className="pointer-events-none absolute left-1/2 bottom-0 w-[86%] max-w-[360px] h-28"
            >
              <div className="nv-ripple-ring absolute left-1/2 top-1/2 w-[90%] h-[88%] rounded-full border border-sky-200/45" />
              <div className="nv-ripple-ring-delayed absolute left-1/2 top-1/2 w-[90%] h-[88%] rounded-full border border-sky-300/30" />
              <div className="nv-shadow-breathe absolute inset-x-[10%] inset-y-[20%] rounded-full bg-slate-950/75 blur-xl" />
            </div>

            <div className="nv-boat-bob relative w-full flex items-center justify-center">
              <img
                src={imgSrc}
                alt={localizedBoatName}
                draggable={false}
                className="relative z-10 w-full max-h-[215px] object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.52)]"
              />
            </div>

            {/* Clean K / B / G / M Vertical Stability Axis Overlay */}
            {showLegend && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center justify-between py-1"
              >
                <div className="w-[2px] flex-1 bg-sky-100/55 absolute inset-y-2 shadow-[0_0_8px_rgba(56,189,248,0.5)]" />
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-white border border-white/40 shadow">
                  M
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-red-500 text-white border border-white/40 shadow">
                  G
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-sky-400 text-slate-950 border border-white/50 shadow">
                  B
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-700 text-white border border-white/35 shadow">
                  K
                </span>
              </div>
            )}
          </div>

          {/* FOREGROUND Waterline Foam Kiss (z-20): gently laps only lower keel (18–26%) */}
          <div
            aria-hidden="true"
            style={{ height: `${frontWaterPct}%` }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#034a73]/55 via-[#0284C7]/18 to-transparent transition-all duration-500"
          >
            <svg
              viewBox="0 0 800 32"
              preserveAspectRatio="none"
              className="nv-waterline-drift absolute -top-2 left-0 w-[114%] h-5 opacity-70"
            >
              <path
                d="M0,18 Q100,4 200,18 T400,18 T600,18 T800,18"
                fill="none"
                stroke="rgba(224,242,254,0.65)"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>
      ) : (
        <ErrorBoundary
          fallback={
            <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-4 text-center bg-slate-950">
              <img src={imgSrc} alt={localizedBoatName} className="max-h-56 rounded-2xl object-contain" />
              <span className="text-xs text-slate-300">CAD 3D preview unavailable on this device</span>
            </div>
          }
        >
          <Canvas shadows dpr={[1, 2]}>
            <PerspectiveCamera makeDefault position={[camDist * 0.72, camDist * 0.48, camDist * 0.88]} fov={42} />

            {/* Balanced Museum Studio Lighting: Hemisphere + Key Directional + Cool Rim + Fill */}
            <hemisphereLight args={['#bae6fd', '#0f2942', 0.95]} />
            <directionalLight
              position={[7, 11, 6]}
              intensity={1.55}
              color="#fff8ee"
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight position={[-8, 5, -7]} intensity={0.75} color="#7dd3fc" />
            <pointLight position={[0, 4, -8]} intensity={0.45} color="#38bdf8" />

            <React.Suspense fallback={null}>
              <DynamicWaterPlane waveAmp={WAVE_AMP} hullL={boat.L} hullB={boat.B} />
              <BoatHologram
                boat={boat}
                physics={physics}
                load={load}
                previewHeelDeg={previewHeelDeg}
                showMarkers={showLegend}
                waveAmp={WAVE_AMP}
              />
            </React.Suspense>

            <OrbitControls
              enablePan={false}
              enableDamping
              dampingFactor={0.08}
              minDistance={Math.max(2.6, boat.B * 1.4)}
              maxDistance={Math.max(14, boat.L * 2.1)}
              maxPolarAngle={Math.PI * 0.48}
            />
          </Canvas>
        </ErrorBoundary>
      )}

      {/* Top Controls: K/B/G/M Toggle + Studio/CAD Toggle + Legend */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setShowLegend(!showLegend)}
            className="min-h-[44px] bg-slate-950/90 border border-sky-400/50 rounded-full px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {showLegend ? t('hideKBGM', currentLanguage) : t('showKBGM', currentLanguage)}
          </button>
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'studio' ? 'cad' : 'studio'))}
            className="min-h-[44px] bg-slate-950/90 border border-sky-400/50 rounded-full px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {viewMode === 'studio' ? t('cadHull3D', currentLanguage) : t('studioView3D', currentLanguage)}
          </button>
        </div>

        {showLegend && (
          <div className="bg-slate-950/80 backdrop-blur-md border border-sky-400/30 rounded-xl px-2.5 py-1.5 flex flex-wrap gap-2 text-[10px] font-semibold text-white">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />K
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />B ({physics.KB.toFixed(2)}m)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />G ({physics.KG.toFixed(2)}m)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />M ({(physics.KB + physics.BM).toFixed(2)}m)
            </span>
          </div>
        )}
      </div>

      {/* Bottom Stats Overlay */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-end justify-between gap-2 pointer-events-none">
        <div className="bg-slate-950/82 backdrop-blur-md border border-sky-400/30 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 max-w-[54%]">
          <p className="text-[10px] text-sky-300 font-bold uppercase tracking-tight m-0 leading-tight">
            {t('draftLabel', currentLanguage)} {effectiveDraft.toFixed(2)}m • {t('freeboardLabel', currentLanguage)}{' '}
            {freeboardCm.toFixed(0)}cm
          </p>
          <p className="text-xs sm:text-sm font-bold text-white uppercase m-0 truncate mt-0.5">{localizedBoatName}</p>
        </div>
        <div className="bg-slate-950/82 backdrop-blur-md border border-sky-400/30 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 text-right shrink-0">
          <p className="text-[10px] text-sky-300 font-bold uppercase tracking-tight m-0 leading-tight">
            {t('realTimeStability', currentLanguage)}
          </p>
          <p
            className={`text-xs sm:text-sm font-bold m-0 whitespace-nowrap mt-0.5 ${
              physics.verdict === 'safe'
                ? 'text-emerald-400'
                : physics.verdict === 'caution'
                ? 'text-amber-400'
                : 'text-red-400'
            }`}
          >
            {physics.verdict === 'safe' ? '✓ ' : physics.verdict === 'caution' ? '⚠ ' : '✕ '}
            {physics.verdict.toUpperCase()} (GM {physics.GM.toFixed(2)}m)
          </p>
        </div>
      </div>
    </div>
  );
};
