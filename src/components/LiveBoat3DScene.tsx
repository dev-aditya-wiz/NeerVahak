/**
 * NeerVahak - LiveBoat3DScene (100% Offline Photorealistic Interactive 3D)
 * Uses local procedural Indian fishing craft hulls (HullMesh), procedural GLSL
 * coastal ocean shader with specular sun glints & wake ripples, procedural sky
 * dome + offline <Environment> lightformers, 3D live cargo props (people, fish
 * crates, ice boxes, custom gear, bilge water), live phone sensor tilt, and full
 * 360° OrbitControls. Zero external network or CDN requests.
 */

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import { HullMesh } from './Boat3DViewer';

export interface LiveBoat3DSceneProps {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  targetHeelDeg: number;
  sensorActive: boolean;
  isNight: boolean;
  reducedMotion: boolean;
  zoomCommand: { type: 'in' | 'out' | 'reset'; nonce: number };
}

/* -------------------------------------------------------------------------- */
/* Procedural Atmospheric Sky Dome Shader (100% Offline)                      */
/* -------------------------------------------------------------------------- */

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.52));

    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunAmt, 8.0) * 0.34;
    col += uSunColor * smoothstep(0.992, 0.9992, sunAmt) * 1.15;

    // Subtle horizon coastal haze band
    float haze = exp(-abs(dir.y) * 9.0) * 0.25;
    col = mix(col, uHorizonColor, haze);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function SkyDome({ isNight }: { isNight: boolean }): ReactNode {
  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(isNight ? '#071426' : '#1d6fa5') },
      uHorizonColor: { value: new THREE.Color(isNight ? '#163554' : '#d6eef8') },
      uSunColor: { value: new THREE.Color(isNight ? '#9ad7f5' : '#fff2cf') },
      uSunDir: { value: new THREE.Vector3(0.58, isNight ? 0.26 : 0.34, -0.74) },
    }),
    [isNight]
  );

  useEffect(() => {
    uniforms.uTopColor.value.set(isNight ? '#071426' : '#1d6fa5');
    uniforms.uHorizonColor.value.set(isNight ? '#163554' : '#d6eef8');
    uniforms.uSunColor.value.set(isNight ? '#9ad7f5' : '#fff2cf');
    uniforms.uSunDir.value.set(0.58, isNight ? 0.26 : 0.34, -0.74);
  }, [isNight, uniforms]);

  return (
    <mesh>
      <sphereGeometry args={[62, 32, 20]} />
      <shaderMaterial
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/* Photorealistic Coastal Ocean Shader with Sun Glints & Hull Wake Cutout     */
/* -------------------------------------------------------------------------- */

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormalApprox;

  float waveHeight(vec2 p, float t) {
    float w1 = sin(p.x * 0.68 + t * 1.15) * cos(p.y * 0.44 + t * 0.72);
    float w2 = sin((p.x * 0.9 - p.y * 0.75) * 1.15 - t * 1.55) * 0.48;
    float w3 = cos(p.x * 1.85 + p.y * 1.35 + t * 1.95) * 0.24;
    float w4 = sin((p.x * 2.9 - p.y * 2.4) + t * 2.4) * 0.1;
    return (w1 + w2 + w3 + w4) * uWaveAmp;
  }

  void main() {
    vec3 pos = position;
    vec4 wpBase = modelMatrix * vec4(pos, 1.0);
    float h = waveHeight(wpBase.xz, uTime);
    float eps = 0.08;
    float hx = waveHeight(wpBase.xz + vec2(eps, 0.0), uTime);
    float hz = waveHeight(wpBase.xz + vec2(0.0, eps), uTime);

    pos.z += h;
    vElev = h;
    vNormalApprox = normalize(vec3(h - hx, eps, h - hz));
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform vec2 uHullHalf;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uIsCoracle;
  varying float vElev;
  varying vec3 vWorldPos;
  varying vec3 vNormalApprox;

  void main() {
    vec2 p = vWorldPos.xz;
    float distCenter = length(p);

    // Keep dry hull interior free of clipping ocean surface
    vec2 scaled = p / max(uHullHalf, vec2(0.3));
    float hullDist = uIsCoracle > 0.5
      ? length(scaled)
      : pow(pow(abs(scaled.x), 2.4) + pow(abs(scaled.y), 2.4), 1.0 / 2.4);
    float hullMask = smoothstep(0.66, 0.96, hullDist);

    vec3 N = normalize(vNormalApprox);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Fresnel sky reflection + deep coastal teal-blue absorption
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    float waveMix = clamp((vElev / max(uWaveAmp * 1.4, 0.001)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 waterCol = mix(uDeepColor, uShallowColor, smoothstep(0.25, 0.9, waveMix));
    waterCol = mix(waterCol, uHorizonColor, clamp(fresnel * 0.72, 0.0, 0.78));

    // Crisp sun specular sparkle across ripples
    float spec = pow(max(dot(N, H), 0.0), 76.0) * 1.15;
    float broadSpec = pow(max(dot(N, H), 0.0), 14.0) * 0.18;
    waterCol += uSunColor * (spec + broadSpec);

    // Gentle hull-hugging foam collar + outward wake rings
    float collar = smoothstep(1.42, 0.92, hullDist) * smoothstep(0.68, 0.98, hullDist);
    float wakeRipple = smoothstep(2.9, 1.0, hullDist) * (0.5 + 0.5 * sin(hullDist * 9.0 - uTime * 2.4));
    float crestFoam = smoothstep(0.76, 1.0, waveMix) * 0.22;
    float foamAmt = clamp(collar * 0.42 + wakeRipple * 0.14 + crestFoam, 0.0, 0.65);
    waterCol = mix(waterCol, vec3(0.92, 0.98, 1.0), foamAmt);

    // Seamless distance fog into sky horizon
    float fog = smoothstep(9.0, 34.0, distCenter);
    waterCol = mix(waterCol, uHorizonColor, fog);

    gl_FragColor = vec4(waterCol, 0.96 * hullMask * (1.0 - smoothstep(32.0, 48.0, distCenter)));
  }
`;

function RealisticOcean({
  boat,
  isNight,
  reducedMotion,
}: {
  boat: BoatSpec;
  isNight: boolean;
  reducedMotion: boolean;
}): ReactNode {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const waveAmp = reducedMotion ? 0.008 : 0.042;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: waveAmp },
      uHullHalf: { value: new THREE.Vector2(boat.L * 0.46, boat.B * 0.46) },
      uDeepColor: { value: new THREE.Color(isNight ? '#041a33' : '#053b5e') },
      uShallowColor: { value: new THREE.Color(isNight ? '#0a4c70' : '#0e7490') },
      uHorizonColor: { value: new THREE.Color(isNight ? '#163554' : '#c9e9f6') },
      uSunColor: { value: new THREE.Color(isNight ? '#bae6fd' : '#fff5d6') },
      uSunDir: { value: new THREE.Vector3(0.58, isNight ? 0.26 : 0.34, -0.74) },
      uIsCoracle: { value: boat.id === 'coracle' ? 1.0 : 0.0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    uniforms.uWaveAmp.value = waveAmp;
    uniforms.uHullHalf.value.set(boat.L * 0.46, boat.B * 0.46);
    uniforms.uIsCoracle.value = boat.id === 'coracle' ? 1.0 : 0.0;
    uniforms.uDeepColor.value.set(isNight ? '#041a33' : '#053b5e');
    uniforms.uShallowColor.value.set(isNight ? '#0a4c70' : '#0e7490');
    uniforms.uHorizonColor.value.set(isNight ? '#163554' : '#c9e9f6');
    uniforms.uSunColor.value.set(isNight ? '#bae6fd' : '#fff5d6');
    uniforms.uSunDir.value.set(0.58, isNight ? 0.26 : 0.34, -0.74);
  }, [boat.id, boat.L, boat.B, isNight, waveAmp, uniforms]);

  useFrame((state) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[96, 96, 110, 110]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={OCEAN_VERTEX_SHADER}
        fragmentShader={OCEAN_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={true}
      />
    </mesh>
  );
}

/* -------------------------------------------------------------------------- */
/* Live 3D Load Props inside the Boat (People, Fish Crates, Ice, Custom Gear) */
/* -------------------------------------------------------------------------- */

function CrewFigure({ position }: { position: [number, number, number] }): ReactNode {
  return (
    <group position={position}>
      {/* Legs seated */}
      <mesh position={[0.08, 0.14, 0]} castShadow>
        <boxGeometry args={[0.24, 0.12, 0.26]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.85} />
      </mesh>
      {/* Torso with bright coastal life-vest */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <capsuleGeometry args={[0.13, 0.24, 6, 12]} />
        <meshStandardMaterial color="#ea580c" roughness={0.55} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.64, 0]} castShadow>
        <sphereGeometry args={[0.105, 14, 14]} />
        <meshStandardMaterial color="#8d5524" roughness={0.68} />
      </mesh>
      {/* Sun cap */}
      <mesh position={[0.02, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.11, 0.06, 12]} />
        <meshStandardMaterial color="#0f766e" roughness={0.75} />
      </mesh>
    </group>
  );
}

function LiveCargoProps({
  boat,
  load,
  depth,
}: {
  boat: BoatSpec;
  load: LoadState;
  depth: number;
}): ReactNode {
  const floorY = boat.id === 'kattumaram' ? depth * 0.68 : Math.max(0.12, depth * 0.36);
  const bilgeCm = load.freeSurfaceOptions?.bilgeWaterDepthCm ?? 0;

  // Build deterministic capped prop lists so overloaded states look rich without lag
  const { crewPositions, catchPositions, icePositions, gearPositions } = useMemo(() => {
    const crew: Array<[number, number, number]> = [];
    const catchCrates: Array<[number, number, number]> = [];
    const iceBoxes: Array<[number, number, number]> = [];
    const gearBoxes: Array<[number, number, number]> = [];

    const maxHalfB = Math.max(0.16, boat.B * 0.28);
    const usableL = Math.max(0.6, boat.L * 0.44);

    for (const item of load.items) {
      if (item.totalWeight <= 0) continue;
      const sideZ = item.position.y * maxHalfB;

      if (item.type === 'crew') {
        const n = Math.min(8, Math.max(0, Math.round(item.count)));
        for (let i = 0; i < n; i++) {
          const frac = n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.9;
          crew.push([frac * usableL, floorY + 0.08, sideZ + ((i % 2 === 0 ? -1 : 1) * Math.min(0.06, boat.B * 0.05))]);
        }
      } else if (item.type === 'catch') {
        const n = Math.min(10, Math.max(0, Math.round(item.count)));
        for (let i = 0; i < n; i++) {
          const row = i % 3;
          const layer = Math.floor(i / 3);
          const x = (row - 1) * Math.min(0.42, usableL * 0.32) + 0.14;
          catchCrates.push([x, floorY + 0.09 + layer * 0.17, sideZ]);
        }
      } else if (item.type === 'ice') {
        const n = Math.min(6, Math.max(0, Math.round(item.count)));
        for (let i = 0; i < n; i++) {
          const x = -0.22 - (i % 2) * 0.38;
          const layer = Math.floor(i / 2);
          iceBoxes.push([x, floorY + 0.11 + layer * 0.22, sideZ]);
        }
      } else if (item.type === 'gear' || item.type === 'fuel' || item.type === 'custom') {
        const n = Math.min(5, Math.max(1, Math.ceil(item.totalWeight / 40)));
        for (let i = 0; i < n; i++) {
          const x = -usableL * 0.48 + (i % 2) * 0.3;
          const layer = Math.floor(i / 2);
          gearBoxes.push([x, floorY + 0.11 + layer * 0.2, sideZ * 0.95]);
        }
      }
    }

    return {
      crewPositions: crew,
      catchPositions: catchCrates,
      icePositions: iceBoxes,
      gearPositions: gearBoxes,
    };
  }, [boat.B, boat.L, floorY, load.items]);

  const bilgeHeight = bilgeCm > 0 ? Math.min(depth * 0.38, (bilgeCm / 100) * 1.15) : 0;

  return (
    <group>
      {/* Translucent sloshing bilge water inside hull bottom */}
      {bilgeCm > 0 && boat.id !== 'kattumaram' && (
        <mesh position={[0, Math.max(0.11, depth * 0.16) + bilgeHeight * 0.5, 0]}>
          {boat.id === 'coracle' ? (
            <cylinderGeometry args={[boat.B * 0.39, boat.B * 0.34, Math.max(0.04, bilgeHeight), 24]} />
          ) : (
            <boxGeometry args={[boat.L * 0.52, Math.max(0.04, bilgeHeight), boat.B * 0.62]} />
          )}
          <meshPhysicalMaterial
            color="#0284c7"
            transparent
            opacity={0.62}
            roughness={0.12}
            metalness={0.05}
            transmission={0.2}
          />
        </mesh>
      )}

      {crewPositions.map((pos, i) => (
        <CrewFigure key={`crew-${i}`} position={pos} />
      ))}

      {catchPositions.map((pos, i) => (
        <mesh key={`catch-${i}`} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.16, 0.26]} />
          <meshStandardMaterial color="#0284c7" roughness={0.45} metalness={0.08} />
        </mesh>
      ))}

      {icePositions.map((pos, i) => (
        <group key={`ice-${i}`} position={pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.21, 0.28]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.11, 0]} castShadow>
            <boxGeometry args={[0.37, 0.03, 0.29]} />
            <meshStandardMaterial color="#0891b2" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {gearPositions.map((pos, i) => (
        <mesh key={`gear-${i}`} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.2, 0.24]} />
          <meshStandardMaterial color="#d97706" roughness={0.58} metalness={0.12} />
        </mesh>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Buoyant Animated Vessel Group (Syncs Heel, Sinkage, & Roll Period)         */
/* -------------------------------------------------------------------------- */

function LiveBuoyantVessel({
  boat,
  load,
  physics,
  targetHeelDeg,
  sensorActive,
  reducedMotion,
}: {
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult;
  targetHeelDeg: number;
  sensorActive: boolean;
  reducedMotion: boolean;
}): ReactNode {
  const groupRef = useRef<THREE.Group>(null);
  const depth = boat.depth ?? boat.T * 1.5;

  // Map effective draft smoothly onto visible freeboard so boat floats realistically
  const fbCm = physics.wolfson?.freeboardCm ?? Math.max(0, depth - (physics.effectiveDraft ?? boat.T)) * 100;
  const fbRatio = Math.max(0, Math.min(1, fbCm / Math.max(20, depth * 100)));
  const visualDraft = Math.max(0.08, Math.min(depth * 0.72, depth * (0.28 + (1 - fbRatio) * 0.36)));

  const rollPeriodS = Number.isFinite(physics.rollPeriod)
    ? Math.max(1.8, Math.min(6.0, physics.rollPeriod))
    : 4.5;

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(0.05, delta);
    const tClock = state.clock.elapsedTime;
    const waveHeave = reducedMotion
      ? 0.02
      : (Math.sin(tClock * 1.15) * Math.cos(tClock * 0.72) + Math.sin(-tClock * 1.55) * 0.45) * 0.036;

    const bobAmpRad = reducedMotion
      ? 0
      : sensorActive
      ? 0.01
      : physics.verdict === 'danger'
      ? 0.055
      : physics.verdict === 'caution'
      ? 0.034
      : 0.022;

    const phase = (2 * Math.PI * tClock) / rollPeriodS;
    // Rotate around X axis for transverse heel (port/starboard roll along beam Z axis)
    const targetRollRad = (targetHeelDeg * Math.PI) / 180 + Math.sin(phase) * bobAmpRad;
    const targetPitchRad = reducedMotion ? 0 : Math.cos(tClock * 0.85) * 0.014;
    const targetY = -visualDraft + waveHeave;

    const lerpRate = sensorActive ? 14 : 6;
    const alpha = 1 - Math.exp(-lerpRate * dt);
    grp.position.y += (targetY - grp.position.y) * alpha;
    grp.rotation.x += (targetRollRad - grp.rotation.x) * alpha;
    grp.rotation.z += (targetPitchRad - grp.rotation.z) * alpha;
  });

  // Subtle status halo ring floating around the hull on the water surface
  const ringColor =
    physics.verdict === 'safe' ? '#22c55e' : physics.verdict === 'caution' ? '#f59e0b' : '#ef4444';

  return (
    <group>
      <group ref={groupRef} position={[0, -visualDraft, 0]}>
        <HullMesh boat={boat} depth={depth} />
        <LiveCargoProps boat={boat} load={load} depth={depth} />
      </group>

      {/* Subtle translucent safety status ring on the ocean */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry
          args={[
            Math.max(boat.L, boat.B) * 0.56,
            Math.max(boat.L, boat.B) * 0.585,
            64,
          ]}
        />
        <meshBasicMaterial color={ringColor} transparent opacity={0.42} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive Camera Rig (360° Orbit + Pinch/Zoom + Reset)                   */
/* -------------------------------------------------------------------------- */

function InteractiveCameraRig({
  boat,
  zoomCommand,
}: {
  boat: BoatSpec;
  zoomCommand: { type: 'in' | 'out' | 'reset'; nonce: number };
}): ReactNode {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const baseDist = Math.max(5.6, boat.L * 1.08);
  const depth = boat.depth ?? boat.T * 1.5;

  useEffect(() => {
    const controls = controlsRef.current;
    camera.position.set(baseDist * 0.68, baseDist * 0.42, baseDist * 0.78);
    if (controls) {
      controls.target.set(0, depth * 0.25, 0);
      controls.update();
    }
  }, [boat.id, baseDist, depth, camera]);

  useEffect(() => {
    if (zoomCommand.nonce === 0) return;
    const controls = controlsRef.current;
    const target = controls ? controls.target : new THREE.Vector3(0, depth * 0.25, 0);

    if (zoomCommand.type === 'reset') {
      camera.position.set(baseDist * 0.68, baseDist * 0.42, baseDist * 0.78);
      controls?.update();
      return;
    }

    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.type === 'in' ? 0.76 : 1.28;
    const minDist = Math.max(2.2, boat.B * 1.45);
    const maxDist = Math.max(12, boat.L * 2.25);
    offset.setLength(Math.max(minDist, Math.min(maxDist, offset.length() * factor)));
    camera.position.copy(target).add(offset);
    controls?.update();
  }, [zoomCommand, baseDist, depth, boat.B, boat.L, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.075}
      minDistance={Math.max(2.2, boat.B * 1.45)}
      maxDistance={Math.max(12, boat.L * 2.25)}
      maxPolarAngle={Math.PI * 0.475}
      minPolarAngle={0.18}
    />
  );
}

export function LiveBoat3DScene({
  boat,
  load,
  physics,
  targetHeelDeg,
  sensorActive,
  isNight,
  reducedMotion,
  zoomCommand,
}: LiveBoat3DSceneProps): ReactNode {
  const baseDist = Math.max(5.6, boat.L * 1.08);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: isNight ? 0.95 : 1.12,
        powerPreference: 'default',
      }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <PerspectiveCamera
        makeDefault
        fov={38}
        near={0.1}
        far={120}
        position={[baseDist * 0.68, baseDist * 0.42, baseDist * 0.78]}
      />

      <fog attach="fog" args={[isNight ? '#163554' : '#c9e9f6', 14, 42]} />

      <SkyDome isNight={isNight} />

      {/* Offline procedural HDR reflections — zero CDN calls */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="ring"
          intensity={isNight ? 0.6 : 1.8}
          color={isNight ? '#60a5fa' : '#e0f2fe'}
          position={[0, 10, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="circle"
          intensity={isNight ? 1.2 : 3.2}
          color={isNight ? '#bae6fd' : '#fff7ed'}
          position={[12, 8, -10]}
          scale={6}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.35 : 0.9}
          color={isNight ? '#0c4a6e' : '#0284c7'}
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[28, 28, 1]}
        />
      </Environment>

      {/* Studio-grade coastal lighting rig */}
      <hemisphereLight
        args={[isNight ? '#7dd3fc' : '#e0f2fe', isNight ? '#082f49' : '#0f5c78', isNight ? 0.55 : 0.95]}
      />
      <directionalLight
        position={[8, 9.5, -7]}
        intensity={isNight ? 1.15 : 2.6}
        color={isNight ? '#bae6fd' : '#fff5de'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-7, 4.5, 6]}
        intensity={isNight ? 0.4 : 0.85}
        color={isNight ? '#38bdf8' : '#cfe9f7'}
      />

      <RealisticOcean boat={boat} isNight={isNight} reducedMotion={reducedMotion} />

      <LiveBuoyantVessel
        boat={boat}
        load={load}
        physics={physics}
        targetHeelDeg={targetHeelDeg}
        sensorActive={sensorActive}
        reducedMotion={reducedMotion}
      />

      <InteractiveCameraRig boat={boat} zoomCommand={zoomCommand} />
    </Canvas>
  );
}

export default LiveBoat3DScene;
