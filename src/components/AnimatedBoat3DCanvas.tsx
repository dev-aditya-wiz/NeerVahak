/**
 * NeerVahak - Lazy Three.js Canvas for AnimatedBoat3D
 * Renders uploaded GLB boat figures (fishing-boat, kayak, rowboat, sailboat)
 * with inverted hull reflection, reflective Fresnel ocean plane, and wake foam.
 */

import { useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { BoatSpec } from '../engine/types';
import { BoatGLBModel, resolveBoatModelUrl, type BoatFigureId } from './BoatGLBModel';

interface AnimatedBoat3DCanvasProps {
  boat?: BoatSpec;
  figureId?: BoatFigureId;
  dpr?: number;
  foamIntensity?: number;
}

const REFLECTIVE_WATER_VERT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 1.1 + uTime * 1.4) * cos(pos.y * 0.9 + uTime * 1.1);
    float w2 = sin((pos.x - pos.y) * 1.6 - uTime * 1.8) * 0.45;
    float wave = (w1 + w2) * 0.055;
    pos.z += wave;
    vWave = wave;
    vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const REFLECTIVE_WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uFoamIntensity;
  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;

  void main() {
    vec3 deep = vec3(0.02, 0.14, 0.27);
    vec3 crest = vec3(0.06, 0.54, 0.82);
    float h = clamp(vWave * 8.0 + 0.5, 0.0, 1.0);
    vec3 col = mix(deep, crest, h);

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 2.5);
    col += vec3(0.35, 0.80, 0.96) * fresnel * 0.45;

    float distCenter = length(vWorldPos.xz);
    float wake = smoothstep(2.8, 0.65, distCenter) * (0.5 + 0.5 * sin(distCenter * 7.0 - uTime * 3.0));
    float foam = (smoothstep(0.76, 1.0, h) * 0.35 + wake * 0.25) * uFoamIntensity;
    col = mix(col, vec3(0.95, 0.99, 1.0), clamp(foam, 0.0, 0.8));

    gl_FragColor = vec4(col, 0.78);
  }
`;

function HeroBoatAndReflection({
  boat,
  figureId,
  foamIntensity = 0.5,
}: {
  boat?: BoatSpec;
  figureId?: BoatFigureId;
  foamIntensity?: number;
}): ReactNode {
  const boatGroupRef = useRef<THREE.Group>(null);
  const reflectionRef = useRef<THREE.Group>(null);
  const waterMatRef = useRef<THREE.ShaderMaterial>(null);

  const length = boat ? Math.min(4.8, Math.max(2.6, boat.L * 0.36)) : 3.6;
  const beam = boat ? Math.min(1.9, Math.max(0.85, boat.B * 0.45)) : 1.35;
  const depth = boat ? Math.min(0.95, Math.max(0.42, (boat.depth ?? boat.T * 1.5) * 0.52)) : 0.65;
  const modelUrl = resolveBoatModelUrl(boat, figureId);

  const fallbackGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-length / 2, 0);
    shape.quadraticCurveTo(0, beam / 2, length / 2, 0);
    shape.quadraticCurveTo(0, -beam / 2, -length / 2, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      steps: 1,
      depth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      curveSegments: 22,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [length, beam, depth]);

  const waterUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFoamIntensity: { value: foamIntensity },
    }),
    [foamIntensity]
  );

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (waterMatRef.current) {
      waterMatRef.current.uniforms.uTime.value = t;
    }

    const bobY = Math.sin(t * 1.4) * 0.04;
    const rollX = Math.sin(t * 1.1) * 0.045;
    const pitchZ = Math.cos(t * 0.85) * 0.022;

    if (boatGroupRef.current) {
      boatGroupRef.current.position.y = bobY - depth * 0.34;
      boatGroupRef.current.rotation.x = rollX;
      boatGroupRef.current.rotation.z = pitchZ;
    }
    if (reflectionRef.current) {
      reflectionRef.current.position.y = -bobY - depth * 0.25;
      reflectionRef.current.rotation.x = -rollX;
      reflectionRef.current.rotation.z = pitchZ;
    }
  });

  const fallbackHull = (
    <mesh geometry={fallbackGeo}>
      <meshStandardMaterial color="#0ea5e9" roughness={0.32} metalness={0.18} side={THREE.DoubleSide} />
    </mesh>
  );

  return (
    <>
      {/* Main Floating 3D GLB Vessel */}
      <group ref={boatGroupRef}>
        <BoatGLBModel
          url={modelUrl}
          targetL={length}
          targetB={beam}
          targetDepth={depth}
          fallback={fallbackHull}
        />
      </group>

      {/* Inverted Submerged Hull Reflection */}
      <group ref={reflectionRef} scale={[1, -0.65, 1]}>
        <BoatGLBModel
          url={modelUrl}
          targetL={length}
          targetB={beam}
          targetDepth={depth}
          reflectionOnly
          fallback={null}
        />
      </group>

      {/* Reflective Animated Water Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[20, 20, 48, 48]} />
        <shaderMaterial
          ref={waterMatRef}
          uniforms={waterUniforms}
          vertexShader={REFLECTIVE_WATER_VERT}
          fragmentShader={REFLECTIVE_WATER_FRAG}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

export default function AnimatedBoat3DCanvas({
  boat,
  figureId,
  dpr = 1.5,
  foamIntensity = 0.5,
}: AnimatedBoat3DCanvasProps): ReactNode {
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [3.3, 2.0, 4.2], fov: 42, near: 0.2, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 5]} intensity={1.25} color="#f0f9ff" />
      <directionalLight position={[-4, 5, -4]} intensity={0.55} color="#38bdf8" />
      <HeroBoatAndReflection boat={boat} figureId={figureId} foamIntensity={foamIntensity} />
      <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI * 0.48} />
    </Canvas>
  );
}
