/**
 * NeerVahak - Animated 3D Background
 * Inspired by OpenTyphoon.ai motion design
 */

import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, SoftShadows } from '@react-three/drei';
import * as THREE from 'three';
import { useMemo, useRef } from 'react';

interface AnimatedBackgroundProps {
  count?: number;
  className?: string;
}

function FloatingShape({
  type,
  position,
  scale,
  color,
  rotationSpeed
}: {
  type: 'sphere' | 'icosahedron' | 'torus';
  position: [number, number, number];
  scale: number;
  color: string;
  rotationSpeed: number;
}): ReactNode {
  const ref = useRef<THREE.Mesh>(null!);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x += rotationSpeed * 0.01;
      ref.current.rotation.y += rotationSpeed * 0.02;
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime + position[0]) * 0.3;
    }
  });

  return (
    <mesh ref={ref} position={position} scale={scale}>
      {type === 'sphere' && (
        <sphereGeometry args={[1, 32, 32]} />
      )}
      {type === 'icosahedron' && (
        <icosahedronGeometry args={[1, 0]} />
      )}
      {type === 'torus' && (
        <torusGeometry args={[1, 0.4, 16, 100]} />
      )}
      <meshStandardMaterial
        color={color}
        transparent
        opacity={0.3}
        wireframe={false}
        envMapIntensity={1}
      />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={0.6}
        wireframe={true}
        envMapIntensity={0.5}
      />
    </mesh>
  );
}

function BackgroundParticles(): ReactNode {
  const particlesRef = useRef<THREE.Points>(null!);

  const particleCount = 200;
  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = Math.sin(i * 12.9898) * 10;
      pos[i * 3 + 1] = Math.sin(i * 78.233) * 10;
      pos[i * 3 + 2] = Math.sin(i * 37.719) * 10;
    }
    return pos;
  }, [particleCount]);

  useFrame(() => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y += 0.001;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry attach="geometry">
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={particleCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        attach="material"
        color="#0ea5e9"
        size={0.1}
        sizeAttenuation={true}
        transparent
        opacity={0.2}
      />
    </points>
  );
}

function Shapes({ count = 12 }: { count?: number }): ReactNode {
  const shapes: ReactNode[] = [];

  for (let i = 0; i < count; i++) {
    const type = ['sphere', 'icosahedron', 'torus'][i % 3] as 'sphere' | 'icosahedron' | 'torus';
    const scale = 0.3 + ((Math.sin(i * 91.7) + 1) / 2) * 0.7;
    const color = ['#0ea5e9', '#38bdf8', '#7dd3fc', '#059669'][i % 4];
    const rotationSpeed = 0.5 + ((Math.sin(i * 45.3) + 1) / 2) * 1.5;

    const position: [number, number, number] = [
      Math.sin(i * 12.9898) * 7.5,
      Math.sin(i * 78.233) * 5,
      Math.sin(i * 37.719) * 5,
    ];

    shapes.push(
      <FloatingShape
        key={i}
        type={type}
        position={position}
        scale={scale}
        color={color}
        rotationSpeed={rotationSpeed}
      />
    );
  }

  return <>{shapes}</>;
}

export function AnimatedBackground({ count = 12, className = '' }: AnimatedBackgroundProps): ReactNode {
  return (
    <div className={`fixed inset-0 -z-10 overflow-hidden ${className}`}>
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
        }}
      >
        <color attach="background" args={['#0f172a']} />

        {/* Soft shadows */}
        <SoftShadows size={25} samples={10} focus={0.5} />

        {/* Ambient and directional lighting */}
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[-5, -5, -5]}
          intensity={1}
          color="#38bdf8"
        />
        <directionalLight
          position={[5, 5, 5]}
          intensity={0.5}
          color="#0ea5e9"
        />

        {/* Floating shapes */}
        <Shapes count={count} />

        {/* Background particles */}
        <BackgroundParticles />

        {/* Contact shadow at bottom */}
        <ContactShadows
          position={[0, -3, 0]}
          opacity={0.4}
          scale={15}
          blur={2}
        />
      </Canvas>
    </div>
  );
}