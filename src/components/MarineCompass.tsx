/**
 * NeerVahak - 100% Offline Marine Compass
 * - Supports iOS Safari (DeviceOrientationEvent.requestPermission + webkitCompassHeading)
 * - Supports Android Chrome (deviceorientationabsolute + screen.orientation.angle offset)
 * - Circular sin/cos low-pass filtering (zero 359° -> 0° spin glitch)
 * - Save Harbor Bearing (localStorage return-to-shore arrow + 7-language voice cues)
 * - Cached wave/wind direction overlay + beam-sea (70°-110°) side-wave warning
 * - Automatic Interactive Demo / Drag Dial mode when no magnetometer is available
 */

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Compass, Anchor, Volume2, AlertTriangle, Radio, RotateCcw } from 'lucide-react';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import type { WeatherDisplayData } from '../utils/weather';
import { cn } from '../utils/cn';

export const HARBOR_BEARING_KEY = 'neervahak_harbor_bearing';

interface CompassCopy {
  title: string;
  enableSensor: string;
  sensorLive: string;
  demoMode: string;
  dragHint: string;
  saveHarbor: string;
  clearHarbor: string;
  harborSaved: string;
  harborBearing: string;
  waves: string;
  wind: string;
  beamWarning: string;
  beamSpoken: string;
  turnLeft: string;
  turnRight: string;
  onCourse: string;
  sensorDenied: string;
  cardinals: [string, string, string, string];
}

