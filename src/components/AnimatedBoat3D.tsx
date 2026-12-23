/**
 * NeerVahak - Interactive Real 3D Boat Showcase (Three.js / WebGL)
 * Renders authentic procedural 3D meshes of all 8 traditional Indian fishing
 * craft (Kattumaram, Dugout Canoe, Plank-Built Vallam, Masula Boat, Coracle,
 * Padagu, Hodi, Chandipur Boat) floating buoyantly on animated GLSL ocean waves
 * with full 360° OrbitControls, Zoom/Reset buttons, and an 8-vessel switcher.
 */

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RotateCcw, ZoomIn, ZoomOut, Move } from 'lucide-react';
import type { BoatSpec } from '../engine/types';
import { boats as allBoatsData } from '../data/boats.json';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';
import type { BoatFigureId } from './BoatGLBModel';
import {
  HullMesh,
  DynamicWaterPlane,
  WAVE_AMP,
  sampleWaveElevationAtOrigin,
  BOAT_3D_ASSET_VERSION,
  getBoat3DImageUrl,
  getLocalizedBoatName,
} from './Boat3DViewer';
import { ErrorBoundary } from './ErrorBoundary';

export { BOAT_3D_ASSET_VERSION, getBoat3DImageUrl, getLocalizedBoatName };

const ALL_BOATS = allBoatsData as unknown as BoatSpec[];

export interface AnimatedBoat3DProps {
  model?: BoatSpec | null;
  figureId?: BoatFigureId;
  showFigureSwitcher?: boolean;
  className?: string;
  height?: string;
  showCaption?: boolean;
  currentLanguage?: string;
  onActiveBoatChange?: (boat: BoatSpec) => void;
}

function FloatingBoatMesh({
  boat,
  reducedMotion,
}: {
  boat: BoatSpec;
  reducedMotion: boolean;
}): ReactNode {
  const groupRef = useRef<THREE.Group>(null);
  const depth = boat.depth ?? boat.T * 1.5;
  // Float naturally ON the water surface with clear visible freeboard
  const visualDraft = Math.max(0.08, Math.min(boat.T, depth * 0.48));

  useFrame((state) => {
    if (!groupRef.current) return;
    if (reducedMotion) {
      groupRef.current.position.y = 0.03;
      groupRef.current.rotation.x = 0;
      groupRef.current.rotation.z = 0;
      return;
    }
    const tClock = state.clock.elapsedTime;
    const waveHeave = sampleWaveElevationAtOrigin(tClock, WAVE_AMP) + 0.04;
    groupRef.current.position.y += (waveHeave - groupRef.current.position.y) * 0.16;
    groupRef.current.rotation.x = Math.sin(tClock * 1.15) * 0.032;
    groupRef.current.rotation.z = Math.cos(tClock * 0.85) * 0.014;
  });

  return (
    <group ref={groupRef}>
      <group position={[0, -visualDraft, 0]}>
        <HullMesh boat={boat} depth={depth} />
      </group>
    </group>
  );
}

