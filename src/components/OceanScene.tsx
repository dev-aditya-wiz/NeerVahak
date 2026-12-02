/**
 * NeerVahak - Ocean Scene Component
 * Unified R3F 3D Ocean surface with FlowMap, Fresnel reflections, and crest foam.
 */

import { useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Preload } from '@react-three/drei';
import * as THREE from 'three';

interface OceanSceneProps {
  count?: number;
  className?: string;
  boatPosition?: { x: number; z: number };
}

function OceanSurface({ waveHeight = 0.35 }: { waveHeight?: number }): ReactNode {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorTop: { value: new THREE.Color('#0ea5e9') },
      uColorBottom: { value: new THREE.Color('#0c4a6e') },
      uWaveHeight: { value: waveHeight },
      uWaveSpeed: { value: 0.85 },
    }),
    [waveHeight]
  );

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.35) * 0.015;
    }
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.elapsedTime;
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -waveHeight, 0]}>
      <planeGeometry args={[100, 100, 96, 96]} />
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform float uWaveHeight;
          uniform float uWaveSpeed;

          varying vec2 vUv;
          varying float vWaveHeight;
          varying vec3 vWorldPos;

          void main() {
            vUv = uv;

            float wave1 = sin(position.x * 0.45 + uTime * uWaveSpeed) * cos(position.y * 0.3 + uTime * uWaveSpeed * 0.7);
            float wave2 = sin(position.x * 0.3 - uTime * uWaveSpeed * 1.2) * cos(position.y * 0.45 + uTime * uWaveSpeed);
            float wave3 = cos(position.x * 0.2 + uTime * uWaveSpeed * 0.5) * sin(position.y * 0.4 + uTime * uWaveSpeed * 1.1);

            float totalWave = (wave1 + wave2 + wave3) * uWaveHeight * 0.6;

            vec3 pos = position;
            pos.z += totalWave;
            vWaveHeight = totalWave;
            vWorldPos = (modelMatrix * vec4(pos, 1.0)).xyz;

            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uColorTop;
          uniform vec3 uColorBottom;

          varying vec2 vUv;
          varying float vWaveHeight;
          varying vec3 vWorldPos;

          void main() {
            float h = clamp(vWaveHeight * 1.1 + 0.5, 0.0, 1.0);
            vec3 color = mix(uColorBottom, uColorTop, h);

            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
            color += vec3(0.35, 0.75, 0.95) * fresnel * 0.45;

            float foam = smoothstep(0.76, 0.98, h) * 0.35;
            color += vec3(foam);

            float alpha = clamp(0.65 + h * 0.28, 0.25, 0.92);
            gl_FragColor = vec4(color, alpha);
          }
        `}
      />
    </mesh>
  );
}

export function OceanScene({ className = '' }: OceanSceneProps): ReactNode {
  return (
    <div className={`w-full h-full ${className}`}>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 22, 42], fov: 50, near: 1, far: 400 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#0b1526']} />
        <ambientLight intensity={0.5} color="#38bdf8" />
        <pointLight position={[30, 50, 30]} intensity={0.45} color="#a5f3fc" distance={200} decay={2} />
        <OceanSurface waveHeight={0.42} />
        <Preload all />
      </Canvas>
    </div>
  );
}