const COMPASS_COPY: Record<string, CompassCopy> = {
  en: {
    title: 'Marine Compass',
    enableSensor: 'Enable Live Compass',
    sensorLive: 'Live Compass',
    demoMode: 'Drag Dial',
    dragHint: 'Drag dial to test heading',
    saveHarbor: 'Save Harbor',
    clearHarbor: 'Clear',
    harborSaved: 'Harbor bearing saved',
    harborBearing: 'Harbor',
    waves: 'Waves',
    wind: 'Wind',
    beamWarning: 'Side-wave warning (70°–110°)',
    beamSpoken: 'Warning! Side waves hitting the boat. Turn slightly into or away from the waves.',
    turnLeft: 'Steer left to harbor',
    turnRight: 'Steer right to harbor',
    onCourse: 'Heading toward harbor',
    sensorDenied: 'Sensor unavailable — using drag dial',
    cardinals: ['N', 'E', 'S', 'W'],
  },
  hi: {
    title: 'समुद्री कम्पास',
    enableSensor: 'लाइव कम्पास चालू करें',
    sensorLive: 'लाइव कम्पास',
    demoMode: 'घुमाकर देखें',
    dragHint: 'दिशा जाँचने के लिए डायल घुमाएँ',
    saveHarbor: 'बंदरगाह दिशा सहेजें',
    clearHarbor: 'हटाएँ',
    harborSaved: 'बंदरगाह दिशा सहेजी गई',
    harborBearing: 'बंदरगाह',
    waves: 'लहरें',
    wind: 'हवा',
    beamWarning: 'साइड-वेव चेतावनी (70°–110°)',
    beamSpoken: 'सावधान! लहरें नाव के किनारे से टकरा रही हैं। थोड़ा मुड़ें।',
    turnLeft: 'बंदरगाह के लिए बाएँ मुड़ें',
    turnRight: 'बंदरगाह के लिए दाएँ मुड़ें',
    onCourse: 'बंदरगाह की सीध में',
    sensorDenied: 'सेंसर उपलब्ध नहीं — डायल घुमाएँ',
    cardinals: ['उ', 'पू', 'द', 'प'],
  },
  ta: {
    title: 'கடல் திசைகாட்டி',
    enableSensor: 'நேரடி திசைகாட்டி',
    sensorLive: 'நேரடி',
    demoMode: 'சுழற்றி பார்க்க',
    dragHint: 'திசையை மாற்ற சுழற்றவும்',
    saveHarbor: 'துறைமுகம் சேமி',
    clearHarbor: 'அழி',
    harborSaved: 'துறைமுக திசை சேமிக்கப்பட்டது',
    harborBearing: 'துறைமுகம்',
    waves: 'அலைகள்',
    wind: 'காற்று',
    beamWarning: 'பக்கவாட்டு அலை எச்சரிக்கை',
    beamSpoken: 'எச்சரிக்கை! பக்கவாட்டு அலைகள் படகில் மோதுகின்றன.',
    turnLeft: 'துறைமுகத்திற்கு இடதுபுறம் திரும்பவும்',
    turnRight: 'துறைமுகத்திற்கு வலதுபுறம் திரும்பவும்',
    onCourse: 'துறைமுக திசையில்',
    sensorDenied: 'சென்சார் இல்லை — சுழற்றவும்',
    cardinals: ['வ', 'கி', 'தெ', 'மே'],
  },
  ml: {
    title: 'കടൽ കോമ്പസ്',
    enableSensor: 'ലൈവ് കോമ്പസ്',
    sensorLive: 'ലൈവ്',
    demoMode: 'കറക്കി നോക്കുക',
    dragHint: 'ദിശ മാറ്റാൻ കറക്കുക',
    saveHarbor: 'തുറമുഖം സേവ്',
    clearHarbor: 'മായ്ക്കുക',
    harborSaved: 'തുറമുഖ ദിശ സേവ് ചെയ്തു',
    harborBearing: 'തുറമുഖം',
    waves: 'തിരമാല',
    wind: 'കാറ്റ്',
    beamWarning: 'വശങ്ങളിലെ തിര മുന്നറിയിപ്പ്',
    beamSpoken: 'മുന്നറിയിപ്പ്! തിരകൾ വള്ളത്തിന്റെ വശത്ത് അടിക്കുന്നു.',
    turnLeft: 'ഇടത്തേക്ക് തിരിയുക',
    turnRight: 'വലത്തേക്ക് തിരിയുക',
    onCourse: 'തുറമുഖത്തേക്ക് നേരെ',
    sensorDenied: 'സെൻസർ ലഭ്യമല്ല — കറക്കി നോക്കുക',
    cardinals: ['വ', 'കി', 'തെ', 'പ'],
  },
  gu: {
    title: 'દરિયાઈ હોકાયંત્ર',
    enableSensor: 'લાઇવ હોકાયંત્ર',
    sensorLive: 'લાઇવ',
    demoMode: 'ફેરવીને જુઓ',
    dragHint: 'દિશા બદલવા ડાયલ ફેરવો',
    saveHarbor: 'બંદર દિશા સાચવો',
    clearHarbor: 'દૂર કરો',
    harborSaved: 'બંદર દિશા સાચવાઈ',
    harborBearing: 'બંદર',
    waves: 'મોજાં',
    wind: 'પવન',
    beamWarning: 'બાજુના મોજાની ચેતવણી',
    beamSpoken: 'ચેતવણી! મોજાં હોડીની બાજુએ અથડાઈ રહ્યાં છે.',
    turnLeft: 'બંદર માટે ડાબે વળો',
    turnRight: 'બંદર માટે જમણે વળો',
    onCourse: 'બંદર તરફ સીધા',
    sensorDenied: 'સેન્સર નથી — ડાયલ ફેરવો',
    cardinals: ['ઉ', 'પૂ', 'દ', 'પ'],
  },
  bn: {
    title: 'সামুদ্রিক কম্পাস',
    enableSensor: 'লাইভ কম্পাস',
    sensorLive: 'লাইভ',
    demoMode: 'ঘুরিয়ে দেখুন',
    dragHint: 'দিক বদলাতে ডায়াল ঘোরান',
    saveHarbor: 'বন্দর দিক সংরক্ষণ',
    clearHarbor: 'মুছুন',
    harborSaved: 'বন্দর দিক সংরক্ষিত',
    harborBearing: 'বন্দর',
    waves: 'ঢেউ',
    wind: 'হাওয়া',
    beamWarning: 'পাশের ঢেউ সতর্কতা',
    beamSpoken: 'সতর্কতা! ঢেউ নৌকার পাশে আঘাত করছে।',
    turnLeft: 'বন্দরের জন্য বামে ঘুরুন',
    turnRight: 'বন্দরের জন্য ডানে ঘুরুন',
    onCourse: 'বন্দরের দিকে সোজা',
    sensorDenied: 'সেন্সর নেই — ডায়াল ঘোরান',
    cardinals: ['উ', 'পূ', 'দ', 'প'],
  },
  or: {
    title: 'ସମୁଦ୍ର କମ୍ପାସ୍',
    enableSensor: 'ଲାଇଭ୍ କମ୍ପାସ୍',
    sensorLive: 'ଲାଇଭ୍',
    demoMode: 'ଘୁରାଇ ଦେଖନ୍ତୁ',
    dragHint: 'ଦିଗ ବଦଳାଇବାକୁ ଘୁରାନ୍ତୁ',
    saveHarbor: 'ବନ୍ଦର ଦିଗ ସଞ୍ଚୟ',
    clearHarbor: 'ଲିଭାନ୍ତୁ',
    harborSaved: 'ବନ୍ଦର ଦିଗ ସଞ୍ଚୟ ହେଲା',
    harborBearing: 'ବନ୍ଦର',
    waves: 'ଢେଉ',
    wind: 'ପବନ',
    beamWarning: 'ପାର୍ଶ୍ୱ ଢେଉ ସତର୍କତା',
    beamSpoken: 'ସତର୍କତା! ପାର୍ଶ୍ୱ ଢେଉ ଡଙ୍ଗାରେ ମାଡ଼ ହେଉଛି।',
    turnLeft: 'ବନ୍ଦର ପାଇଁ ବାମକୁ ବୁଲନ୍ତୁ',
    turnRight: 'ବନ୍ଦର ପାଇଁ ଡାହାଣକୁ ବୁଲନ୍ତୁ',
    onCourse: 'ବନ୍ଦର ଆଡ଼କୁ ସିଧା',
    sensorDenied: 'ସେନ୍ସର ନାହିଁ — ଘୁରାନ୍ତୁ',
    cardinals: ['ଉ', 'ପୂ', 'ଦ', 'ପ'],
  },
};