function CameraRig({
  boat,
  zoomCommand,
}: {
  boat: BoatSpec;
  zoomCommand: { type: 'in' | 'out' | 'reset'; nonce: number };
}): ReactNode {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const baseDist = Math.max(4.4, boat.L * 0.82);

  // Reframe camera cleanly when switching boats
  useEffect(() => {
    const controls = controlsRef.current;
    camera.position.set(baseDist * 0.68, baseDist * 0.46, baseDist * 0.82);
    if (controls) {
      controls.target.set(0, (boat.depth ?? boat.T * 1.5) * 0.25, 0);
      controls.update();
    }
  }, [boat.id, boat.L, boat.B, boat.T, boat.depth, baseDist, camera]);

  // Wire Zoom In / Zoom Out / Reset buttons directly to OrbitControls camera
  useEffect(() => {
    if (zoomCommand.nonce === 0) return;
    const controls = controlsRef.current;
    const target = controls ? controls.target : new THREE.Vector3(0, 0.2, 0);

    if (zoomCommand.type === 'reset') {
      camera.position.set(baseDist * 0.68, baseDist * 0.46, baseDist * 0.82);
      controls?.update();
      return;
    }

    const offset = camera.position.clone().sub(target);
    const factor = zoomCommand.type === 'in' ? 0.78 : 1.26;
    const minDist = Math.max(2.4, boat.B * 1.35);
    const maxDist = Math.max(13, boat.L * 2.1);
    const nextLen = Math.max(minDist, Math.min(maxDist, offset.length() * factor));
    offset.setLength(nextLen);
    camera.position.copy(target).add(offset);
    controls?.update();
  }, [zoomCommand, baseDist, boat.B, boat.L, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={Math.max(2.4, boat.B * 1.35)}
      maxDistance={Math.max(13, boat.L * 2.1)}
      maxPolarAngle={Math.PI * 0.48}
    />
  );
}

export function AnimatedBoat3D({
  model,
  showFigureSwitcher = true,
  className = '',
  height = 'h-[310px] sm:h-[360px]',
  showCaption = true,
  currentLanguage = 'en',
  onActiveBoatChange,
}: AnimatedBoat3DProps): ReactNode {
  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [zoomCommand, setZoomCommand] = useState<{ type: 'in' | 'out' | 'reset'; nonce: number }>({
    type: 'reset',
    nonce: 0,
  });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Sync switcher when external model prop changes
  const prevModelIdRef = useRef<string | undefined>(model?.id);
  useEffect(() => {
    if (model?.id && model.id !== prevModelIdRef.current) {
      prevModelIdRef.current = model.id;
      setSelectedBoatId(null);
      setZoomCommand((prev) => ({ type: 'reset', nonce: prev.nonce + 1 }));
    }
  }, [model?.id]);

  const activeBoat: BoatSpec =
    (selectedBoatId ? ALL_BOATS.find((b) => b.id === selectedBoatId) : null) ??
    model ??
    ALL_BOATS[0];

  const localizedName = getLocalizedBoatName(activeBoat, currentLanguage);
  const fallbackImg = getBoat3DImageUrl(activeBoat);
  const baseDist = Math.max(4.4, activeBoat.L * 0.82);

  const handleSelectBoat = useCallback(
    (boat: BoatSpec) => {
      setSelectedBoatId(boat.id);
      setZoomCommand((prev) => ({ type: 'reset', nonce: prev.nonce + 1 }));
      onActiveBoatChange?.(boat);
    },
    [onActiveBoatChange]
  );

  return (
    <div className={cn('w-full max-w-2xl mx-auto space-y-3', className)}>
      {/* Real Interactive Three.js 3D Viewport */}
      <div
        className={cn(
          'relative w-full rounded-3xl overflow-hidden border border-sky-400/35 dark:border-sky-400/30 select-none shadow-[0_20px_50px_-15px_rgba(3,105,161,0.35)] dark:shadow-2xl',
          'bg-[radial-gradient(ellipse_at_50%_26%,#154168_0%,#0a1e33_56%,#040d18_100%)]',
          height
        )}
      >
        <ErrorBoundary
          fallback={
            <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-4 text-center">
              <img
                src={fallbackImg}
                alt={localizedName}
                className="max-h-56 rounded-2xl object-contain"
              />
              <span className="text-xs text-sky-200">{localizedName}</span>
            </div>
          }
        >
          <Canvas shadows dpr={[1, 2]}>
            <PerspectiveCamera
              makeDefault
              position={[baseDist * 0.68, baseDist * 0.46, baseDist * 0.82]}
              fov={42}
            />

            {/* Balanced Museum Studio Lighting */}
            <hemisphereLight args={['#bae6fd', '#0f2942', 1.0]} />
            <directionalLight
              position={[7, 11, 6]}
              intensity={1.6}
              color="#fff8ee"
              castShadow
              shadow-mapSize={[1024, 1024]}
            />
            <directionalLight position={[-8, 5, -7]} intensity={0.8} color="#7dd3fc" />
            <pointLight position={[0, 4, -8]} intensity={0.45} color="#38bdf8" />

            <React.Suspense fallback={null}>
              <DynamicWaterPlane waveAmp={WAVE_AMP} hullL={activeBoat.L} hullB={activeBoat.B} />
              <FloatingBoatMesh boat={activeBoat} reducedMotion={reducedMotion} />
            </React.Suspense>

            <CameraRig boat={activeBoat} zoomCommand={zoomCommand} />
          </Canvas>
        </ErrorBoundary>

        {/* Top-Left Orbit Hint */}
        <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/70 border border-sky-300/25 text-[11px] font-semibold text-sky-100 backdrop-blur-md">
          <Move className="w-3 h-3 text-sky-300" aria-hidden="true" />
          <span>{t('dragToInspect3D', currentLanguage)}</span>
        </div>

        {/* Top-Right Camera Controls (Zoom Out, Zoom In, Reset) */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoomCommand((p) => ({ type: 'out', nonce: p.nonce + 1 }))}
            aria-label={t('zoomOut', currentLanguage)}
            title={t('zoomOut', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomCommand((p) => ({ type: 'in', nonce: p.nonce + 1 }))}
            aria-label={t('zoomIn', currentLanguage)}
            title={t('zoomIn', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomCommand((p) => ({ type: 'reset', nonce: p.nonce + 1 }))}
            aria-label={t('reset3DAngle', currentLanguage)}
            title={t('reset3DAngle', currentLanguage)}
            className="w-8 h-8 rounded-full bg-slate-950/70 hover:bg-slate-900/95 border border-sky-300/30 text-sky-100 flex items-center justify-center backdrop-blur-md cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Bottom Caption Pill */}
        {showCaption && (
          <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-950/78 border border-sky-400/30 text-sky-100 backdrop-blur-md tabular-nums truncate">
              {localizedName} • {activeBoat.L}m × {activeBoat.B}m
            </span>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-500/25 border border-sky-400/35 text-sky-100 backdrop-blur-md shrink-0">
              {activeBoat.deckType === 'open'
                ? t('openCraft', currentLanguage)
                : t('deckedCraft', currentLanguage)}
            </span>
          </div>
        )}
      </div>

      {/* Interactive 8-Boat 3D Switcher */}
      {showFigureSwitcher && (
        <div
          className="flex flex-wrap items-center justify-center gap-1.5"
          role="group"
          aria-label={t('allCrafts3D', currentLanguage)}
        >
          {ALL_BOATS.map((b) => {
            const isActive = activeBoat.id === b.id;
            const pillName = getLocalizedBoatName(b, currentLanguage).split(' (')[0];
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectBoat(b)}
                className={cn(
                  'min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer',
                  isActive
                    ? 'bg-[#0369A1] text-white border-sky-300 shadow-lg shadow-sky-500/25'
                    : 'bg-[#F1F5F9] dark:bg-slate-900/75 text-[#0F172A] dark:text-sky-100 border-[#CBD5E1] dark:border-sky-400/25 hover:bg-[#E0F2FE] dark:hover:bg-slate-800/90 hover:border-[#0369A1]/60 dark:hover:border-sky-400/55'
                )}
              >
                {pillName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
