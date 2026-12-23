/**
 * NeerVahak - Naval CAD & MGN 526 Prototyping Studio
 * Browser-based parametric hull sculpting, hydrostatics, KN/GZ cross-curves,
 * 2D Lines Plan, STL/JSON export, derrick lifting & tank subdivision simulator,
 * and UK MCA MGN 526 (F) Stability Notice & Reference Guide.
 */

import React, { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  ArrowLeft,
  Box,
  Compass,
  Download,
  Save,
  Play,
  Layers,
  Anchor,
  FileText,
  BookOpen,
  Sliders,
  RotateCcw,
} from 'lucide-react';
import { boats as presetBoatsRaw } from '../data/boats.json';
import type { BoatSpec, LoadState } from '../engine/types';
import { calculatePhysics, getFormulaExplanations, resolveDeckType } from '../engine/stability';
import {
  buildLoftedHullGeometry,
  calculateExtendedHydrostatics,
  evaluateHullPoint,
  generateHullSTL,
  generateLinesPlan,
} from '../engine/cadGeometry';
import {
  calculateAnnex1FreeboardRequirement,
  calculateSubdividedFSE,
  calculateWolfsonFullStability,
  checkMgn503OperationalLimit,
  simulateDerrickLift,
} from '../engine/mgn526';
import { saveCustomBoat } from '../utils/storage';
import { ShowMathAccordion } from '../components/ShowMathAccordion';
import { HullPaintMarkCard } from '../components/HullPaintMarkCard';
import { StabilityNoticeCard } from '../components/StabilityNoticeCard';
import { Mgn526ReferenceDrawer } from '../components/Mgn526ReferenceDrawer';
import {
  DynamicWaterPlane,
  HullMesh,
  WAVE_AMP,
  sampleWaveElevationAtOrigin,
} from '../components/Boat3DViewer';

const KNOWN_INDIAN_CRAFT_IDS = new Set([
  'kattumaram',
  'dugout_canoe',
  'plank_vallam',
  'masula_boat',
  'coracle',
  'padagu',
  'hodi',
  'chandipur_boat',
]);

const PRESET_BOATS: BoatSpec[] = [
  ...(presetBoatsRaw as unknown as BoatSpec[]),
  {
    id: 'mgn526_decked_13_91',
    name: 'MGN 526 Example 1 (13.91m Decked)',
    nameLocal: { en: 'MGN 526 13.91m Decked' },
    region: ['MGN 526 Appendix 1'],
    image: '',
    L: 13.91,
    B: 4.89,
    T: 1.4,
    depth: 2.15,
    Cb: 0.58,
    Cwp: 0.76,
    KG_base: 1.15,
    GM_safe: 0.65,
    GM_caution: 0.35,
    deckType: 'decked',
    deckConfiguration: 'continuous',
    sternType: 'transom',
    bowFlare: 0.4,
    description: 'UK MCA MGN 526 Appendix 1 worked decked vessel benchmark.',
  },
  {
    id: 'mgn526_open_6_44',
    name: 'MGN 526 Example 2 (6.44m Open)',
    nameLocal: { en: 'MGN 526 6.44m Open' },
    region: ['MGN 526 Appendix 1'],
    image: '',
    L: 6.44,
    B: 2.66,
    T: 0.45,
    depth: 1.05,
    Cb: 0.54,
    Cwp: 0.72,
    KG_base: 0.42,
    GM_safe: 0.5,
    GM_caution: 0.2,
    deckType: 'open',
    deckConfiguration: 'open',
    sternType: 'transom',
    bowFlare: 0.35,
    description: 'UK MCA MGN 526 Appendix 1 worked open vessel benchmark.',
  },
];

const EMPTY_LOAD: LoadState = {
  items: [],
  totalWeight: 0,
  totalCatchWeight: 0,
  totalCrewWeight: 0,
  totalFuelWeight: 0,
  totalGearWeight: 0,
  totalIceWeight: 0,
  freeSurfaceOptions: { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 },
};

type CameraPreset = 'iso' | 'profile' | 'bow' | 'top';
type StudioTab = 'hydrostatics' | 'lifting' | 'notice' | 'guide';

interface HullStudioProps {
  initialBoat?: BoatSpec | null;
  customBoats?: BoatSpec[];
  onCustomBoatsChanged?: () => void;
  onUseInCheck: (boat: BoatSpec) => void;
  onBack: () => void;
}

/** Accent coastal paint palette per preset ID (falls back cleanly for custom boats) */
function getStudioPalette(boat: BoatSpec): { hull: string; stripe: string; rail: string; interior: string } {
  switch (boat.id) {
    case 'kattumaram':
      return { hull: '#8d623c', stripe: '#eab308', rail: '#6f4b2c', interior: '#7c5533' };
    case 'dugout_canoe':
      return { hull: '#5c3a21', stripe: '#b91c1c', rail: '#0f766e', interior: '#6d4a2e' };
    case 'plank_vallam':
      return { hull: '#0e7490', stripe: '#eab308', rail: '#8c5e35', interior: '#956a45' };
    case 'masula_boat':
      return { hull: '#7c5333', stripe: '#0d9488', rail: '#8c5e35', interior: '#996f4a' };
    case 'coracle':
      return { hull: '#2b2723', stripe: '#d96b27', rail: '#2563eb', interior: '#c89f63' };
    case 'padagu':
      return { hull: '#1d4ed8', stripe: '#eab308', rail: '#8c5e35', interior: '#946842' };
    case 'hodi':
      return { hull: '#6c492b', stripe: '#dc2626', rail: '#8c5e35', interior: '#946842' };
    case 'chandipur_boat':
      return { hull: '#7d4f2a', stripe: '#db2777', rail: '#0d9488', interior: '#9e6f45' };
    default:
      return { hull: '#0369a1', stripe: '#eab308', rail: '#8c5e35', interior: '#8a6240' };
  }
}

function StudioCameraRig({
  preset,
  presetNonce,
  boat,
}: {
  preset: CameraPreset;
  presetNonce: number;
  boat: BoatSpec;
}): ReactNode {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const depth = boat.depth ?? boat.T * 1.5;
  const d = Math.max(4.8, Math.max(boat.L, boat.B * 2.1) * 0.92);

  useEffect(() => {
    const controls = controlsRef.current;
    const targetY = depth * 0.28;
    if (preset === 'iso') camera.position.set(-d * 0.65, d * 0.44, d * 0.85);
    if (preset === 'profile') camera.position.set(0, d * 0.14, d * 1.18);
    if (preset === 'bow') camera.position.set(-d * 1.12, d * 0.24, 0.05);
    if (preset === 'top') camera.position.set(0, d * 1.32, 0.05);

    if (controls) {
      controls.target.set(0, targetY, 0);
      controls.update();
    } else {
      camera.lookAt(0, targetY, 0);
    }
  }, [camera, preset, presetNonce, boat.id, d, depth]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={Math.max(2.6, boat.B * 1.4)}
      maxDistance={Math.max(16, boat.L * 2.4)}
      maxPolarAngle={Math.PI * 0.48}
    />
  );
}