export function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Circular sin/cos low-pass filter so 359° -> 0° never spins backwards */
export function smoothHeadingCircular(prevDeg: number, nextDeg: number, alpha = 0.2): number {
  const rPrev = (normalizeDeg(prevDeg) * Math.PI) / 180;
  const rNext = (normalizeDeg(nextDeg) * Math.PI) / 180;
  const sx = Math.cos(rPrev) * (1 - alpha) + Math.cos(rNext) * alpha;
  const sy = Math.sin(rPrev) * (1 - alpha) + Math.sin(rNext) * alpha;
  return normalizeDeg((Math.atan2(sy, sx) * 180) / Math.PI);
}

/** Signed shortest angle delta in [-180, 180] from current heading to target bearing */
export function computeRelativeAngle(fromHeadingDeg: number, toTargetDeg: number): number {
  const raw = normalizeDeg(toTargetDeg - fromHeadingDeg);
  return raw > 180 ? raw - 360 : raw;
}

/** Returns true when waves hit broadside (beam sea 70°–110° port or starboard) */
export function isBeamSeaAngle(headingDeg: number, waveDirectionDeg: number): boolean {
  const rel = Math.abs(computeRelativeAngle(headingDeg, waveDirectionDeg));
  return rel >= 70 && rel <= 110;
}

function readSavedHarborBearing(): number | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(HARBOR_BEARING_KEY);
    if (raw === null) return null;
    const val = Number(raw);
    return Number.isFinite(val) ? normalizeDeg(val) : null;
  } catch {
    return null;
  }
}

