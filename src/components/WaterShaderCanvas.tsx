/**
 * NeerVahak - Lazy-Loaded WebGL Water Shader Canvas
 * Single-pass Gerstner + Procedural FlowMap + Interactive Ripple Shader
 * Optimized for 60fps mobile PWA & offline operation (zero external textures).
 */

import { useMemo, useRef, useEffect, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export type WaterVariant = 'ocean' | 'calm' | 'deep' | 'harbor';

export interface RippleEvent {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  strength?: number;
}

export interface WaterShaderCanvasProps {
  variant?: WaterVariant;
  waveHeight?: number;
  waveSpeed?: number;
  foamIntensity?: number;
  dpr?: number;
  segments?: number;
  boatPosition?: { x: number; z: number };
  lastRipple?: RippleEvent | null;
}

const VARIANT_PALETTES: Record<
  WaterVariant,
  { deep: string; shallow: string; crest: string; bg: string }
> = {
  ocean: { deep: '#071b2e', shallow: '#0369a1', crest: '#38bdf8', bg: '#0b1526' },
  calm: { deep: '#0c233a', shallow: '#0284c7', crest: '#7dd3fc', bg: '#0e1b2e' },
  deep: { deep: '#040d1a', shallow: '#0c4a6e', crest: '#0ea5e9', bg: '#050b14' },
  harbor: { deep: '#0a2533', shallow: '#0d9488', crest: '#2dd4bf', bg: '#081b24' },
};

let cachedFlowTexture: THREE.DataTexture | null = null;

/**
 * Precomputes an offline procedural FlowMap texture once and caches it.
 */
function getProceduralFlowMap(): THREE.DataTexture {
  if (cachedFlowTexture) return cachedFlowTexture;

  const size = 64;
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      // Swirl + coastal current vector encoded in RG channels
      const fx = 0.5 + 0.35 * Math.sin(nx * 2 + Math.cos(ny));
      const fy = 0.5 + 0.35 * Math.cos(ny * 2 - Math.sin(nx));
      data[idx] = Math.floor(Math.max(0, Math.min(255, fx * 255)));
      data[idx + 1] = Math.floor(Math.max(0, Math.min(255, fy * 255)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  cachedFlowTexture = texture;
  return texture;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uWaveSpeed;
  uniform sampler2D uFlowMap;
  uniform vec4 uRipples[4];
  uniform vec2 uBoatPos;

  varying vec2 vUv;
  varying float vElevation;
  varying float vRipple;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Sample procedural flow map for directional drift
    vec2 flow = (texture2D(uFlowMap, uv * 2.0 + uTime * 0.02).rg - 0.5) * 2.0;

    float t = uTime * uWaveSpeed;
    float w1 = sin(pos.x * 0.45 + t + flow.x * 0.6) * cos(pos.y * 0.35 + t * 0.8);
    float w2 = sin((pos.x * 0.7 - pos.y * 0.55) - t * 1.25) * 0.55;
    float w3 = cos(pos.x * 1.15 + pos.y * 0.9 + t * 1.55) * 0.25;

    float rippleSum = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 rp = uRipples[i];
      float age = uTime - rp.z;
      if (rp.w > 0.0 && age >= 0.0 && age < 2.6) {
        vec2 rpWorld = (rp.xy - 0.5) * vec2(44.0, 44.0);
        float d = distance(pos.xy, vec2(rpWorld.x, -rpWorld.y));
        float wave = sin(d * 2.6 - age * 8.5) * exp(-d * 0.22) * exp(-age * 1.35);
        rippleSum += wave * rp.w;
      }
    }

    // Subtle wake around boat position
    float boatDist = distance(pos.xy, vec2(uBoatPos.x, -uBoatPos.y));
    float wake = sin(boatDist * 2.2 - t * 2.0) * exp(-boatDist * 0.35) * 0.25;

    float elevation = (w1 + w2 + w3) * uWaveHeight + rippleSum * 0.45 + wake;
    pos.z += elevation;

    vElevation = elevation;
    vRipple = abs(rippleSum) + abs(wake);
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFoamIntensity;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uCrestColor;
  uniform vec3 uSunDirection;
  uniform sampler2D uFlowMap;

  varying vec2 vUv;
  varying float vElevation;
  varying float vRipple;
  varying vec3 vWorldPos;

  void main() {
    vec2 flowSample = texture2D(uFlowMap, vUv * 3.0 + vec2(uTime * 0.03, -uTime * 0.02)).rg;

    float heightNorm = clamp(vElevation * 0.85 + 0.5, 0.0, 1.0);
    vec3 waterColor = mix(uDeepColor, uShallowColor, heightNorm);
    waterColor = mix(waterColor, uCrestColor, smoothstep(0.6, 1.0, heightNorm) * 0.65);

    // Approximate normal perturbation from flow + wave slope
    vec3 normal = normalize(vec3(
      (flowSample.r - 0.5) * 0.5 + dFdx(vElevation) * 3.5,
      1.0,
      (flowSample.g - 0.5) * 0.5 + dFdy(vElevation) * 3.5
    ));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
    vec3 sunDir = normalize(uSunDirection);
    float spec = pow(max(dot(reflect(-sunDir, normal), viewDir), 0.0), 28.0);

    // Crest + ripple foam
    float foamMask = smoothstep(0.68, 0.98, heightNorm) * uFoamIntensity;
    foamMask += clamp(vRipple * 1.4, 0.0, 0.7) * uFoamIntensity;

    vec3 finalColor = waterColor + vec3(0.45, 0.78, 0.96) * fresnel * 0.35 + vec3(1.0) * spec * 0.45;
    finalColor = mix(finalColor, vec3(0.94, 0.98, 1.0), clamp(foamMask, 0.0, 0.85));

    // Soft edge vignette so background blends into page
    float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                   * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);

    gl_FragColor = vec4(finalColor, 0.78 * edgeFade + 0.16);
  }
`;

function WaterShaderPlane({
  variant = 'ocean',
  waveHeight = 0.35,
  waveSpeed = 0.8,
  foamIntensity = 0.5,
  segments = 56,
  boatPosition = { x: 0, z: 0 },
  lastRipple = null,
}: Omit<WaterShaderCanvasProps, 'dpr'>): ReactNode {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const rippleSlotRef = useRef(0);
  const clockRef = useRef(0);
  const flowMap = useMemo(() => getProceduralFlowMap(), []);

  const palette = VARIANT_PALETTES[variant];

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveHeight: { value: waveHeight },
      uWaveSpeed: { value: waveSpeed },
      uFoamIntensity: { value: foamIntensity },
      uFlowMap: { value: flowMap },
      uDeepColor: { value: new THREE.Color(palette.deep) },
      uShallowColor: { value: new THREE.Color(palette.shallow) },
      uCrestColor: { value: new THREE.Color(palette.crest) },
      uSunDirection: { value: new THREE.Vector3(0.45, 0.9, 0.35) },
      uBoatPos: { value: new THREE.Vector2(boatPosition.x, boatPosition.z) },
      uRipples: {
        value: [
          new THREE.Vector4(0.5, 0.5, -10, 0),
          new THREE.Vector4(0.5, 0.5, -10, 0),
          new THREE.Vector4(0.5, 0.5, -10, 0),
          new THREE.Vector4(0.5, 0.5, -10, 0),
        ],
      },
    }),
    // Uniform objects are allocated once and mutated in useEffect/useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uWaveHeight.value = waveHeight;
    mat.uniforms.uWaveSpeed.value = waveSpeed;
    mat.uniforms.uFoamIntensity.value = foamIntensity;
    mat.uniforms.uDeepColor.value.set(palette.deep);
    mat.uniforms.uShallowColor.value.set(palette.shallow);
    mat.uniforms.uCrestColor.value.set(palette.crest);
    mat.uniforms.uBoatPos.value.set(boatPosition.x, boatPosition.z);
  }, [waveHeight, waveSpeed, foamIntensity, palette, boatPosition.x, boatPosition.z]);

  useEffect(() => {
    if (!lastRipple || !materialRef.current) return;
    const slot = rippleSlotRef.current % 4;
    rippleSlotRef.current += 1;
    const ripples = materialRef.current.uniforms.uRipples.value as THREE.Vector4[];
    ripples[slot].set(lastRipple.x, lastRipple.y, clockRef.current, lastRipple.strength ?? 1.0);
  }, [lastRipple]);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    clockRef.current = elapsed;
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = elapsed;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2.25, 0, 0]} position={[0, -1.2, 0]}>
      <planeGeometry args={[48, 48, segments, segments]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export default function WaterShaderCanvas({
  variant = 'ocean',
  waveHeight = 0.35,
  waveSpeed = 0.8,
  foamIntensity = 0.5,
  dpr = 1.5,
  segments = 56,
  boatPosition = { x: 0, z: 0 },
  lastRipple = null,
}: WaterShaderCanvasProps): ReactNode {
  const palette = VARIANT_PALETTES[variant];

  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0, 8.5, 16], fov: 46, near: 0.5, far: 120 }}
      gl={{ antialias: dpr >= 1.25, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <color attach="background" args={[palette.bg]} />
      <WaterShaderPlane
        variant={variant}
        waveHeight={waveHeight}
        waveSpeed={waveSpeed}
        foamIntensity={foamIntensity}
        segments={segments}
        boatPosition={boatPosition}
        lastRipple={lastRipple}
      />
    </Canvas>
  );
}
