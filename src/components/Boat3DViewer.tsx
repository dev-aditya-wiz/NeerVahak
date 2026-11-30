/**
 * NeerVahak - Holographic 3D Engine
 * High-fidelity glowing 3D boat models using Three.js
 */

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Float, MeshDistortMaterial, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';

// Holographic Material Component
const HologramMaterial = ({ color = '#0ea5e9', opacity = 0.6 }) => {
  return (
    <meshPhongMaterial
      color={color}
      transparent
      opacity={opacity}
      wireframe
      emissive={color}
      emissiveIntensity={2}
      side={THREE.DoubleSide}
    />
  );
};

// Procedural Hull Geometries
const getHullGeometry = (boat: BoatSpec) => {
  const { id, L, B, T } = boat;

  switch (id) {
    case 'coracle':
      // Circular basket boat
      return new THREE.SphereGeometry(B/2, 32, 16, 0, Math.PI * 2, Math.PI/2, Math.PI/2);
    case 'kattumaram':
      // 3-log lashed raft (simplified as 3 cylinders)
      const group = new THREE.Group();
      for(let i=-1; i<=1; i++) {
        const log = new THREE.CylinderGeometry(T/2, T/2, L, 12);
        log.rotateZ(Math.PI/2);
        log.translate(0, i * (B/3), 0);
        group.add(new THREE.Mesh(log));
      }
      return group;
    case 'dugout_canoe':
      // Simple narrow tube cut in half
      return new THREE.CylinderGeometry(B/2, B/2, L, 32, 1, true, 0, Math.PI);
    default:
      // Traditional plank-built pointed hull (Vallam, Padagu, etc.)
      const shape = new THREE.Shape();
      shape.moveTo(-L/2, 0);
      shape.quadraticCurveTo(0, B/2, L/2, 0);
      shape.quadraticCurveTo(0, -B/2, -L/2, 0);

      const settings = {
        steps: 2,
        depth: T,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        segments: 32
      };
      return new THREE.ExtrudeGeometry(shape, settings);
  }
};

// Load Item Component
const HologramCargo = ({ type, position, scale = 0.2 }) => {
  const mesh = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (mesh.current) {
      mesh.current.position.y += Math.sin(state.clock.elapsedTime * 2) * 0.001;
    }
  });

  return (
    <mesh position={[position.x, position.z, position.y]} scale={scale}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.5} transparent opacity={0.8} />
    </mesh>
  );
};

export const BoatHologram = ({ boat, physics, load }: { boat: BoatSpec, physics: PhysicsResult, load: LoadState }) => {
  const hull = useMemo(() => getHullGeometry(boat), [boat]);
  const group = useRef<THREE.Group>(null);

  // Sync tilt with physics
  useFrame(() => {
    if (group.current) {
      // Dynamic rotation based on stability
      const targetHeel = (physics.GM < 0.3 ? Math.PI / 12 : 0);
      group.current.rotation.z += (targetHeel - group.current.rotation.z) * 0.1;
    }
  });

  return (
    <group ref={group}>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        {/* The Hull */}
        {hull instanceof THREE.Group ? (
          <primitive object={hull}>
             <HologramMaterial />
          </primitive>
        ) : (
          <mesh geometry={hull} rotation={[Math.PI / 2, 0, 0]}>
            <HologramMaterial />
          </mesh>
        )}

        {/* Cargo */}
        {load.items.map((item, i) => (
          <HologramCargo
            key={i}
            type={item.type}
            position={{ x: item.position.x * 2, y: item.position.y, z: 0.5 }}
          />
        ))}

        {/* Center of Gravity Marker */}
        <mesh position={[0, 0, physics.KG]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </Float>
    </group>
  );
};

export const Boat3DViewer = ({ boat, physics, load, className = "" }) => {
  return (
    <div className={`h-[400px] w-full bg-navy-950 rounded-3xl relative overflow-hidden shadow-2xl border border-sea-500/30 ${className}`}>
      {/* Glow Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-sea-500/10 via-transparent to-transparent pointer-events-none" />

      {/* Scanline Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] pointer-events-none opacity-20" />

      <Canvas shadows>
        <PerspectiveCamera makeDefault position={[5, 5, 5]} fov={50} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#0ea5e9" />
        <spotLight position={[0, 10, 0]} angle={0.15} penumbra={1} intensity={2} color="#0ea5e9" castShadow />

        <React.Suspense fallback={null}>
          <BoatHologram boat={boat} physics={physics} load={load} />
        </React.Suspense>

        <OrbitControls
          enablePan={false}
          minDistance={3}
          maxDistance={12}
          autoRotate
          autoRotateSpeed={0.5}
        />

        <ContactShadows resolution={1024} scale={20} blur={2} opacity={0.25} far={10} color="#0ea5e9" />
      </Canvas>

      {/* Stats Overlay */}
      <div className="absolute bottom-4 left-4 right-4 flex justify-between pointer-events-none">
        <div className="bg-navy-900/80 backdrop-blur-md border border-sea-500/40 rounded-xl px-3 py-2">
          <p className="text-[10px] text-sea-400 font-bold uppercase tracking-tighter">Vessel Class</p>
          <p className="text-sm font-bold text-white uppercase">{boat.name}</p>
        </div>
        <div className="bg-navy-900/80 backdrop-blur-md border border-sea-500/40 rounded-xl px-3 py-2 text-right">
          <p className="text-[10px] text-sea-400 font-bold uppercase tracking-tighter">Real-Time Stability</p>
          <p className={`text-sm font-bold ${physics.verdict === 'safe' ? 'text-success' : 'text-danger'}`}>
            {physics.verdict.toUpperCase()} (GM {physics.GM.toFixed(2)}m)
          </p>
        </div>
      </div>
    </div>
  );
};