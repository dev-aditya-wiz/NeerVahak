/**
 * NeerVahak - Naval CAD & MGN 526 Prototyping Studio
 * MetaCAD-inspired browser CAD + hydrostatics + KN cross-curves + STL export
 * + full UK MCA MGN 526 (F) lifting, tank subdivision, Stability Notice & Guide.
 */

import React, { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import {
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
} from 'lucide-react';
import { boats as presetBoatsRaw } from '../data/boats.json';
import type { BoatSpec, LoadState } from '../engine/types';
import { calculatePhysics, getFormulaExplanations, resolveDeckType } from '../engine/stability';
import {
  buildLoftedHullGeometry,
  calculateExtendedHydrostatics,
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

function CameraController({ preset, scale }: { preset: CameraPreset; scale: number }): ReactNode {
  const { camera } = useThree();

  useEffect(() => {
    const d = Math.max(5, scale * 1.15);
    if (preset === 'iso') camera.position.set(d * 0.7, d * 0.45, d * 0.85);
    if (preset === 'profile') camera.position.set(0, d * 0.15, d * 1.15);
    if (preset === 'bow') camera.position.set(-d * 1.1, d * 0.22, 0.01);
    if (preset === 'top') camera.position.set(0, d * 1.35, 0.01);
    camera.lookAt(0, 0, 0);
  }, [camera, preset, scale]);

  return null;
}

function StudioWaterPlane(): ReactNode {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[40, 40, 40, 40]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        vertexShader={`
          uniform float uTime;
          varying float vElev;
          void main() {
            vec3 p = position;
            float e = sin(p.x * 0.7 + uTime * 1.2) * cos(p.y * 0.5 + uTime * 0.8) * 0.03;
            p.z += e;
            vElev = e;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `}
        fragmentShader={`
          varying float vElev;
          void main() {
            vec3 c1 = vec3(0.02, 0.18, 0.34);
            vec3 c2 = vec3(0.07, 0.52, 0.78);
            float t = clamp(vElev * 16.0 + 0.5, 0.0, 1.0);
            gl_FragColor = vec4(mix(c1, c2, t), 0.72);
          }
        `}
      />
    </mesh>
  );
}

function StudioHullScene({
  boat,
  effectiveDraft,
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
  const hullGeo = useMemo(() => buildLoftedHullGeometry(boat, 28, 10), [boat]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const targetRad = (heelDeg * Math.PI) / 180 + Math.sin(state.clock.elapsedTime * 1.3) * 0.015;
    groupRef.current.rotation.x += (targetRad - groupRef.current.rotation.x) * 0.14;
  });

  const markX = boat.L / 2 - 0.25 * boat.L;

  return (
    <group ref={groupRef}>
      <group position={[0, -effectiveDraft, 0]}>
        <mesh geometry={hullGeo}>
          <meshStandardMaterial
            color="#0ea5e9"
            wireframe={wireframe}
            transparent
            opacity={wireframe ? 0.95 : 0.82}
            roughness={0.35}
            metalness={0.15}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Wolfson 25% LOA Hull Mark Indicator */}
        {[1, -1].map((side) => (
          <mesh key={side} position={[markX, depth * 0.78, side * (boat.B * 0.46)]}>
            <boxGeometry args={[Math.max(0.16, boat.L * 0.03), Math.max(0.14, depth * 0.22), 0.05]} />
            <meshBasicMaterial color={boat.deckType === 'open' ? '#f59e0b' : '#22c55e'} />
          </mesh>
        ))}

        {/* Derrick Boom & Suspended Load Visualization */}
        {liftWeightKg > 0 && (
          <group>
            <mesh position={[0, (depth + suspensionHeightM) / 2, outreachM / 2]} rotation={[Math.atan2(outreachM, Math.max(0.2, suspensionHeightM - depth)), 0, 0]}>
              <cylinderGeometry args={[0.04, 0.05, Math.hypot(outreachM, Math.max(0.2, suspensionHeightM - depth)), 8]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
            <mesh position={[0, suspensionHeightM, outreachM]}>
              <sphereGeometry args={[0.14, 14, 14]} />
              <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.4} />
            </mesh>
          </group>
        )}

        {/* K / B / G / M Markers */}
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color="#64748b" />
        </mesh>
        <mesh position={[0, kb, 0]}>
          <sphereGeometry args={[0.075, 12, 12]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0, kg, 0]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, kb + bm, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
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
  const [boat, setBoat] = useState<BoatSpec>(() => initialBoat ?? PRESET_BOATS[2]);
  const [viewportMode, setViewportMode] = useState<'solid' | 'wireframe' | 'lines'>('solid');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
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
    }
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

  return (
    <div className="min-h-screen bg-bg-light dark:bg-navy-950 text-fg-light dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
        {/* Top Studio Toolbar */}
        <header className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="btn btn-outline text-xs px-3 py-2">
              ← Back
            </button>
            <div>
              <h1 className="text-lg md:text-xl font-extrabold m-0 text-left flex items-center gap-2">
                <Compass className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                NeerVahak Naval CAD Studio &amp; MGN 526 Workbench
              </h1>
              <p className="text-[11px] text-muted-light dark:text-slate-400 m-0">
                100% Offline Parametric Hull Prototyping • Pre-Departure Decision-Support Aid (Not IMO/Class Approved)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Load vessel preset"
              value={allPresets.some((p) => p.id === boat.id) ? boat.id : ''}
              onChange={(e) => handleSelectPreset(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border-light dark:border-navy-700 bg-bg-light dark:bg-navy-950 text-xs font-semibold"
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
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-700"
            >
              <Save className="w-3.5 h-3.5" /> Save Craft
            </button>

            <button
              type="button"
              onClick={handleDownloadSTL}
              className="px-3 py-2 rounded-xl border border-border-light dark:border-navy-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <Download className="w-3.5 h-3.5" /> STL
            </button>

            <button
              type="button"
              onClick={handleDownloadJSON}
              className="px-3 py-2 rounded-xl border border-border-light dark:border-navy-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <Download className="w-3.5 h-3.5" /> JSON
            </button>

            <button
              type="button"
              onClick={() => onUseInCheck(boat)}
              className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-sky-700"
            >
              <Play className="w-3.5 h-3.5" /> Run Safety Check
            </button>
          </div>
        </header>

        {saveNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-400 text-xs font-bold text-emerald-900 dark:text-emerald-200 text-center">
            {saveNotice}
          </div>
        )}

        {/* Main 3-Column / Responsive Studio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Panel: Parametric Hull Sculptor */}
          <aside className="lg:col-span-3 bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-3 h-fit">
            <div className="flex items-center gap-2 border-b border-border-light dark:border-navy-700 pb-2">
              <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h2 className="text-sm font-extrabold uppercase tracking-wide m-0 border-0 pb-0">
                Hull Parameters
              </h2>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="font-semibold block mb-1">Vessel Name</label>
                <input
                  type="text"
                  value={boat.name}
                  onChange={(e) => updateBoatField('name', e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-border-light dark:border-navy-700 bg-bg-light dark:bg-navy-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Deck Type</label>
                  <select
                    value={boat.deckConfiguration ?? (boat.deckType === 'open' ? 'open' : 'continuous')}
                    onChange={(e) => {
                      const val = e.target.value as 'open' | 'continuous' | 'stepped';
                      setBoat((prev) => ({
                        ...prev,
                        deckType: val === 'open' ? 'open' : 'decked',
                        deckConfiguration: val,
                      }));
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-border-light dark:border-navy-700 bg-bg-light dark:bg-navy-950"
                  >
                    <option value="open">Open / Undecked</option>
                    <option value="continuous">Decked (Continuous)</option>
                    <option value="stepped">Decked (Stepped)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Stern Shape</label>
                  <select
                    value={boat.sternType ?? 'transom'}
                    onChange={(e) => updateBoatField('sternType', e.target.value as 'transom' | 'double_ended')}
                    className="w-full px-2 py-1.5 rounded-lg border border-border-light dark:border-navy-700 bg-bg-light dark:bg-navy-950"
                  >
                    <option value="transom">Transom</option>
                    <option value="double_ended">Double-Ended</option>
                  </select>
                </div>
              </div>

              <SliderControl
                label="LOA (L)"
                value={boat.L}
                min={2.5}
                max={25}
                step={0.05}
                unit="m"
                onChange={(v) => updateBoatField('L', v)}
              />
              <SliderControl
                label="Beam (B)"
                value={boat.B}
                min={0.7}
                max={7.0}
                step={0.05}
                unit="m"
                onChange={(v) => updateBoatField('B', v)}
              />
              <SliderControl
                label="Light Draft (T)"
                value={boat.T}
                min={0.2}
                max={2.8}
                step={0.05}
                unit="m"
                onChange={(v) => updateBoatField('T', v)}
              />
              <SliderControl
                label="Molded Depth (D)"
                value={boat.depth ?? Number((boat.T * 1.5).toFixed(2))}
                min={0.4}
                max={4.5}
                step={0.05}
                unit="m"
                onChange={(v) => updateBoatField('depth', v)}
              />
              <SliderControl
                label="Block Coeff (Cb)"
                value={boat.Cb}
                min={0.38}
                max={0.8}
                step={0.01}
                unit=""
                onChange={(v) => updateBoatField('Cb', v)}
              />
              <SliderControl
                label="Waterplane (Cwp)"
                value={boat.Cwp}
                min={0.55}
                max={0.9}
                step={0.01}
                unit=""
                onChange={(v) => updateBoatField('Cwp', v)}
              />
              <SliderControl
                label="Base KG"
                value={boat.KG_base}
                min={0.15}
                max={2.5}
                step={0.02}
                unit="m"
                onChange={(v) => updateBoatField('KG_base', v)}
              />
              <SliderControl
                label="Bow Flare"
                value={boat.bowFlare ?? 0.35}
                min={0}
                max={1}
                step={0.05}
                unit=""
                onChange={(v) => updateBoatField('bowFlare', v)}
              />
              <SliderControl
                label="Cargo Load"
                value={cargoTonnes}
                min={0}
                max={15}
                step={0.1}
                unit="t"
                onChange={setCargoTonnes}
              />
            </div>
          </aside>

          {/* Center & Right Workspace */}
          <div className="lg:col-span-9 space-y-4">
            {/* Viewport Card */}
            <div className="bg-navy-950 border border-sky-500/30 rounded-2xl overflow-hidden shadow-xl">
              {/* Viewport Toolbar */}
              <div className="px-4 py-2.5 bg-navy-900/90 border-b border-sky-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
                <div className="flex items-center gap-1.5">
                  {(['solid', 'wireframe', 'lines'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewportMode(m)}
                      className={`px-2.5 py-1 rounded-lg font-bold capitalize ${
                        viewportMode === m ? 'bg-sky-600 text-white' : 'bg-navy-800 text-slate-300'
                      }`}
                    >
                      {m === 'lines' ? '2D Lines Plan' : `3D ${m}`}
                    </button>
                  ))}
                </div>

                {viewportMode !== 'lines' && (
                  <div className="flex items-center gap-1">
                    {(['iso', 'profile', 'bow', 'top'] as const).map((cam) => (
                      <button
                        key={cam}
                        type="button"
                        onClick={() => setCameraPreset(cam)}
                        className={`px-2 py-1 rounded-md font-semibold uppercase text-[10px] ${
                          cameraPreset === cam ? 'bg-sky-500 text-white' : 'bg-navy-800 text-slate-300'
                        }`}
                      >
                        {cam}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 text-[11px]">
                  <span>
                    GM: <strong className="text-sky-400">{physics.GM.toFixed(2)}m</strong>
                  </span>
                  <span>
                    Disp: <strong className="text-emerald-400">{physics.displacement.toFixed(2)}t</strong>
                  </span>
                  <span>
                    Wolfson:{' '}
                    <strong
                      className={
                        physics.wolfson?.wolfsonZone === 'green'
                          ? 'text-emerald-400'
                          : physics.wolfson?.wolfsonZone === 'amber'
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }
                    >
                      {(physics.wolfson?.wolfsonZone ?? 'amber').toUpperCase()}
                    </strong>
                  </span>
                </div>
              </div>

              {/* 3D Canvas OR 2D Lines Plan */}
              {viewportMode !== 'lines' ? (
                <div className="h-[360px] w-full relative">
                  <Canvas>
                    <PerspectiveCamera makeDefault position={[8, 4.5, 9]} fov={42} />
                    <CameraController preset={cameraPreset} scale={Math.max(boat.L, boat.B * 2)} />
                    <ambientLight intensity={0.75} />
                    <directionalLight position={[10, 14, 8]} intensity={1.1} />
                    <pointLight position={[-8, 6, -8]} intensity={0.6} color="#38bdf8" />
                    <StudioWaterPlane />
                    <StudioHullScene
                      boat={boat}
                      effectiveDraft={physics.effectiveDraft ?? boat.T}
                      heelDeg={liftSim.heelAngleDeg}
                      wireframe={viewportMode === 'wireframe'}
                      liftWeightKg={liftWeightKg}
                      suspensionHeightM={suspensionHeightM}
                      outreachM={outreachM}
                      kb={physics.KB}
                      bm={physics.BM}
                      kg={liftWeightKg > 0 ? liftSim.newKG : physics.KG}
                    />
                    <OrbitControls enablePan maxPolarAngle={Math.PI * 0.49} />
                  </Canvas>
                  <div className="absolute bottom-2 left-3 right-3 flex justify-between text-[11px] text-slate-300 pointer-events-none">
                    <span>Mark @ 25% LOA from stern ({(0.25 * boat.L).toFixed(2)}m)</span>
                    <span>
                      K (Slate) • B ({physics.KB.toFixed(2)}m) • G ({physics.KG.toFixed(2)}m) • M (
                      {(physics.KB + physics.BM).toFixed(2)}m)
                    </span>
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
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                    activeTab === tabKey
                      ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                      : 'bg-card-light dark:bg-navy-900 border-border-light dark:border-navy-700 text-fg-light dark:text-slate-200'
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <StatBox label="Displacement (Δ)" value={`${physics.displacement.toFixed(2)} t`} />
                  <StatBox label="GM Transverse" value={`${physics.GM.toFixed(3)} m`} />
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
                <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 text-xs space-y-2">
                  <div className="font-bold text-sm">Annex 1 Freeboard &amp; MGN 503 Operational Limit</div>
                  <div>
                    Required minimum ({boat.deckConfiguration ?? resolveDeckType(boat)}):{' '}
                    <strong>{annex1Req.minFreeboardCm.toFixed(1)} cm</strong> (6-station avg min:{' '}
                    <strong>{annex1Req.averageMinFreeboardCm.toFixed(1)} cm</strong>)
                  </div>
                  <div className={mgn503Limit.restrictedTo20Miles ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400'}>
                    {mgn503Limit.message}
                  </div>
                </div>

                {/* MGN 526 Annex 2 §3.1 Full-Stability Residual Criterion & KN Cross Curves */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-2 text-xs">
                    <div className="font-bold text-sm">Cross Curves of Stability (KN &amp; GZ)</div>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border-light dark:border-navy-700 text-muted-light">
                          <th className="py-1">Heel θ</th>
                          <th className="py-1">KN (m)</th>
                          <th className="py-1">GZ (m)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {extHydro.knCurve.map((row) => (
                          <tr key={row.angle} className="border-b border-border-light/50 dark:border-navy-800">
                            <td className="py-1 font-semibold">{row.angle}°</td>
                            <td className="py-1 font-mono">{row.KN.toFixed(3)}</td>
                            <td className="py-1 font-mono">{row.GZ.toFixed(3)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-3 text-xs">
                    <div className="font-bold text-sm">MGN 526 §3.1 Full-Stability Criterion</div>
                    <p className="text-muted-light dark:text-slate-400 m-0">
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
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-bg-light dark:bg-navy-950">
                        <div className="text-muted-light">Residual Range × √RM</div>
                        <div className="text-base font-bold">{wolfsonFull.wolfsonNumber.toFixed(1)}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-bg-light dark:bg-navy-950">
                        <div className="text-muted-light">20·B·Hs_amber / Red</div>
                        <div className="text-base font-bold">
                          {wolfsonFull.requiredAmber.toFixed(0)} / {wolfsonFull.requiredRed.toFixed(0)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transparent MetaCAD ShowMath */}
                <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-2">
                  <h3 className="text-sm font-bold m-0">Transparent Naval Architecture Formulas</h3>
                  <ShowMathAccordion label="GM" explanation={explanations.GM} />
                  <ShowMathAccordion label="KB" explanation={explanations.KB} />
                  <ShowMathAccordion label="BM" explanation={explanations.BM} />
                  <ShowMathAccordion label="Wolfson Freeboard" explanation={explanations.wolfsonFreeboard} />
                </div>
              </div>
            )}

            {activeTab === 'lifting' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Derrick Lifting & Snagging Simulator (MGN 526 p. 6-7) */}
                <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Anchor className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold m-0">Derrick Lift &amp; Snagging Simulator (MGN 526 p. 6–7)</h3>
                  </div>
                  <p className="text-muted-light dark:text-slate-400 m-0">
                    Suspended weight acts at the <strong>point of suspension</strong>. Stop lift if freeboard drops below 50% of upright freeboard.
                  </p>

                  <SliderControl
                    label="Lift / Snag Weight"
                    value={liftWeightKg}
                    min={0}
                    max={2500}
                    step={25}
                    unit="kg"
                    onChange={setLiftWeightKg}
                  />
                  <SliderControl
                    label="Suspension Height (above Keel)"
                    value={suspensionHeightM}
                    min={boat.T}
                    max={6}
                    step={0.1}
                    unit="m"
                    onChange={setSuspensionHeightM}
                  />
                  <SliderControl
                    label="Outreach from Centerline"
                    value={outreachM}
                    min={0}
                    max={Math.max(3, boat.B * 1.2)}
                    step={0.1}
                    unit="m"
                    onChange={setOutreachM}
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <StatBox label="Residual GM" value={`${liftSim.residualGM.toFixed(3)} m`} />
                    <StatBox label="Lift Heel Angle" value={`${liftSim.heelAngleDeg.toFixed(1)}°`} />
                    <StatBox label="Residual Freeboard" value={`${liftSim.residualFreeboardCm.toFixed(1)} cm`} />
                    <StatBox label="% Upright Freeboard" value={`${liftSim.freeboardRatioPct.toFixed(0)}%`} />
                  </div>

                  <div
                    className={`p-3 rounded-xl border font-semibold ${
                      liftSim.status === 'safe'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-900 dark:text-emerald-200'
                        : liftSim.status === 'caution'
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 text-amber-900 dark:text-amber-200'
                        : 'bg-red-50 dark:bg-red-950/30 border-red-300 text-red-900 dark:text-red-200'
                    }`}
                  >
                    {liftSim.advice}
                  </div>
                </div>

                {/* Tank & Hopper Longitudinal Subdivision (MGN 526 p. 5 & 8) */}
                <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-2xl p-4 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-600" />
                    <h3 className="text-sm font-bold m-0">Tank &amp; Hopper Longitudinal Subdivision (MGN 526 p. 5 &amp; 8)</h3>
                  </div>
                  <p className="text-muted-light dark:text-slate-400 m-0">
                    Adding longitudinal watertight dividers or pound boards cuts free-surface inertia by <code>1 / n²</code>.
                  </p>

                  <SliderControl
                    label="Longitudinal Divisions (n bays)"
                    value={tankDivisions}
                    min={1}
                    max={4}
                    step={1}
                    unit="bays"
                    onChange={setTankDivisions}
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <StatBox label="Undivided FSE ΔKG" value={`${tankSub.undividedDeltaKGM.toFixed(3)} m`} />
                    <StatBox label={`Subdivided (${tankDivisions}×) ΔKG`} value={`${tankSub.subdividedDeltaKGM.toFixed(3)} m`} />
                  </div>

                  <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 font-semibold text-sky-900 dark:text-sky-200">
                    Free-surface GM loss reduced by <strong>{tankSub.reductionPct.toFixed(0)}%</strong> with {tankDivisions} longitudinal bay(s).
                  </div>

                  <div className="pt-2 border-t border-border-light dark:border-navy-700 space-y-2">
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
                    <SliderControl
                      label="Bilge Water Depth"
                      value={bilgeWaterCm}
                      min={0}
                      max={20}
                      step={1}
                      unit="cm"
                      onChange={setBilgeWaterCm}
                    />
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
      <div className="flex justify-between font-semibold mb-0.5">
        <span>{label}</span>
        <span className="text-sky-600 dark:text-sky-400 font-mono">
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
        className="w-full accent-sky-600 cursor-pointer"
      />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }): ReactNode {
  return (
    <div className="bg-card-light dark:bg-navy-900 border border-border-light dark:border-navy-700 rounded-xl p-2.5">
      <div className="text-[11px] text-muted-light dark:text-slate-400">{label}</div>
      <div className="text-base font-bold font-mono">{value}</div>
    </div>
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
    <div className="h-[360px] w-full bg-slate-950 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-200">
      {/* 1. Sheer Profile */}
      <div className="md:col-span-2 flex flex-col">
        <div className="text-[11px] font-bold text-sky-400 mb-1">Sheer Profile &amp; Half-Breadth Plan</div>
        <svg viewBox="0 0 420 150" className="w-full flex-1 bg-slate-900/70 rounded-xl border border-sky-900/50">
          {/* Sheer */}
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
            strokeWidth={2}
          />
          {/* Keel */}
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
          {/* Waterline */}
          <line
            x1={10}
            y1={130 - (boat.T / maxY) * 105}
            x2={410}
            y2={130 - (boat.T / maxY) * 105}
            stroke="#0ea5e9"
            strokeDasharray="4,3"
            strokeWidth={1.5}
          />
          {/* 25% LOA from stern (right = stern) */}
          <line x1={305} y1={15} x2={305} y2={135} stroke="#f59e0b" strokeDasharray="3,2" strokeWidth={1.5} />
          <text x={305} y={12} fontSize="8" fill="#f59e0b" textAnchor="middle">
            25% LOA Mark
          </text>
        </svg>

        {/* Half-Breadth Waterlines */}
        <svg viewBox="0 0 420 110" className="w-full flex-1 mt-2 bg-slate-900/70 rounded-xl border border-sky-900/50">
          <line x1={20} y1={55} x2={400} y2={55} stroke="#475569" strokeDasharray="3,3" strokeWidth={1} />
          {linesPlan.halfBreadthWaterlines.map((wl, idx) => (
            <path
              key={wl.label}
              d={wl.points
                .map((pt, i) => {
                  const sx = 20 + ((pt.x + boat.L / 2) / boat.L) * 380;
                  const sy = 55 - (pt.halfB / halfBMax) * 45;
                  return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke={['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc'][idx]}
              strokeWidth={1.6}
            />
          ))}
        </svg>
      </div>

      {/* 2. Body Plan Stations */}
      <div className="flex flex-col">
        <div className="text-[11px] font-bold text-sky-400 mb-1">Body Plan (Stations)</div>
        <svg viewBox="0 0 180 240" className="w-full flex-1 bg-slate-900/70 rounded-xl border border-sky-900/50">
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
                strokeWidth={1.6}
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
                strokeWidth={1.6}
              />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
