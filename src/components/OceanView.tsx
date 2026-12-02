/**
 * NeerVahak - Ocean View Component
 * Simplified ocean visualization using R3F hooks
 * Memory-efficient for entry-level phones
 */

import type { ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

interface OceanViewProps {
  width?: number;
  height?: number;
  boatDimensions?: { length: number; beam: number };
  className?: string;
}

function OceanPlane({
  waveHeight = 0.3
}: {
  waveHeight?: number;
  waveSpeed?: number;
}): ReactNode {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -waveHeight, 0]}>
      <planeGeometry args={[10, 6, 64, 36]} />
      <meshStandardMaterial
        color={new THREE.Color(0x1c2b3d)}
        transparent
        opacity={0.7}
        roughness={0.8}
        metalness={0.1}
        wireframe={false}
      />
      <meshStandardMaterial
        color={new THREE.Color(0x38bdf8)}
        transparent
        opacity={0.2}
        roughness={0.5}
        metalness={0.3}
        wireframe={true}
      />
    </mesh>
  );
}

export function OceanView({
  width = 400,
  height = 300,
  boatDimensions,
  className = ''
}: OceanViewProps): ReactNode {
  return (
    <div
      className={className}
      style={{
        width: '100%',
        height: '100%',
        maxWidth: width,
        maxHeight: height
      }}
    >
      <Canvas
        camera={{ position: [0, Math.max(8, (boatDimensions?.length ?? 8) * 0.3), Math.max(15, (boatDimensions?.length ?? 8) * 0.5)], fov: 50 }}
        style={{ width: '100%', height: '100%' }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#1e293b']} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 15, 10]} intensity={0.8} color={0xffffff} />
        <OceanPlane waveHeight={0.4} waveSpeed={0.8} />
      </Canvas>
    </div>
  );
}