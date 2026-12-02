/**
 * NeerVahak - 3D GLB Boat Model Loader & Normalizer
 * Loads the 4 uploaded GLB boat figures (fishing-boat, kayak, rowboat, sailboat),
 * aligns Z-forward models to X-axis hull coordinates, grounds keel at Y=0,
 * scales to vessel L/B/depth, and provides a clean error boundary fallback.
 */

import React, { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { BoatSpec } from '../engine/types';

export type BoatFigureId = 'fishing-boat' | 'kayak' | 'rowboat' | 'sailboat';

export interface BoatFigureOption {
  id: BoatFigureId;
  label: string;
  url: string;
}

export const BOAT_GLB_FIGURES: BoatFigureOption[] = [
  { id: 'fishing-boat', label: 'Fishing Boat', url: '/boats/fishing-boat.glb' },
  { id: 'kayak', label: 'Kayak / Canoe', url: '/boats/kayak.glb' },
  { id: 'rowboat', label: 'Rowboat / Vallam', url: '/boats/rowboat.glb' },
  { id: 'sailboat', label: 'Sailboat / Padagu', url: '/boats/sailboat.glb' },
];

/**
 * Maps any traditional Indian craft to its matching GLB 3D figure.
 */
export function resolveBoatModelUrl(boat?: BoatSpec | null, overrideFigure?: BoatFigureId): string {
  if (overrideFigure) {
    const found = BOAT_GLB_FIGURES.find((f) => f.id === overrideFigure);
    if (found) return found.url;
  }

  if (boat?.modelUrl) return boat.modelUrl;

  switch (boat?.id) {
    case 'kattumaram':
    case 'dugout_canoe':
      return '/boats/kayak.glb';
    case 'plank_vallam':
    case 'masula_boat':
    case 'coracle':
      return '/boats/rowboat.glb';
    case 'padagu':
      return '/boats/sailboat.glb';
    case 'hodi':
    case 'chandipur_boat':
    default:
      return '/boats/fishing-boat.glb';
  }
}

interface BoatGLBMeshProps {
  url: string;
  targetL: number;
  targetB: number;
  targetDepth: number;
  reflectionOnly?: boolean;
}

function BoatGLBMeshInner({
  url,
  targetL,
  targetB,
  targetDepth,
  reflectionOnly = false,
}: BoatGLBMeshProps): ReactNode {
  const { scene } = useGLTF(url);

  const normalized = useMemo(() => {
    const wrapper = new THREE.Group();
    const cloned = scene.clone(true);

    // GLB models are authored with length along Z; rotate +90deg around Y to align with X
    cloned.rotation.y = Math.PI / 2;

    if (reflectionOnly) {
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.material = new THREE.MeshBasicMaterial({
            color: '#38bdf8',
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
        }
      });
    } else {
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
    }

    wrapper.add(cloned);
    wrapper.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(wrapper);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeX = Math.max(0.01, size.x);
    const safeY = Math.max(0.01, size.y);
    const safeZ = Math.max(0.01, size.z);

    // Scale horizontally to vessel L (along X) and B (along Z); preserve tall masts on sailboats
    const scaleX = targetL / safeX;
    const scaleZ = targetB / safeZ;
    const isSailboat = url.includes('sailboat');
    const scaleY = isSailboat ? Math.max(scaleX, scaleZ) * 0.9 : Math.max(targetDepth / safeY, (scaleX + scaleZ) * 0.45);

    cloned.scale.set(scaleX, scaleY, scaleZ);
    wrapper.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(wrapper);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    // Center X and Z at 0, place keel at Y = 0
    cloned.position.x -= scaledCenter.x;
    cloned.position.z -= scaledCenter.z;
    cloned.position.y -= scaledBox.min.y;

    return wrapper;
  }, [scene, targetL, targetB, targetDepth, url, reflectionOnly]);

  return <primitive object={normalized} />;
}

class GLBErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function BoatGLBModel({
  url,
  targetL,
  targetB,
  targetDepth,
  reflectionOnly = false,
  fallback = null,
}: BoatGLBMeshProps & { fallback?: ReactNode }): ReactNode {
  return (
    <GLBErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <BoatGLBMeshInner
          url={url}
          targetL={targetL}
          targetB={targetB}
          targetDepth={targetDepth}
          reflectionOnly={reflectionOnly}
        />
      </Suspense>
    </GLBErrorBoundary>
  );
}

// Preload all 4 GLB figures on client after mount when idle
export function preloadAllBoatGLBs(): void {
  if (typeof window === 'undefined') return;
  for (const fig of BOAT_GLB_FIGURES) {
    try {
      useGLTF.preload(fig.url);
    } catch {
      // Ignore preload errors in non-WebGL test environments
    }
  }
}