function StudioHullScene({
  boat,
  effectiveDraft,
  verdict,
  heelDeg,
  wireframe,
  liftWeightKg,
  suspensionHeightM,
  outreachM,
  kb,
  bm,
  kg,
}: {
  boat: BoatSpec;
  effectiveDraft: number;
  verdict: 'safe' | 'caution' | 'danger';
  heelDeg: number;
  wireframe: boolean;
  liftWeightKg: number;
  suspensionHeightM: number;
  outreachM: number;
  kb: number;
  bm: number;
  kg: number;
}): ReactNode {
  const groupRef = useRef<THREE.Group>(null);
  const depth = boat.depth ?? boat.T * 1.5;
  const maxDraftRatio = verdict === 'danger' ? 0.78 : 0.62;
  const visualDraft = Math.max(0.08, Math.min(effectiveDraft, depth * maxDraftRatio));
  const palette = useMemo(() => getStudioPalette(boat), [boat]);
  const isCoracle = boat.id === 'coracle';
  const isTransom = (boat.sternType ?? (boat.id === 'dugout_canoe' || boat.id === 'plank_vallam' ? 'double_ended' : 'transom')) === 'transom';
  const isDecked = resolveDeckType(boat) === 'decked';

  const isIndianPreset = KNOWN_INDIAN_CRAFT_IDS.has(boat.id);
  const useAuthenticHull = !wireframe && isIndianPreset;
  // Use open shell for visual deck clarity when rendering lofted wireframe/MGN vessels
  const visualHullSpec = useMemo<BoatSpec>(() => ({ ...boat, deckType: 'open' }), [boat]);
  const hullGeo = useMemo(() => buildLoftedHullGeometry(visualHullSpec, 36, 12), [visualHullSpec]);

  // Gunwale rails + painted stripe tube curves hugging exact parametric hull sheer
  const { portRailGeo, stbdRailGeo, portStripeGeo, stbdStripeGeo, transomGeo } = useMemo(() => {
    if (isCoracle) {
      return {
        portRailGeo: null,
        stbdRailGeo: null,
        portStripeGeo: null,
        stbdStripeGeo: null,
        transomGeo: null,
      };
    }

    const buildCurve = (v: number, side: 1 | -1, zPad = 0) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 22; i++) {
        const u = i / 22;
        const p = evaluateHullPoint(boat, u, v, side);
        pts.push(new THREE.Vector3(p.x, p.y, p.z + side * zPad));
      }
      return new THREE.CatmullRomCurve3(pts);
    };

    const railR = Math.max(0.032, boat.B * 0.02);
    const stripeR = Math.max(0.028, depth * 0.048);

    let tGeo: THREE.BufferGeometry | null = null;
    if (isTransom) {
      const shape = new THREE.Shape();
      const steps = 12;
      for (let j = 0; j <= steps; j++) {
        const v = j / steps;
        const p = evaluateHullPoint(boat, 1, v, 1);
        if (j === 0) shape.moveTo(p.z, p.y);
        else shape.lineTo(p.z, p.y);
      }
      for (let j = steps; j >= 0; j--) {
        const v = j / steps;
        const p = evaluateHullPoint(boat, 1, v, -1);
        shape.lineTo(p.z, p.y);
      }
      shape.closePath();
      tGeo = new THREE.ShapeGeometry(shape);
      tGeo.rotateY(Math.PI / 2);
      tGeo.translate(boat.L / 2, 0, 0);
    }

    return {
      portRailGeo: new THREE.TubeGeometry(buildCurve(1, -1, 0), 30, railR, 8, false),
      stbdRailGeo: new THREE.TubeGeometry(buildCurve(1, 1, 0), 30, railR, 8, false),
      portStripeGeo: new THREE.TubeGeometry(buildCurve(0.84, -1, 0.012), 30, stripeR, 6, false),
      stbdStripeGeo: new THREE.TubeGeometry(buildCurve(0.84, 1, 0.012), 30, stripeR, 6, false),
      transomGeo: tGeo,
    };
  }, [boat, depth, isCoracle, isTransom]);

  // Parametric deck / thwarts strictly matching boat shape
  const thwarts = useMemo(() => {
    if (isCoracle) return [];
    const us = isDecked ? [0.22, 0.42, 0.62, 0.8] : [0.24, 0.44, 0.64, 0.82];
    return us.map((u) => {
      const pStbd = evaluateHullPoint(boat, u, 0.84, 1);
      return {
        u,
        x: pStbd.x,
        y: pStbd.y,
        width: Math.max(0.24, pStbd.z * 1.94),
      };
    });
  }, [boat, isCoracle, isDecked]);

  // Flush Wolfson 25% LOA from stern (u = 0.75) hull paint mark
  const markPt = useMemo(() => {
    if (isCoracle) {
      return { x: 0, y: depth * 0.72, z: boat.B / 2 + 0.02 };
    }
    const p = evaluateHullPoint(boat, 0.75, 0.72, 1);
    return { x: p.x, y: p.y, z: p.z + 0.03 };
  }, [boat, depth, isCoracle]);

  // Buoyant heave synced to wave shader at (0, 0) + derrick lift heel
  useFrame((state) => {
    if (!groupRef.current) return;
    const tClock = state.clock.elapsedTime;
    const waveHeave = sampleWaveElevationAtOrigin(tClock, WAVE_AMP) + 0.045;
    const targetRad = (heelDeg * Math.PI) / 180 + Math.sin(tClock * 1.2) * 0.02;

    groupRef.current.rotation.x += (targetRad - groupRef.current.rotation.x) * 0.14;
    groupRef.current.rotation.z = Math.cos(tClock * 0.85) * 0.01;
    groupRef.current.position.y += (waveHeave - groupRef.current.position.y) * 0.18;
  });

  const mastH = Math.max(depth + 0.5, kb + bm + 0.15, kg + 0.15);

  return (
    <group ref={groupRef}>
      <group position={[0, -visualDraft, 0]}>
        {/* Authentic Procedural Indian Craft Hull (Solid Mode for all 8 vessels) */}
        {useAuthenticHull ? (
          <group rotation={[0, Math.PI, 0]}>
            <HullMesh boat={boat} depth={depth} />
          </group>
        ) : (
          <>
            {/* Main Parametric Hull Shell (Wireframe / Custom / MGN 526 Benchmarks) */}
            <mesh geometry={hullGeo} castShadow receiveShadow>
              <meshStandardMaterial
                color={wireframe ? '#38bdf8' : palette.hull}
                wireframe={wireframe}
                transparent={wireframe}
                opacity={wireframe ? 0.92 : 1}
                roughness={wireframe ? 0.3 : 0.56}
                metalness={wireframe ? 0.2 : 0.08}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Subtle Inner Dark Backing When Wireframe Active */}
            {wireframe && (
              <mesh geometry={hullGeo}>
                <meshStandardMaterial
                  color="#07223a"
                  transparent
                  opacity={0.28}
                  roughness={0.8}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}

            {/* Solid Mode Craft Details: Gunwale Rails, Coastal Stripes, Transom, Thwarts */}
            {!wireframe && !isCoracle && (
              <>
                {portRailGeo && stbdRailGeo && (
                  <>
                    <mesh geometry={portRailGeo} castShadow>
                      <meshStandardMaterial color={palette.rail} roughness={0.62} />
                    </mesh>
                    <mesh geometry={stbdRailGeo} castShadow>
                      <meshStandardMaterial color={palette.rail} roughness={0.62} />
                    </mesh>
                  </>
                )}
                {portStripeGeo && stbdStripeGeo && (
                  <>
                    <mesh geometry={portStripeGeo}>
                      <meshStandardMaterial color={palette.stripe} roughness={0.48} />
                    </mesh>
                    <mesh geometry={stbdStripeGeo}>
                      <meshStandardMaterial color={palette.stripe} roughness={0.48} />
                    </mesh>
                  </>
                )}
                {transomGeo && (
                  <mesh geometry={transomGeo} castShadow receiveShadow>
                    <meshStandardMaterial color={palette.hull} roughness={0.58} side={THREE.DoubleSide} />
                  </mesh>
                )}
                {thwarts.map((tw) => (
                  <mesh key={tw.u} position={[tw.x, tw.y, 0]} castShadow receiveShadow>
                    <boxGeometry args={[Math.max(0.2, boat.L * 0.045), 0.05, tw.width]} />
                    <meshStandardMaterial color={palette.interior} roughness={0.72} />
                  </mesh>
                ))}
              </>
            )}

            {/* Coracle Rim Rings */}
            {!wireframe && isCoracle && (
              <>
                <mesh position={[0, depth, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[boat.B / 2, 0.055, 12, 48]} />
                  <meshStandardMaterial color="#d96b27" roughness={0.5} />
                </mesh>
                <mesh position={[0, depth - 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[boat.B * 0.495, 0.048, 10, 48]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.5} />
                </mesh>
              </>
            )}
          </>
        )}

        {/* Flush Wolfson 25% LOA Hull Paint Mark */}
        {[1, -1].map((side) => (
          <group key={side} position={[markPt.x, markPt.y, side * markPt.z]}>
            {!isDecked ? (
              <>
                <mesh position={[0, Math.max(0.06, depth * 0.07), 0]}>
                  <boxGeometry args={[Math.max(0.14, boat.L * 0.025), Math.max(0.06, depth * 0.09), 0.032]} />
                  <meshBasicMaterial color="#d97706" />
                </mesh>
                <mesh position={[0, -Math.max(0.02, depth * 0.02), 0]}>
                  <boxGeometry args={[Math.max(0.14, boat.L * 0.025), Math.max(0.06, depth * 0.09), 0.032]} />
                  <meshBasicMaterial color="#dc2626" />
                </mesh>
              </>
            ) : (
              <>
                <mesh position={[0, Math.max(0.09, depth * 0.1), 0]}>
                  <boxGeometry args={[Math.max(0.14, boat.L * 0.025), Math.max(0.055, depth * 0.08), 0.032]} />
                  <meshBasicMaterial color="#16a34a" />
                </mesh>
                <mesh position={[0, Math.max(0.01, depth * 0.02), 0]}>
                  <boxGeometry args={[Math.max(0.14, boat.L * 0.025), Math.max(0.055, depth * 0.08), 0.032]} />
                  <meshBasicMaterial color="#d97706" />
                </mesh>
                <mesh position={[0, -Math.max(0.07, depth * 0.06), 0]}>
                  <boxGeometry args={[Math.max(0.14, boat.L * 0.025), Math.max(0.055, depth * 0.08), 0.032]} />
                  <meshBasicMaterial color="#dc2626" />
                </mesh>
              </>
            )}
          </group>
        ))}

        {/* Derrick Boom, Wire & Suspended Load Visualization */}
        {liftWeightKg > 0 && (
          <group>
            {/* Mast post */}
            <mesh position={[0, depth * 0.9, 0]}>
              <cylinderGeometry args={[0.045, 0.055, depth * 1.4, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Angled Boom */}
            <mesh
              position={[0, (depth * 0.9 + suspensionHeightM) / 2, outreachM / 2]}
              rotation={[Math.atan2(outreachM, Math.max(0.2, suspensionHeightM - depth * 0.9)), 0, 0]}
            >
              <cylinderGeometry
                args={[0.038, 0.046, Math.hypot(outreachM, Math.max(0.2, suspensionHeightM - depth * 0.9)), 8]}
              />
              <meshStandardMaterial color="#f59e0b" roughness={0.45} metalness={0.25} />
            </mesh>
            {/* Suspension cable */}
            <mesh position={[0, suspensionHeightM - 0.35, outreachM]}>
              <cylinderGeometry args={[0.012, 0.012, 0.7, 6]} />
              <meshBasicMaterial color="#e2e8f0" />
            </mesh>
            {/* Suspended load block */}
            <mesh position={[0, suspensionHeightM - 0.72, outreachM]} castShadow>
              <boxGeometry args={[0.26, 0.24, 0.26]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} roughness={0.4} />
            </mesh>
          </group>
        )}

        {/* K / B / G / M Vertical Stability Axis & Markers */}
        <mesh position={[0, mastH / 2, 0]}>
          <cylinderGeometry args={[0.015, 0.015, mastH, 8]} />
          <meshBasicMaterial color="#cbd5e1" transparent opacity={0.72} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.065, 14, 14]} />
          <meshBasicMaterial color="#64748b" />
        </mesh>
        <mesh position={[0, kb, 0]}>
          <sphereGeometry args={[0.075, 14, 14]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0, kg, 0]}>
          <sphereGeometry args={[0.088, 16, 16]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, kb + bm, 0]}>
          <sphereGeometry args={[0.082, 14, 14]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
      </group>
    </group>
  );
}

