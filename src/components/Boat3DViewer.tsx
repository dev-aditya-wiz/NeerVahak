/**
 * NeerVahak - Upgraded 3D Waterline & Buoyancy Viewer
 * Defaults to a crisp, physics-driven 3D Studio Render view using the authentic
 * Indian fishing boat 3D renders (/boats/3d/<id>.png) with live heel tilt,
 * draft/freeboard waterline, and K/B/G/M stability markers.
 * Includes a 1-tap toggle to inspect the interactive Three.js CAD Hull view.
 */

import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import type { BoatSpec, PhysicsResult, LoadState, LoadItem } from '../engine/types';
import { resolveDeckType } from '../engine/stability';
import { getBoat3DImageUrl } from './AnimatedBoat3D';
import { ErrorBoundary } from './ErrorBoundary';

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
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.9 + uTime * 1.4) * cos(pos.y * 0.6 + uTime * 0.9);
    float w2 = sin((pos.x + pos.y) * 1.5 - uTime * 1.9) * 0.5;
    float elevation = (w1 + w2) * uWaveAmp;
    pos.z += elevation;
    vElevation = elevation;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vec3 deepColor = vec3(0.02, 0.20, 0.38);
    vec3 crestColor = vec3(0.08, 0.58, 0.84);
    float mixAmt = clamp((vElevation / max(uWaveAmp, 0.001)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 color = mix(deepColor, crestColor, mixAmt);
    float distCenter = length((vUv - 0.5) * 20.0);
    float wakeRing = smoothstep(4.2, 1.2, distCenter) * (0.5 + 0.5 * sin(distCenter * 4.5 - uTime * 2.4));
    float foam = smoothstep(0.72, 1.0, mixAmt) * 0.24 + wakeRing * 0.14;
    color += vec3(foam);
    gl_FragColor = vec4(color, 0.78);
  }
`;

function DynamicWaterPlane({ waveAmp = 0.04 }: { waveAmp?: number }): ReactNode {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: waveAmp },
    }),
    [waveAmp]
  );

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[20, 20, 44, 44]} />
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

function HullMesh({ boat, depth }: { boat: BoatSpec; depth: number }): ReactNode {
  const { id, L, B } = boat;
  const hullColor = '#0ea5e9';

  const extrudedHull = useMemo(() => {
    if (id === 'coracle' || id === 'kattumaram' || id === 'dugout_canoe') return null;
    const shape = new THREE.Shape();
    shape.moveTo(-L / 2, 0);
    shape.quadraticCurveTo(0, B / 2, L / 2, 0);
    shape.quadraticCurveTo(0, -B / 2, -L / 2, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 2,
      depth,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      curveSegments: 24,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [id, L, B, depth]);

  if (id === 'coracle') {
    return (
      <mesh position={[0, depth, 0]}>
        <sphereGeometry args={[B / 2, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color={hullColor} transparent opacity={0.82} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
    );
  }

  if (id === 'kattumaram') {
    const logRadius = Math.max(0.12, depth / 2);
    return (
      <group>
        {[-1, 0, 1].map((idx) => (
          <mesh key={idx} position={[0, logRadius, idx * (B / 3)]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[logRadius, logRadius, L, 14]} />
            <meshStandardMaterial color="#0284c7" transparent opacity={0.88} roughness={0.5} />
          </mesh>
        ))}
      </group>
    );
  }

  if (id === 'dugout_canoe') {
    return (
      <mesh position={[0, depth, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[B / 2, B / 2, L, 24, 1, true, 0, Math.PI]} />
        <meshStandardMaterial color={hullColor} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
    );
  }

  if (!extrudedHull) return null;

  return (
    <mesh geometry={extrudedHull}>
      <meshStandardMaterial color={hullColor} transparent opacity={0.82} roughness={0.35} side={THREE.DoubleSide} />
    </mesh>
  );
}

function WolfsonHullMark({ boat, physics, depth }: { boat: BoatSpec; physics: PhysicsResult; depth: number }): ReactNode {
  const deckType = resolveDeckType(boat);
  const markX = boat.L / 2 - (physics.wolfson?.freeboardMarkPositionM ?? 0.25 * boat.L);
  const fRedM = Math.min(depth * 0.45, (physics.wolfson?.FRedCm ?? 30) / 100);
  const markW = Math.max(0.14, fRedM * 0.45);
  const stripeH = Math.max(0.07, fRedM * 0.45);
  const zOffset = boat.B / 2 + 0.04;
  const topY = Math.max(stripeH * 2, depth - 0.06);

  const renderMark = (sideSign: number) => (
    <group key={sideSign} position={[markX, topY, sideSign * zOffset]}>
      {deckType === 'decked' ? (
        <>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[markW, stripeH, 0.03]} />
            <meshBasicMaterial color="#059669" />
          </mesh>
          <mesh position={[0, -stripeH, 0]}>
            <boxGeometry args={[markW, stripeH, 0.03]} />
            <meshBasicMaterial color="#d97706" />
          </mesh>
          <mesh position={[0, -stripeH * 2, 0]}>
            <boxGeometry args={[markW, stripeH, 0.03]} />
            <meshBasicMaterial color="#dc2626" />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[markW, stripeH, 0.03]} />
            <meshBasicMaterial color="#d97706" />
          </mesh>
          <mesh position={[0, -stripeH, 0]}>
            <boxGeometry args={[markW, stripeH, 0.03]} />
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
  const mastHeight = Math.max(depth + 0.4, mY + 0.15, gY + 0.15);

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, mastHeight / 2, 0]}>
        <cylinderGeometry args={[0.015, 0.015, mastHeight, 8]} />
        <meshBasicMaterial color="#94a3b8" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, kY, 0]}>
        <sphereGeometry args={[0.065, 14, 14]} />
        <meshBasicMaterial color="#64748b" />
      </mesh>
      <mesh position={[0, bY, 0]}>
        <sphereGeometry args={[0.075, 14, 14]} />
        <meshBasicMaterial color="#0ea5e9" />
      </mesh>
      <mesh position={[0, gY, 0]}>
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0, mY, 0]}>
        <sphereGeometry args={[0.08, 14, 14]} />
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
          const x = item.position.x * (boat.L * 0.32);
          const z = item.position.y * (boat.B * 0.32);
          const y = depth + item.position.z * 0.35 + 0.09;
          const size = Math.min(0.45, Math.max(0.16, 0.14 + item.totalWeight / 800));
          const color = CARGO_COLORS[item.type] ?? CARGO_COLORS.custom;

          return (
            <mesh key={item.id || idx} position={[x, y, z]}>
              <boxGeometry args={[size, size * 0.8, size]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.4} />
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
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  load: LoadState;
  previewHeelDeg?: number;
  showMarkers?: boolean;
  useGLBModel?: boolean;
}): ReactNode => {
  const groupRef = useRef<THREE.Group>(null);
  const depth = boat.depth ?? boat.T * 1.5;
  const effectiveDraft = physics.effectiveDraft ?? boat.T;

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
    const t = state.clock.elapsedTime;
    const period = Number.isFinite(physics.rollPeriod) ? Math.max(1.2, Math.min(10, physics.rollPeriod)) : 6;
    const omega = (2 * Math.PI) / period;
    const waveRock = previewHeelDeg && previewHeelDeg > 0 ? Math.sin(t * omega) * 0.015 : Math.sin(t * omega) * 0.04;

    const targetHeel = staticHeelRad + waveRock;
    const targetTrim = -staticTrimRad + Math.cos(t * omega * 0.7) * 0.01;

    groupRef.current.rotation.x += (targetHeel - groupRef.current.rotation.x) * 0.12;
    groupRef.current.rotation.z += (targetTrim - groupRef.current.rotation.z) * 0.12;
  });

  return (
    <group ref={groupRef}>
      <group position={[0, -effectiveDraft, 0]}>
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
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  load: LoadState;
  className?: string;
  previewHeelDeg?: number;
}): ReactNode => {
  const [showLegend, setShowLegend] = useState(true);
  const [viewMode, setViewMode] = useState<'studio' | 'cad'>('studio');
  const camDist = Math.max(4.5, boat.L * 0.85);
  const depth = boat.depth ?? boat.T * 1.5;
  const effectiveDraft = physics.effectiveDraft ?? boat.T;
  const freeboardCm = physics.wolfson?.freeboardCm ?? Math.max(0, depth - effectiveDraft) * 100;
  const draftRatio = Math.max(0.18, Math.min(0.85, effectiveDraft / Math.max(depth, 0.4)));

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

  return (
    <div
      className={`h-[400px] w-full rounded-3xl relative overflow-hidden shadow-2xl border border-sky-500/30 bg-[radial-gradient(ellipse_at_50%_28%,#123759_0%,#091b2e_58%,#050f1b_100%)] ${className}`}
    >
      {viewMode === 'studio' ? (
        <div className="relative h-full w-full flex flex-col items-center justify-center px-6 pb-12 pt-10 select-none">
          {/* Translucent Animated Ocean Waterline Band */}
          <div
            aria-hidden="true"
            style={{ height: `${Math.round(28 + draftRatio * 18)}%` }}
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0369A1]/70 via-[#0284C7]/45 to-[#38BDF8]/25 border-t-2 border-sky-300/60 backdrop-blur-[1px] transition-all duration-500"
          />

          {/* Live Tilting 3D Studio Boat */}
          <div
            style={{
              transform: `translateY(${Math.round((draftRatio - 0.45) * 28)}px) rotate(${heelDeg.toFixed(1)}deg)`,
              transition: 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="relative z-10 flex flex-col items-center justify-center w-full max-w-[440px]"
          >
            <img
              src={imgSrc}
              alt={`${boat.name} 3D Render`}
              draggable={false}
              className="w-full max-h-[215px] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
            />
            <img
              src={imgSrc}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none w-[90%] max-h-[68px] object-contain -mt-6 scale-y-[-0.4] opacity-25 blur-[2px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.85),transparent)]"
            />

            {/* K / B / G / M Vertical Stability Axis Overlay */}
            {showLegend && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 flex flex-col items-center justify-between py-2"
              >
                <div className="w-0.5 flex-1 bg-slate-300/50 absolute inset-y-2" />
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500 text-white shadow">
                  M
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-red-500 text-white shadow">
                  G
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-sky-400 text-slate-950 shadow">
                  B
                </span>
                <span className="relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-600 text-white shadow">
                  K
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <ErrorBoundary
          fallback={
            <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-4 text-center bg-slate-950">
              <img src={imgSrc} alt={boat.name} className="max-h-56 rounded-2xl object-contain" />
              <span className="text-xs text-slate-300">CAD 3D preview unavailable on this device</span>
            </div>
          }
        >
          <Canvas>
            <PerspectiveCamera makeDefault position={[camDist * 0.7, camDist * 0.5, camDist * 0.85]} fov={45} />
            <ambientLight intensity={0.85} />
            <directionalLight position={[6, 10, 6]} intensity={1.25} color="#f0f9ff" />
            <pointLight position={[-6, 6, -6]} intensity={0.65} color="#0ea5e9" />

            <React.Suspense fallback={null}>
              <DynamicWaterPlane waveAmp={0.035} />
              <BoatHologram
                boat={boat}
                physics={physics}
                load={load}
                previewHeelDeg={previewHeelDeg}
                showMarkers={showLegend}
              />
            </React.Suspense>

            <OrbitControls
              enablePan={false}
              minDistance={3}
              maxDistance={18}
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
            className="bg-slate-950/80 backdrop-blur-md border border-sky-400/35 rounded-full px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {showLegend ? 'Hide K/B/G/M' : 'Show K/B/G/M'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'studio' ? 'cad' : 'studio'))}
            className="bg-slate-950/80 backdrop-blur-md border border-sky-400/35 rounded-full px-3 py-1 text-[11px] font-bold text-sky-200 hover:bg-slate-900 transition-colors cursor-pointer"
          >
            {viewMode === 'studio' ? '3D CAD Hull' : '3D Studio View'}
          </button>
        </div>

        {showLegend && (
          <div className="bg-slate-950/80 backdrop-blur-md border border-sky-400/30 rounded-xl px-2.5 py-1.5 flex flex-wrap gap-2 text-[10px] font-semibold text-white">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />K</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />B ({physics.KB.toFixed(2)}m)</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />G ({physics.KG.toFixed(2)}m)</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />M ({(physics.KB + physics.BM).toFixed(2)}m)</span>
          </div>
        )}
      </div>

      {/* Bottom Stats Overlay */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex justify-between gap-2 pointer-events-none">
        <div className="bg-slate-950/80 backdrop-blur-md border border-sky-400/30 rounded-xl px-3 py-2">
          <p className="text-[10px] text-sky-300 font-bold uppercase tracking-tight m-0">
            Draft {effectiveDraft.toFixed(2)}m • Freeboard {freeboardCm.toFixed(0)}cm
          </p>
          <p className="text-sm font-bold text-white uppercase m-0">{boat.name}</p>
        </div>
        <div className="bg-slate-950/80 backdrop-blur-md border border-sky-400/30 rounded-xl px-3 py-2 text-right">
          <p className="text-[10px] text-sky-300 font-bold uppercase tracking-tight m-0">Real-Time Stability</p>
          <p className={`text-sm font-bold m-0 ${physics.verdict === 'safe' ? 'text-emerald-400' : physics.verdict === 'caution' ? 'text-amber-400' : 'text-red-400'}`}>
            {physics.verdict.toUpperCase()} (GM {physics.GM.toFixed(2)}m)
          </p>
        </div>
      </div>
    </div>
  );
};