interface PermissionableOrientation extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface OrientationCtor {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export interface MarineCompassProps {
  currentLanguage: string;
  weather?: WeatherDisplayData | null;
  compact?: boolean;
  className?: string;
}

export function MarineCompass({
  currentLanguage,
  weather = null,
  compact = false,
  className = '',
}: MarineCompassProps): ReactNode {
  const copy = COMPASS_COPY[currentLanguage] ?? COMPASS_COPY.en;
  const lang = (currentLanguage || 'en') as LangCode;

  const [headingDeg, setHeadingDeg] = useState(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorNotice, setSensorNotice] = useState<string | null>(null);
  const [harborBearing, setHarborBearing] = useState<number | null>(() => readSavedHarborBearing());
  const [dragging, setDragging] = useState(false);

  const headingRef = useRef(0);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const dragActiveRef = useRef(false);

  // Device orientation listener (iOS webkitCompassHeading + Android deviceorientationabsolute)
  useEffect(() => {
    if (!sensorActive || typeof window === 'undefined') return;

    let sawAbsolute = false;
    const applyReading = (rawHeading: number) => {
      const smoothed = smoothHeadingCircular(headingRef.current, rawHeading, 0.18);
      headingRef.current = smoothed;
      setHeadingDeg(smoothed);
    };

    const getScreenOffset = () => {
      const angle = window.screen?.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0;
      return Number.isFinite(angle) ? Number(angle) : 0;
    };

    const onAbsolute = (ev: Event) => {
      const e = ev as PermissionableOrientation;
      if (typeof e.alpha !== 'number' || !Number.isFinite(e.alpha)) return;
      sawAbsolute = true;
      const heading = normalizeDeg(360 - e.alpha + getScreenOffset());
      applyReading(heading);
    };

    const onStandard = (ev: Event) => {
      if (sawAbsolute) return;
      const e = ev as PermissionableOrientation;
      if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
        applyReading(normalizeDeg(e.webkitCompassHeading + getScreenOffset()));
      } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
        applyReading(normalizeDeg(360 - e.alpha + getScreenOffset()));
      }
    };

    window.addEventListener('deviceorientationabsolute', onAbsolute, true);
    window.addEventListener('deviceorientation', onStandard, true);

    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
      window.removeEventListener('deviceorientation', onStandard, true);
    };
  }, [sensorActive]);

  const handleToggleSensor = async () => {
    triggerHaptic('TAP');
    if (sensorActive) {
      setSensorActive(false);
      setSensorNotice(null);
      return;
    }

    setSensorNotice(null);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorNotice(copy.sensorDenied);
      return;
    }

    try {
      const ctor = window.DeviceOrientationEvent as unknown as OrientationCtor;
      if (typeof ctor.requestPermission === 'function') {
        const res = await ctor.requestPermission();
        if (res !== 'granted') {
          setSensorNotice(copy.sensorDenied);
          return;
        }
      }
      setSensorActive(true);
    } catch {
      setSensorNotice(copy.sensorDenied);
    }
  };

  const updateHeadingFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const el = dialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
    const deg = normalizeDeg((rad * 180) / Math.PI + 90);
    headingRef.current = deg;
    setHeadingDeg(deg);
  };

  const handleSaveHarbor = () => {
    triggerHaptic('SUCCESS');
    const rounded = Math.round(normalizeDeg(headingDeg));
    setHarborBearing(rounded);
    try {
      localStorage.setItem(HARBOR_BEARING_KEY, String(rounded));
    } catch {
      // Ignore storage errors
    }
    void speakWithFallback(`${copy.harborSaved}. ${rounded}°.`, lang);
  };

  const handleClearHarbor = () => {
    triggerHaptic('TAP');
    setHarborBearing(null);
    try {
      localStorage.removeItem(HARBOR_BEARING_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const waveDir = weather?.waveDirectionDeg ?? null;
  const windDir = weather?.windDirectionDeg ?? null;
  const beamWarning =
    (waveDir !== null && isBeamSeaAngle(headingDeg, waveDir)) ||
    (waveDir === null && windDir !== null && isBeamSeaAngle(headingDeg, windDir));

  const harborDelta = harborBearing !== null ? computeRelativeAngle(headingDeg, harborBearing) : null;
  const harborGuidance =
    harborDelta === null
      ? null
      : Math.abs(harborDelta) <= 15
      ? copy.onCourse
      : harborDelta < 0
      ? `${copy.turnLeft} (${Math.round(Math.abs(harborDelta))}°)`
      : `${copy.turnRight} (${Math.round(Math.abs(harborDelta))}°)`;

  const roundedHeading = Math.round(normalizeDeg(headingDeg));
  const dialSizeClass = compact ? 'w-36 h-36' : 'w-44 h-44 sm:w-48 sm:h-48';

  return (
    <div
      data-testid="marine-compass"
      className={cn(
        'flex flex-col items-center gap-3 text-[var(--fg)] select-none',
        className
      )}
    >
      {/* Top Row: Title + Live/Demo Toggle */}
      <div className="w-full flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-4 h-4 text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-extrabold truncate">{copy.title}</span>
        </div>

        <button
          type="button"
          onClick={() => void handleToggleSensor()}
          aria-pressed={sensorActive}
          className={cn(
            'min-h-[34px] px-2.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0',
            sensorActive
              ? 'bg-[#0284C7] text-white border-sky-300/60'
              : 'bg-[rgba(6,20,42,0.6)] text-sky-100 border-sky-200/30 hover:border-sky-300/60 [.daylight-harbor_&]:bg-sky-50 [.daylight-harbor_&]:text-[#0C4A6E] [.daylight-harbor_&]:border-sky-700/30'
          )}
        >
          {sensorActive ? (
            <Radio className="w-3 h-3 animate-pulse shrink-0" aria-hidden="true" />
          ) : (
            <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
          )}
          <span>{sensorActive ? copy.sensorLive : copy.demoMode}</span>
        </button>
      </div>

      {/* Brass & Cyan Glowing Nautical Dial */}
      <div
        ref={dialRef}
        onPointerDown={(e) => {
          if (sensorActive) return;
          dragActiveRef.current = true;
          setDragging(true);
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateHeadingFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (!dragActiveRef.current || sensorActive) return;
          updateHeadingFromPointer(e);
        }}
        onPointerUp={() => {
          dragActiveRef.current = false;
          setDragging(false);
        }}
        onPointerCancel={() => {
          dragActiveRef.current = false;
          setDragging(false);
        }}
        aria-label={`${copy.title}: ${roundedHeading}°`}
        className={cn(
          'relative rounded-full flex items-center justify-center touch-none',
          dialSizeClass,
          !sensorActive && 'cursor-grab active:cursor-grabbing',
          beamWarning
            ? 'shadow-[0_0_28px_-4px_rgba(245,158,11,0.58)]'
            : 'shadow-[0_0_26px_-6px_rgba(56,189,248,0.45)]'
        )}
      >
        {/* Outer Antique Brass Bezel + Cyan Rim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-[#C8A464]/70 bg-[radial-gradient(circle_at_50%_40%,rgba(12,42,74,0.88)_0%,rgba(3,12,28,0.95)_78%)] [.daylight-harbor_&]:bg-[radial-gradient(circle_at_50%_40%,#F0F9FF_0%,#E0F2FE_80%)]"
        />

        {/* Rotating Compass Rose (Counter-rotates by heading) */}
        <div
          aria-hidden="true"
          style={{ transform: `rotate(${-headingDeg}deg)` }}
          className="absolute inset-1.5 rounded-full transition-transform duration-75 ease-out"
        >
          {/* Tick Ring SVG */}
          <svg viewBox="0 0 120 120" className="w-full h-full">
            {Array.from({ length: 24 }, (_, i) => {
              const deg = i * 15;
              const isMajor = i % 6 === 0;
              return (
                <line
                  key={deg}
                  x1="60"
                  y1={isMajor ? '5' : '8'}
                  x2="60"
                  y2={isMajor ? '15' : '12'}
                  stroke={isMajor ? '#38BDF8' : 'rgba(200,164,100,0.55)'}
                  strokeWidth={isMajor ? '2.2' : '1'}
                  transform={`rotate(${deg} 60 60)`}
                />
              );
            })}
            {/* Cardinal Labels */}
            <text x="60" y="25" textAnchor="middle" fill="#F87171" fontSize="9.5" fontWeight="800">
              {copy.cardinals[0]}
            </text>
            <text x="96" y="63" textAnchor="middle" fill="#E0F2FE" fontSize="8.5" fontWeight="700">
              {copy.cardinals[1]}
            </text>
            <text x="60" y="102" textAnchor="middle" fill="#E0F2FE" fontSize="8.5" fontWeight="700">
              {copy.cardinals[2]}
            </text>
            <text x="24" y="63" textAnchor="middle" fill="#E0F2FE" fontSize="8.5" fontWeight="700">
              {copy.cardinals[3]}
            </text>
          </svg>

          {/* Saved Harbor Return-to-Shore Arrow */}
          {harborBearing !== null && (
            <div
              style={{ transform: `rotate(${harborBearing}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-0.5 w-3 h-3 rounded-full bg-emerald-400 border border-white shadow-[0_0_10px_#34D399]" />
            </div>
          )}

          {/* Cached Wave Direction Marker (Cyan) */}
          {waveDir !== null && (
            <div
              style={{ transform: `rotate(${waveDir}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-3 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-cyan-300" />
            </div>
          )}

          {/* Cached Wind Direction Marker (Amber) */}
          {windDir !== null && (
            <div
              style={{ transform: `rotate(${windDir}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-1.5 w-2 h-2 rotate-45 bg-amber-400 border border-amber-100" />
            </div>
          )}
        </div>

        {/* Fixed Lubber Line at Top */}
        <div
          aria-hidden="true"
          className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[10px] border-l-transparent border-r-transparent border-t-[#38BDF8]"
        />

        {/* Center Heading Readout */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-[#F0F9FF] [.daylight-harbor_&]:text-[#0B1B2B] leading-none">
            {roundedHeading}°
          </span>
          {harborBearing !== null && (
            <span className="text-[10px] font-bold text-emerald-300 [.daylight-harbor_&]:text-[#15803D] mt-1 inline-flex items-center gap-0.5">
              <Anchor className="w-3 h-3" aria-hidden="true" />
              {Math.round(harborBearing)}°
            </span>
          )}
        </div>
      </div>

      {/* Accessible Slider for Drag/Demo Mode */}
      {!sensorActive && (
        <label className="w-full max-w-[200px] flex flex-col items-center gap-1">
          <span className="text-[10px] font-semibold text-[var(--muted)]">
            {dragging ? `${roundedHeading}°` : copy.dragHint}
          </span>
          <input
            type="range"
            min={0}
            max={359}
            value={roundedHeading}
            onChange={(e) => {
              const v = Number(e.target.value);
              headingRef.current = v;
              setHeadingDeg(v);
            }}
            aria-label={copy.dragHint}
            className="w-full accent-[#38BDF8] h-1.5 cursor-pointer"
          />
        </label>
      )}

      {/* Harbor Return-to-Shore Controls */}
      <div className="w-full flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={handleSaveHarbor}
          className="min-h-[38px] px-3 rounded-full bg-emerald-600/85 hover:bg-emerald-500 border border-emerald-300/50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Anchor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.saveHarbor}</span>
        </button>

        {harborBearing !== null && (
          <button
            type="button"
            onClick={handleClearHarbor}
            className="min-h-[38px] px-2.5 rounded-full bg-[rgba(6,20,42,0.6)] hover:bg-[rgba(12,32,64,0.8)] border border-sky-200/25 text-[var(--muted)] text-xs font-bold cursor-pointer [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:text-[#334155]"
          >
            {copy.clearHarbor}
          </button>
        )}
      </div>

      {/* Live Guidance / Beam-Sea Side-Wave Warning */}
      {harborGuidance && (
        <div className="w-full px-3 py-1.5 rounded-xl bg-emerald-950/65 border border-emerald-400/40 text-emerald-200 [.daylight-harbor_&]:bg-emerald-50 [.daylight-harbor_&]:text-[#14532D] text-[11px] font-bold flex items-center justify-between gap-2">
          <span>{harborGuidance}</span>
          <button
            type="button"
            onClick={() => void speakWithFallback(harborGuidance, lang)}
            aria-label={harborGuidance}
            className="p-1 rounded-full hover:bg-emerald-400/20 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      {beamWarning && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('WARNING');
            void speakWithFallback(copy.beamSpoken, lang);
          }}
          className="w-full px-3 py-2 rounded-xl bg-amber-950/80 border border-amber-400/65 text-amber-200 [.daylight-harbor_&]:bg-amber-100 [.daylight-harbor_&]:text-[#78350F] text-[11px] font-extrabold flex items-center justify-between gap-2 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 [.daylight-harbor_&]:text-[#B45309] shrink-0" aria-hidden="true" />
            <span>{copy.beamWarning}</span>
          </span>
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      )}

      {/* Cached Wave/Wind Direction Micro-Legend */}
      {(waveDir !== null || windDir !== null) && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-bold text-[var(--muted)]">
          {waveDir !== null && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-300" />
              {copy.waves}: {Math.round(waveDir)}°
            </span>
          )}
          {windDir !== null && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rotate-45 bg-amber-400" />
              {copy.wind}: {Math.round(windDir)}°
            </span>
          )}
        </div>
      )}

      {sensorNotice && (
        <div className="text-[11px] font-semibold text-amber-200 [.daylight-harbor_&]:text-[#78350F] text-center">
          {sensorNotice}
        </div>
      )}
    </div>
  );
}