export function HullStudio({
  initialBoat,
  customBoats = [],
  onCustomBoatsChanged,
  onUseInCheck,
  onBack,
}: HullStudioProps): ReactNode {
  const allPresets = useMemo(() => [...PRESET_BOATS, ...customBoats], [customBoats]);
  const [boat, setBoat] = useState<BoatSpec>(() => initialBoat ?? PRESET_BOATS[6]); // Hodi default looks awesome
  const [viewportMode, setViewportMode] = useState<'solid' | 'wireframe' | 'lines'>('solid');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetNonce, setPresetNonce] = useState(0);
  const [activeTab, setActiveTab] = useState<StudioTab>('hydrostatics');

  // Interactive operational parameters
  const [cargoTonnes, setCargoTonnes] = useState(0.5);
  const [looseCatchOnDeck, setLooseCatchOnDeck] = useState(false);
  const [bilgeWaterCm, setBilgeWaterCm] = useState(0);
  const [tankDivisions, setTankDivisions] = useState(1);
  const [downfloodingAngle, setDownfloodingAngle] = useState(55);

  // Derrick lifting simulator state
  const [liftWeightKg, setLiftWeightKg] = useState(0);
  const [suspensionHeightM, setSuspensionHeightM] = useState(() => (boat.depth ?? boat.T * 1.5) + 1.8);
  const [outreachM, setOutreachM] = useState(() => boat.B * 0.6);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const loadState: LoadState = useMemo(
    () => ({
      ...EMPTY_LOAD,
      items:
        cargoTonnes > 0
          ? [
              {
                id: 'studio_cargo',
                type: 'catch',
                name: 'Simulated Cargo',
                count: 1,
                weightPerUnit: cargoTonnes * 1000,
                totalWeight: cargoTonnes * 1000,
                position: { x: 0, y: 0, z: 0 },
              },
            ]
          : [],
      totalWeight: cargoTonnes * 1000,
      totalCatchWeight: cargoTonnes * 1000,
      freeSurfaceOptions: {
        looseCatchOnDeck,
        bilgeWaterDepthCm: bilgeWaterCm,
      },
    }),
    [cargoTonnes, looseCatchOnDeck, bilgeWaterCm]
  );

  const physics = useMemo(() => calculatePhysics(boat, loadState), [boat, loadState]);
  const extHydro = useMemo(() => calculateExtendedHydrostatics(boat, physics), [boat, physics]);
  const explanations = useMemo(() => getFormulaExplanations(boat, loadState, physics), [boat, loadState, physics]);
  const linesPlan = useMemo(
    () => generateLinesPlan(boat, physics.effectiveDraft ?? boat.T),
    [boat, physics.effectiveDraft]
  );
  const liftSim = useMemo(
    () => simulateDerrickLift(boat, physics, { liftWeightKg, suspensionHeightM, outreachM }),
    [boat, physics, liftWeightKg, suspensionHeightM, outreachM]
  );
  const tankSub = useMemo(
    () => calculateSubdividedFSE(boat.L * 0.45, boat.B * 0.75, physics.displacement, tankDivisions),
    [boat.L, boat.B, physics.displacement, tankDivisions]
  );
  const wolfsonFull = useMemo(
    () => calculateWolfsonFullStability(boat, physics, downfloodingAngle, (liftWeightKg * outreachM) / 1000),
    [boat, physics, downfloodingAngle, liftWeightKg, outreachM]
  );
  const annex1Req = useMemo(
    () =>
      calculateAnnex1FreeboardRequirement(
        boat.L,
        resolveDeckType(boat),
        boat.deckConfiguration ?? (resolveDeckType(boat) === 'open' ? 'open' : 'continuous')
      ),
    [boat]
  );
  const mgn503Limit = useMemo(
    () => checkMgn503OperationalLimit(physics.wolfson?.freeboardCm ?? 0, resolveDeckType(boat)),
    [physics.wolfson?.freeboardCm, boat]
  );

  const updateBoatField = <K extends keyof BoatSpec>(key: K, value: BoatSpec[K]) => {
    setBoat((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectPreset = (id: string) => {
    const found = allPresets.find((b) => b.id === id);
    if (found) {
      setBoat({ ...found });
      setSuspensionHeightM((found.depth ?? found.T * 1.5) + 1.8);
      setOutreachM(found.B * 0.6);
      setPresetNonce((n) => n + 1);
    }
  };

  const handleResetPreset = () => {
    const match = allPresets.find((b) => b.id === boat.id) ?? PRESET_BOATS[0];
    setBoat({ ...match });
    setCargoTonnes(0.5);
    setLooseCatchOnDeck(false);
    setBilgeWaterCm(0);
    setLiftWeightKg(0);
    setCameraPreset('iso');
    setPresetNonce((n) => n + 1);
  };

  const handleSaveCustom = async () => {
    const customId = boat.isCustom ? boat.id : `custom_${Date.now()}`;
    const toSave: BoatSpec = {
      ...boat,
      id: customId,
      nameLocal: { ...boat.nameLocal, en: boat.name },
      isCustom: true,
    };
    await saveCustomBoat(toSave);
    setBoat(toSave);
    setSaveNotice('Saved prototype offline to IndexedDB.');
    setTimeout(() => setSaveNotice(null), 3000);
    onCustomBoatsChanged?.();
  };

  const handleDownloadSTL = () => {
    const stl = generateHullSTL(boat);
    const blob = new Blob([stl], { type: 'model/stl;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${boat.id || 'neervahak-hull'}.stl`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadJSON = () => {
    const blob = new Blob([JSON.stringify({ boat, hydrostatics: extHydro, wolfson: physics.wolfson }, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${boat.id || 'neervahak-spec'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const wolfsonZone = physics.wolfson?.wolfsonZone ?? 'amber';
  const wolfsonBadgeCls =
    wolfsonZone === 'green'
      ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
      : wolfsonZone === 'amber'
      ? 'bg-amber-500/20 border-amber-400/45 text-amber-300'
      : 'bg-red-500/20 border-red-400/45 text-red-300';

  const cardCls =
    'bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] rounded-2xl shadow-sm';
  const inputCls =
    'w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]';

  return (
    <div className="text-[#0F172A] dark:text-[#F8FAFC] space-y-4">
      {/* Top Studio Header & Actions */}
      <header className={`${cardCls} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E0F2FE]/60 dark:hover:bg-[#1E334D] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="min-w-0">
              <h1 className="text-lg md:text-xl font-bold m-0 flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC] truncate">
                <Compass className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" />
                Hull Studio &amp; MGN 526 Workbench
              </h1>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
                Offline parametric 3D hull sculpting • Hydrostatics, KN curves &amp; STL export
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUseInCheck(boat)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5" /> Run Safety Check
          </button>
        </div>

        {/* Preset Bar & Export Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#263B54]">
          <select
            aria-label="Load vessel preset"
            value={allPresets.some((p) => p.id === boat.id) ? boat.id : ''}
            onChange={(e) => handleSelectPreset(e.target.value)}
            className={`${inputCls} w-auto min-w-[210px] flex-1 sm:flex-none font-semibold`}
          >
            {allPresets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isCustom ? `★ ${p.name}` : p.name} ({p.L}m)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSaveCustom}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save Craft
          </button>

          <button
            type="button"
            onClick={handleDownloadSTL}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E0F2FE]/60 dark:hover:bg-[#1E334D] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> STL
          </button>

          <button
            type="button"
            onClick={handleDownloadJSON}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E0F2FE]/60 dark:hover:bg-[#1E334D] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </button>

          <button
            type="button"
            onClick={handleResetPreset}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#E0F2FE]/60 dark:hover:bg-[#1E334D] transition-colors cursor-pointer ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </header>

      {saveNotice && (
        <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-400 text-xs font-bold text-emerald-900 dark:text-emerald-200 text-center">
          {saveNotice}
        </div>
      )}

      {/* Main Responsive CAD Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Panel: Clean Non-Truncated Parametric Hull Sculptor */}
        <aside className={`lg:col-span-4 xl:col-span-3 ${cardCls} p-4 space-y-3.5`}>
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#263B54] pb-2.5">
            <Sliders className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider m-0 text-[#0F172A] dark:text-[#F8FAFC]">
              Hull Parameters
            </h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="hs-vessel-name" className="font-semibold block mb-1 text-[#334155] dark:text-[#CBD5E1]">
                Vessel Name
              </label>
              <input
                id="hs-vessel-name"
                type="text"
                value={boat.name}
                onChange={(e) => updateBoatField('name', e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Stacked full-width selects so labels never truncate */}
            <div>
              <label htmlFor="hs-deck-type" className="font-semibold block mb-1 text-[#334155] dark:text-[#CBD5E1]">
                Deck Type
              </label>
              <select
                id="hs-deck-type"
                value={boat.deckConfiguration ?? (boat.deckType === 'open' ? 'open' : 'continuous')}
                onChange={(e) => {
                  const val = e.target.value as 'open' | 'continuous' | 'stepped';
                  setBoat((prev) => ({
                    ...prev,
                    deckType: val === 'open' ? 'open' : 'decked',
                    deckConfiguration: val,
                  }));
                }}
                className={inputCls}
              >
                <option value="open">Open / Undecked</option>
                <option value="continuous">Decked (Continuous)</option>
                <option value="stepped">Decked (Stepped)</option>
              </select>
            </div>

            <div>
              <label htmlFor="hs-stern-shape" className="font-semibold block mb-1 text-[#334155] dark:text-[#CBD5E1]">
                Stern Shape
              </label>
              <select
                id="hs-stern-shape"
                value={boat.sternType ?? 'transom'}
                onChange={(e) => updateBoatField('sternType', e.target.value as 'transom' | 'double_ended')}
                className={inputCls}
              >
                <option value="transom">Transom Stern</option>
                <option value="double_ended">Double-Ended</option>
              </select>
            </div>

            <div className="pt-1 border-t border-[#E2E8F0] dark:border-[#263B54] space-y-2.5">
              <SliderControl label="LOA (L)" value={boat.L} min={2.5} max={25} step={0.05} unit="m" onChange={(v) => updateBoatField('L', v)} />
              <SliderControl label="Beam (B)" value={boat.B} min={0.7} max={7.0} step={0.05} unit="m" onChange={(v) => updateBoatField('B', v)} />
              <SliderControl label="Light Draft (T)" value={boat.T} min={0.2} max={2.8} step={0.05} unit="m" onChange={(v) => updateBoatField('T', v)} />
              <SliderControl
                label="Molded Depth (D)"
                value={boat.depth ?? Number((boat.T * 1.5).toFixed(2))}
                min={0.4}
                max={4.5}
                step={0.05}
                unit="m"
                onChange={(v) => updateBoatField('depth', v)}
              />
              <SliderControl label="Block Coeff (Cb)" value={boat.Cb} min={0.38} max={0.8} step={0.01} unit="" onChange={(v) => updateBoatField('Cb', v)} />
              <SliderControl label="Waterplane (Cwp)" value={boat.Cwp} min={0.55} max={0.9} step={0.01} unit="" onChange={(v) => updateBoatField('Cwp', v)} />
              <SliderControl label="Base KG" value={boat.KG_base} min={0.15} max={2.5} step={0.02} unit="m" onChange={(v) => updateBoatField('KG_base', v)} />
              <SliderControl label="Bow Flare" value={boat.bowFlare ?? 0.35} min={0} max={1} step={0.05} unit="" onChange={(v) => updateBoatField('bowFlare', v)} />
              <SliderControl label="Cargo Load" value={cargoTonnes} min={0} max={15} step={0.1} unit="t" onChange={setCargoTonnes} />
            </div>
          </div>
        </aside>

        {/* Right Workspace: Real 3D Viewport + Inspector Tabs */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* Interactive 3D CAD Viewport Card */}
          <div className="rounded-3xl overflow-hidden border border-sky-400/35 shadow-2xl bg-[radial-gradient(ellipse_at_50%_26%,#154168_0%,#0a1e33_56%,#040d18_100%)]">
            {/* Viewport Top Toolbar */}
            <div className="px-3.5 py-2.5 bg-slate-950/75 border-b border-sky-400/20 flex flex-wrap items-center justify-between gap-2 text-xs text-white backdrop-blur-md">
              <div className="flex items-center gap-1.5">
                {(['solid', 'wireframe', 'lines'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewportMode(m)}
                    className={`px-3 py-1.5 rounded-full font-bold text-[11px] transition-colors cursor-pointer ${
                      viewportMode === m
                        ? 'bg-[#0369A1] text-white border border-sky-300/60 shadow-sm'
                        : 'bg-slate-900/80 text-sky-100/80 border border-sky-400/20 hover:bg-slate-800'
                    }`}
                  >
                    {m === 'lines' ? '2D Lines Plan' : m === 'solid' ? '3D Solid' : '3D Wireframe'}
                  </button>
                ))}
              </div>

              {viewportMode !== 'lines' && (
                <div className="flex items-center gap-1">
                  {(['iso', 'profile', 'bow', 'top'] as const).map((cam) => (
                    <button
                      key={cam}
                      type="button"
                      onClick={() => {
                        setCameraPreset(cam);
                        setPresetNonce((n) => n + 1);
                      }}
                      className={`px-2.5 py-1 rounded-full font-bold uppercase text-[10px] tracking-wide transition-colors cursor-pointer ${
                        cameraPreset === cam
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-900/80 text-sky-100/80 border border-sky-400/20 hover:bg-slate-800'
                      }`}
                    >
                      {cam}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-slate-900/85 border border-sky-400/25 tabular-nums">
                  GM <strong className="text-sky-300">{physics.GM.toFixed(2)}m</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-900/85 border border-sky-400/25 tabular-nums">
                  Δ <strong className="text-emerald-300">{physics.displacement.toFixed(2)}t</strong>
                </span>
                <span className={`px-2.5 py-0.5 rounded-full border font-bold ${wolfsonBadgeCls}`}>
                  Wolfson {wolfsonZone.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Real WebGL 3D Canvas OR 2D Lines Plan Blueprint */}
            {viewportMode !== 'lines' ? (
              <div className="h-[380px] sm:h-[420px] w-full relative">
                <Canvas shadows dpr={[1, 2]}>
                  <PerspectiveCamera makeDefault position={[-7, 4.2, 8.5]} fov={42} />

                  {/* Balanced Museum Studio Lighting */}
                  <hemisphereLight args={['#bae6fd', '#0f2942', 1.0]} />
                  <directionalLight
                    position={[8, 12, 7]}
                    intensity={1.6}
                    color="#fff8ee"
                    castShadow
                    shadow-mapSize={[1024, 1024]}
                  />
                  <directionalLight position={[-8, 5, -7]} intensity={0.8} color="#7dd3fc" />
                  <pointLight position={[0, 4, -8]} intensity={0.45} color="#38bdf8" />

                  <DynamicWaterPlane waveAmp={WAVE_AMP} hullL={boat.L} hullB={boat.B} />
                  <StudioHullScene
                    boat={boat}
                    effectiveDraft={physics.effectiveDraft ?? boat.T}
                    verdict={physics.verdict}
                    heelDeg={liftSim.heelAngleDeg}
                    wireframe={viewportMode === 'wireframe'}
                    liftWeightKg={liftWeightKg}
                    suspensionHeightM={suspensionHeightM}
                    outreachM={outreachM}
                    kb={physics.KB}
                    bm={physics.BM}
                    kg={liftWeightKg > 0 ? liftSim.newKG : physics.KG}
                  />
                  <StudioCameraRig preset={cameraPreset} presetNonce={presetNonce} boat={boat} />
                </Canvas>

                {/* Crisp Bottom Viewport Legend */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                  <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-sky-400/25 text-[11px] font-semibold text-sky-100 backdrop-blur-md tabular-nums">
                    Mark @ 25% LOA from stern ({(0.25 * boat.L).toFixed(2)}m) • Freeboard{' '}
                    {(physics.wolfson?.freeboardCm ?? 0).toFixed(0)}cm
                  </span>
                  <div className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-sky-400/25 text-[10px] font-semibold text-white backdrop-blur-md flex flex-wrap items-center gap-2 tabular-nums">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />K
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />B ({physics.KB.toFixed(2)}m)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />G ({(liftWeightKg > 0 ? liftSim.newKG : physics.KG).toFixed(2)}m)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />M ({(physics.KB + physics.BM).toFixed(2)}m)
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <LinesPlanSVG boat={boat} linesPlan={linesPlan} />
            )}
          </div>

          {/* Inspector Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['hydrostatics', 'Hydrostatics & KN Curves', Box],
                ['lifting', 'Derrick Lift & Tank Subdivision', Anchor],
                ['notice', 'Wheelhouse Stability Notice & Mark', FileText],
                ['guide', 'MGN 526 Complete Guide & Flowchart', BookOpen],
              ] as [StudioTab, string, React.ComponentType<{ className?: string }>][]
            ).map(([tabKey, label, Icon]) => (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                  activeTab === tabKey
                    ? 'bg-[#0369A1] text-white border-sky-400/50 shadow-sm'
                    : 'bg-[#FFFFFF] dark:bg-[#132236] border-[#CBD5E1] dark:border-[#263B54] text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#E0F2FE]/50 dark:hover:bg-[#1E334D]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'hydrostatics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <StatBox label="Displacement (Δ)" value={`${physics.displacement.toFixed(2)} t`} />
                <StatBox label="GM Transverse" value={`${physics.GM.toFixed(3)} m`} highlight />
                <StatBox label="BM Longitudinal" value={`${extHydro.bmLongitudinalM.toFixed(2)} m`} />
                <StatBox label="TPC (Immersion)" value={`${extHydro.tpcTonnesPerCm.toFixed(3)} t/cm`} />
                <StatBox label="MCT 1 cm" value={`${extHydro.mct1CmTonneM.toFixed(3)} t·m`} />
                <StatBox label="Wetted Surface" value={`${extHydro.wettedSurfaceM2.toFixed(2)} m²`} />
                <StatBox
                  label="Roll Period"
                  value={Number.isFinite(physics.rollPeriod) ? `${physics.rollPeriod.toFixed(2)} s` : '∞'}
                />
                <StatBox
                  label="Remaining Freeboard"
                  value={`${(physics.wolfson?.freeboardCm ?? 0).toFixed(1)} cm`}
                />
              </div>

              {/* Annex 1 & MGN 503 Check */}
              <div className={`${cardCls} p-4 text-xs space-y-1.5`}>
                <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  Annex 1 Freeboard &amp; MGN 503 Operational Limit
                </div>
                <div className="text-[#334155] dark:text-[#CBD5E1]">
                  Required minimum ({boat.deckConfiguration ?? resolveDeckType(boat)}):{' '}
                  <strong className="font-mono">{annex1Req.minFreeboardCm.toFixed(1)} cm</strong> (6-station avg min:{' '}
                  <strong className="font-mono">{annex1Req.averageMinFreeboardCm.toFixed(1)} cm</strong>)
                </div>
                <div
                  className={
                    mgn503Limit.restrictedTo20Miles
                      ? 'text-amber-700 dark:text-amber-400 font-semibold'
                      : 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  }
                >
                  {mgn503Limit.message}
                </div>
              </div>

              {/* KN Cross Curves Chart + Table + Full-Stability Criterion */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`${cardCls} p-4 space-y-3 text-xs overflow-x-auto`}>
                  <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                    Cross Curves of Stability (KN &amp; GZ)
                  </div>
                  <KNCurveChart knCurve={extHydro.knCurve} />
                  <table className="w-full min-w-[260px] text-left border-collapse tabular-nums">
                    <thead>
                      <tr className="border-b border-[#CBD5E1] dark:border-[#263B54] text-[#475569] dark:text-[#94A3B8]">
                        <th className="py-1.5">Heel θ</th>
                        <th className="py-1.5">KN (m)</th>
                        <th className="py-1.5">GZ (m)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {extHydro.knCurve.map((row) => (
                        <tr key={row.angle} className="border-b border-[#E2E8F0] dark:border-[#1E334D]">
                          <td className="py-1.5 font-semibold">{row.angle}°</td>
                          <td className="py-1.5 font-mono text-[#0369A1] dark:text-[#7DD3FC]">{row.KN.toFixed(3)}</td>
                          <td className="py-1.5 font-mono text-emerald-700 dark:text-emerald-400">{row.GZ.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={`${cardCls} p-4 space-y-3 text-xs`}>
                  <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                    MGN 526 §3.1 Full-Stability Criterion
                  </div>
                  <p className="text-[#475569] dark:text-[#CBD5E1] m-0">
                    <code>Range × √RM_max ≥ 20 × B × Hs</code> (terminated at downflooding angle)
                  </p>
                  <SliderControl
                    label="Downflooding Angle"
                    value={downfloodingAngle}
                    min={25}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={setDownfloodingAngle}
                  />
                  <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                    <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Residual Range × √RM</div>
                      <div className="text-lg font-bold font-mono mt-0.5">{wolfsonFull.wolfsonNumber.toFixed(1)}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">20·B·Hs (Amber / Red)</div>
                      <div className="text-lg font-bold font-mono mt-0.5">
                        {wolfsonFull.requiredAmber.toFixed(0)} / {wolfsonFull.requiredRed.toFixed(0)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transparent ShowMath */}
              <div className={`${cardCls} p-4 space-y-2`}>
                <h3 className="text-sm font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                  Transparent Naval Architecture Formulas
                </h3>
                <ShowMathAccordion label="GM" explanation={explanations.GM} />
                <ShowMathAccordion label="KB" explanation={explanations.KB} />
                <ShowMathAccordion label="BM" explanation={explanations.BM} />
                <ShowMathAccordion label="Wolfson Freeboard" explanation={explanations.wolfsonFreeboard} />
              </div>
            </div>
          )}

          {activeTab === 'lifting' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Derrick Lifting & Snagging Simulator */}
              <div className={`${cardCls} p-4 space-y-3 text-xs`}>
                <div className="flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-sm font-bold m-0">Derrick Lift &amp; Snagging Simulator (MGN 526 p. 6–7)</h3>
                </div>
                <p className="text-[#475569] dark:text-[#CBD5E1] m-0">
                  Suspended weight acts at the <strong>point of suspension</strong>. Stop lift if freeboard drops below 50% of upright freeboard.
                </p>

                <SliderControl label="Lift / Snag Weight" value={liftWeightKg} min={0} max={2500} step={25} unit="kg" onChange={setLiftWeightKg} />
                <SliderControl label="Suspension Height (above Keel)" value={suspensionHeightM} min={boat.T} max={6} step={0.1} unit="m" onChange={setSuspensionHeightM} />
                <SliderControl label="Outreach from Centerline" value={outreachM} min={0} max={Math.max(3, boat.B * 1.2)} step={0.1} unit="m" onChange={setOutreachM} />

                <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                  <StatBox label="Residual GM" value={`${liftSim.residualGM.toFixed(3)} m`} />
                  <StatBox label="Lift Heel Angle" value={`${liftSim.heelAngleDeg.toFixed(1)}°`} />
                  <StatBox label="Residual Freeboard" value={`${liftSim.residualFreeboardCm.toFixed(1)} cm`} />
                  <StatBox label="% Upright Freeboard" value={`${liftSim.freeboardRatioPct.toFixed(0)}%`} />
                </div>

                <div
                  className={`p-3 rounded-xl border font-semibold ${
                    liftSim.status === 'safe'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400/60 text-emerald-900 dark:text-emerald-200'
                      : liftSim.status === 'caution'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400/60 text-amber-900 dark:text-amber-200'
                      : 'bg-red-50 dark:bg-red-950/30 border-red-400/60 text-red-900 dark:text-red-200'
                  }`}
                >
                  {liftSim.advice}
                </div>
              </div>

              {/* Tank & Hopper Longitudinal Subdivision */}
              <div className={`${cardCls} p-4 space-y-3 text-xs`}>
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
                  <h3 className="text-sm font-bold m-0">Tank &amp; Hopper Longitudinal Subdivision (MGN 526 p. 5 &amp; 8)</h3>
                </div>
                <p className="text-[#475569] dark:text-[#CBD5E1] m-0">
                  Adding longitudinal watertight dividers or pound boards cuts free-surface inertia by <code>1 / n²</code>.
                </p>

                <SliderControl label="Longitudinal Divisions (n bays)" value={tankDivisions} min={1} max={4} step={1} unit="bays" onChange={setTankDivisions} />

                <div className="grid grid-cols-2 gap-2 tabular-nums">
                  <StatBox label="Undivided FSE ΔKG" value={`${tankSub.undividedDeltaKGM.toFixed(3)} m`} />
                  <StatBox label={`Subdivided (${tankDivisions}×) ΔKG`} value={`${tankSub.subdividedDeltaKGM.toFixed(3)} m`} />
                </div>

                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-300/60 dark:border-sky-800 font-semibold text-sky-900 dark:text-sky-200">
                  Free-surface GM loss reduced by <strong>{tankSub.reductionPct.toFixed(0)}%</strong> with {tankDivisions} longitudinal bay(s).
                </div>

                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#263B54] space-y-2">
                  <div className="font-bold">Include Active Free-Surface in Hull Check:</div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={looseCatchOnDeck}
                      onChange={(e) => setLooseCatchOnDeck(e.target.checked)}
                      className="accent-amber-600 w-4 h-4"
                    />
                    <span>Loose catch / water on deck</span>
                  </label>
                  <SliderControl label="Bilge Water Depth" value={bilgeWaterCm} min={0} max={20} step={1} unit="cm" onChange={setBilgeWaterCm} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notice' && (
            <div className="space-y-4">
              <StabilityNoticeCard boat={boat} physics={physics} />
              <HullPaintMarkCard boat={boat} physics={physics} />
            </div>
          )}

          {activeTab === 'guide' && <Mgn526ReferenceDrawer boat={boat} />}
        </div>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}): ReactNode {
  return (
    <div>
      <div className="flex justify-between font-semibold mb-1 text-[#1E293B] dark:text-[#E2E8F0]">
        <span>{label}</span>
        <span className="text-[#0369A1] dark:text-[#7DD3FC] font-mono tabular-nums">
          {value.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2)} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0369A1] dark:accent-[#38BDF8] cursor-pointer"
      />
    </div>
  );
}

function StatBox({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}): ReactNode {
  return (
    <div className="bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] rounded-xl p-3 shadow-sm">
      <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">{label}</div>
      <div
        className={`text-base font-bold font-mono mt-0.5 tabular-nums ${
          highlight ? 'text-[#0369A1] dark:text-[#7DD3FC]' : 'text-[#0F172A] dark:text-[#F8FAFC]'
        }`}
      >
        {value}
      </div>
    </div>
  );
}

function KNCurveChart({
  knCurve,
}: {
  knCurve: { angle: number; KN: number; GZ: number }[];
}): ReactNode {
  const maxVal = Math.max(0.2, ...knCurve.map((p) => Math.max(p.KN, p.GZ)));
  const w = 320;
  const h = 110;
  const xFor = (ang: number) => 28 + ((ang - 10) / 50) * (w - 42);
  const yFor = (val: number) => h - 22 - (Math.max(0, val) / maxVal) * (h - 36);

  const knPath = knCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.angle).toFixed(1)} ${yFor(p.KN).toFixed(1)}`).join(' ');
  const gzPath = knCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.angle).toFixed(1)} ${yFor(p.GZ).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54]">
      <line x1={28} y1={h - 22} x2={w - 14} y2={h - 22} stroke="#94a3b8" strokeWidth={1} />
      <line x1={28} y1={12} x2={28} y2={h - 22} stroke="#94a3b8" strokeWidth={1} />
      <path d={knPath} fill="none" stroke="#0284c7" strokeWidth={2.2} />
      <path d={gzPath} fill="none" stroke="#10b981" strokeWidth={2.2} strokeDasharray="4,2" />
      {knCurve.map((p) => (
        <text key={p.angle} x={xFor(p.angle)} y={h - 8} fontSize={8.5} fill="#64748b" textAnchor="middle">
          {p.angle}°
        </text>
      ))}
      <text x={36} y={18} fontSize={8.5} fill="#0284c7" textAnchor="start" fontWeight="bold">
        — KN
      </text>
      <text x={74} y={18} fontSize={8.5} fill="#10b981" textAnchor="start" fontWeight="bold">
        -- GZ
      </text>
    </svg>
  );
}

function LinesPlanSVG({
  boat,
  linesPlan,
}: {
  boat: BoatSpec;
  linesPlan: ReturnType<typeof generateLinesPlan>;
}): ReactNode {
  const depth = boat.depth ?? boat.T * 1.5;
  const maxY = depth * 1.35;
  const halfBMax = Math.max(0.5, boat.B * 0.6);

  return (
    <div className="min-h-[380px] sm:min-h-[420px] w-full bg-[#061322] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-200">
      {/* 1. Sheer Profile & Half-Breadth Plan */}
      <div className="md:col-span-2 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
          <span>Sheer Profile &amp; Half-Breadth Waterlines</span>
          <span className="font-mono text-slate-400">LOA {boat.L}m • T {boat.T}m</span>
        </div>
        <svg viewBox="0 0 420 150" className="w-full flex-1 bg-slate-950/70 rounded-xl border border-sky-400/20">
          <path
            d={linesPlan.profile
              .map((p, i) => {
                const sx = 20 + ((p.x + boat.L / 2) / boat.L) * 380;
                const sy = 130 - (p.sheerY / maxY) * 105;
                return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={2.2}
          />
          <path
            d={linesPlan.profile
              .map((p, i) => {
                const sx = 20 + ((p.x + boat.L / 2) / boat.L) * 380;
                const sy = 130 - (p.keelY / maxY) * 105;
                return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          <line
            x1={10}
            y1={130 - (boat.T / maxY) * 105}
            x2={410}
            y2={130 - (boat.T / maxY) * 105}
            stroke="#0ea5e9"
            strokeDasharray="4,3"
            strokeWidth={1.5}
          />
          <line x1={305} y1={18} x2={305} y2={135} stroke="#f59e0b" strokeDasharray="3,2" strokeWidth={1.5} />
          <text x={305} y={13} fontSize="8.5" fill="#f59e0b" textAnchor="middle" fontWeight="bold">
            25% LOA Mark
          </text>
          <text x={18} y={144} fontSize="8" fill="#64748b">BOW</text>
          <text x={402} y={144} fontSize="8" fill="#64748b" textAnchor="end">STERN</text>
        </svg>

        <svg viewBox="0 0 420 110" className="w-full flex-1 bg-slate-950/70 rounded-xl border border-sky-400/20">
          <line x1={20} y1={55} x2={400} y2={55} stroke="#475569" strokeDasharray="3,3" strokeWidth={1} />
          {linesPlan.halfBreadthWaterlines.map((wl, idx) => (
            <React.Fragment key={wl.label}>
              <path
                d={wl.points
                  .map((pt, i) => {
                    const sx = 20 + ((pt.x + boat.L / 2) / boat.L) * 380;
                    const sy = 55 - (pt.halfB / halfBMax) * 44;
                    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'][idx]}
                strokeWidth={1.7}
              />
              <path
                d={wl.points
                  .map((pt, i) => {
                    const sx = 20 + ((pt.x + boat.L / 2) / boat.L) * 380;
                    const sy = 55 + (pt.halfB / halfBMax) * 44;
                    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'][idx]}
                strokeWidth={1.1}
                opacity={0.45}
              />
            </React.Fragment>
          ))}
        </svg>
      </div>

      {/* 2. Body Plan Stations */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
          <span>Body Plan</span>
          <span className="font-mono text-slate-400">B {boat.B}m</span>
        </div>
        <svg viewBox="0 0 180 240" className="w-full flex-1 bg-slate-950/70 rounded-xl border border-sky-400/20">
          <line x1={90} y1={15} x2={90} y2={220} stroke="#475569" strokeDasharray="3,3" />
          <line x1={15} y1={210 - (boat.T / maxY) * 180} x2={165} y2={210 - (boat.T / maxY) * 180} stroke="#0ea5e9" strokeDasharray="3,2" />
          {linesPlan.bodyStations.map((st, idx) => (
            <g key={st.label}>
              <path
                d={st.points
                  .map((pt, i) => {
                    const sx = 90 + (pt.z / halfBMax) * 70;
                    const sy = 210 - (pt.y / maxY) * 180;
                    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={['#38bdf8', '#22d3ee', '#34d399', '#fbbf24', '#f87171'][idx]}
                strokeWidth={1.7}
              />
              <path
                d={st.points
                  .map((pt, i) => {
                    const sx = 90 - (pt.z / halfBMax) * 70;
                    const sy = 210 - (pt.y / maxY) * 180;
                    return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke={['#38bdf8', '#22d3ee', '#34d399', '#fbbf24', '#f87171'][idx]}
                strokeWidth={1.7}
              />
            </g>
          ))}
          <text x={90} y={232} fontSize="8" fill="#64748b" textAnchor="middle">CL</text>
        </svg>
      </div>
    </div>
  );
}
