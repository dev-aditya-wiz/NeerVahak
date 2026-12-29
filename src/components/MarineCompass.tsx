/**
 * NeerVahak - Upgraded 100% Offline Marine Compass & Return-to-Shore Navigator
 * - Explicit Live Compass toggle (separate from Drag Demo) calling
 *   DeviceOrientationEvent.requestPermission() directly inside user click (iOS Safari)
 * - Reads webkitCompassHeading on iOS; AbsoluteOrientationSensor /
 *   deviceorientationabsolute + screen.orientation.angle on Android
 * - Automatic fallback to GPS Course-Over-Ground (watchPosition coords.heading + speed)
 * - Clear live status pill (Live Magnetometer / Live GPS Heading / Demo Drag Mode)
 *   plus figure-8 calibration hint when accuracy is low
 * - Rotating 360° degree bezel (15° ticks), localized N/NE/E/SE/S/SW/W/NW + 000° readout,
 *   fixed red/cyan lubber line, Save Harbor GPS + bearing + Haversine distance (km / nm),
 *   glowing green harbor pointer, Speak Direction in all 7 languages
 * - Sea-state Wave/Wind arrows + relative sea angle (Head Sea / Following Sea / Beam Sea)
 * - Expand button opening a full-screen Helm Compass modal
 */

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Compass,
  Anchor,
  Volume2,
  AlertTriangle,
  Radio,
  RotateCcw,
  Maximize2,
  X,
  Navigation,
  Waves,
  Wind,
} from 'lucide-react';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { triggerHaptic } from '../utils/accessibility';
import type { WeatherDisplayData } from '../utils/weather';
import { cn } from '../utils/cn';

export const HARBOR_BEARING_KEY = 'neervahak_harbor_bearing';
export const HARBOR_COORDS_KEY = 'neervahak_harbor_coords';

export type CompassSourceMode = 'demo' | 'magnetometer' | 'gps';
export type SeaAngleClass = 'head' | 'following' | 'beam' | 'quartering';

export interface SavedHarbor {
  bearingDeg: number;
  lat?: number;
  lon?: number;
  savedAt?: number;
}

interface CompassCopy {
  title: string;
  liveCompass: string;
  dragDemo: string;
  statusMagnetometer: string;
  statusGps: string;
  statusDemo: string;
  dragHint: string;
  calibrationHint: string;
  saveHarbor: string;
  clearHarbor: string;
  harborSaved: string;
  harborLabel: string;
  speakDirection: string;
  expand: string;
  closeModal: string;
  helmTitle: string;
  waves: string;
  wind: string;
  headSea: string;
  followingSea: string;
  quarteringSea: string;
  beamWarning: string;
  beamSpoken: string;
  turnLeft: string;
  turnRight: string;
  onCourse: string;
  sensorUnavailable: string;
  gpsWaiting: string;
  headingWord: string;
  speedWord: string;
  distanceWord: string;
  cardinals8: [string, string, string, string, string, string, string, string];
}

const COMPASS_COPY: Record<string, CompassCopy> = {
  en: {
    title: 'Marine Compass',
    liveCompass: 'Live Compass',
    dragDemo: 'Drag Demo',
    statusMagnetometer: 'Live Magnetometer',
    statusGps: 'Live GPS Heading',
    statusDemo: 'Demo Drag Mode',
    dragHint: 'Drag dial to test heading',
    calibrationHint: 'Move phone in a figure-8 to calibrate compass',
    saveHarbor: 'Save Harbor',
    clearHarbor: 'Clear',
    harborSaved: 'Harbor position saved',
    harborLabel: 'Harbor',
    speakDirection: 'Speak Direction',
    expand: 'Expand',
    closeModal: 'Close Helm Compass',
    helmTitle: 'Helm Compass',
    waves: 'Waves',
    wind: 'Wind',
    headSea: 'Head Sea',
    followingSea: 'Following Sea',
    quarteringSea: 'Quartering Sea',
    beamWarning: 'Beam Sea — Turn Bow Into Waves',
    beamSpoken: 'Warning! Beam sea hitting the side of your boat. Turn bow into the waves.',
    turnLeft: 'Steer left to harbor',
    turnRight: 'Steer right to harbor',
    onCourse: 'On course to harbor',
    sensorUnavailable: 'No compass sensor — move with GPS or use Drag Demo',
    gpsWaiting: 'Waiting for GPS movement…',
    headingWord: 'Heading',
    speedWord: 'Speed',
    distanceWord: 'Distance',
    cardinals8: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
  hi: {
    title: 'समुद्री कम्पास',
    liveCompass: 'लाइव कम्पास',
    dragDemo: 'ड्रैग डेमो',
    statusMagnetometer: 'लाइव मैग्नेटोमीटर',
    statusGps: 'लाइव GPS दिशा',
    statusDemo: 'डेमो ड्रैग मोड',
    dragHint: 'दिशा जाँचने के लिए डायल घुमाएँ',
    calibrationHint: 'कम्पास कैलिब्रेट करने के लिए फ़ोन को 8 के आकार में घुमाएँ',
    saveHarbor: 'बंदरगाह सहेजें',
    clearHarbor: 'हटाएँ',
    harborSaved: 'बंदरगाह स्थान सहेजा गया',
    harborLabel: 'बंदरगाह',
    speakDirection: 'दिशा सुनें',
    expand: 'बड़ा करें',
    closeModal: 'हेल्म कम्पास बंद करें',
    helmTitle: 'हेल्म कम्पास',
    waves: 'लहरें',
    wind: 'हवा',
    headSea: 'सामने की लहरें',
    followingSea: 'पीछे की लहरें',
    quarteringSea: 'तिरछी लहरें',
    beamWarning: 'बीम सी — नाव का अगला हिस्सा लहरों की ओर करें',
    beamSpoken: 'सावधान! लहरें नाव के किनारे से टकरा रही हैं। अगला हिस्सा लहरों की ओर करें।',
    turnLeft: 'बंदरगाह के लिए बाएँ मुड़ें',
    turnRight: 'बंदरगाह के लिए दाएँ मुड़ें',
    onCourse: 'बंदरगाह की सीध में',
    sensorUnavailable: 'कम्पास सेंसर नहीं मिला — GPS या ड्रैग डेमो उपयोग करें',
    gpsWaiting: 'GPS गति की प्रतीक्षा…',
    headingWord: 'दिशा',
    speedWord: 'गति',
    distanceWord: 'दूरी',
    cardinals8: ['उ', 'उपू', 'पू', 'दपू', 'द', 'दप', 'प', 'उप'],
  },
  ta: {
    title: 'கடல் திசைகாட்டி',
    liveCompass: 'நேரடி திசைகாட்டி',
    dragDemo: 'சுழற்றி பார்',
    statusMagnetometer: 'நேரடி காந்த சென்சார்',
    statusGps: 'நேரடி GPS திசை',
    statusDemo: 'டெமோ சுழற்று முறை',
    dragHint: 'திசையை மாற்ற சுழற்றவும்',
    calibrationHint: 'சீரமைக்க தொலைபேசியை 8 வடிவில் அசைக்கவும்',
    saveHarbor: 'துறைமுகம் சேமி',
    clearHarbor: 'அழி',
    harborSaved: 'துறைமுக இடம் சேமிக்கப்பட்டது',
    harborLabel: 'துறைமுகம்',
    speakDirection: 'திசை கேள்',
    expand: 'பெரிதாக்கு',
    closeModal: 'மூடு',
    helmTitle: 'பெரிய திசைகாட்டி',
    waves: 'அலைகள்',
    wind: 'காற்று',
    headSea: 'நேர் அலை',
    followingSea: 'பின் அலை',
    quarteringSea: 'சாய்வு அலை',
    beamWarning: 'பக்க அலை — படகு முனையை அலையை நோக்கி திருப்பு',
    beamSpoken: 'எச்சரிக்கை! பக்கவாட்டு அலைகள் படகில் மோதுகின்றன. முனையை அலையை நோக்கி திருப்பவும்.',
    turnLeft: 'துறைமுகத்திற்கு இடதுபுறம் திரும்பவும்',
    turnRight: 'துறைமுகத்திற்கு வலதுபுறம் திரும்பவும்',
    onCourse: 'துறைமுக திசையில்',
    sensorUnavailable: 'சென்சார் இல்லை — GPS அல்லது சுழற்று முறையைப் பயன்படுத்தவும்',
    gpsWaiting: 'GPS இயக்கத்திற்காக காத்திருக்கிறது…',
    headingWord: 'திசை',
    speedWord: 'வேகம்',
    distanceWord: 'தூரம்',
    cardinals8: ['வ', 'வகி', 'கி', 'தெகி', 'தெ', 'தெமே', 'மே', 'வமே'],
  },
  ml: {
    title: 'കടൽ കോമ്പസ്',
    liveCompass: 'ലൈവ് കോമ്പസ്',
    dragDemo: 'ഡ്രാഗ് ഡെമോ',
    statusMagnetometer: 'ലൈവ് മാഗ്നറ്റോമീറ്റർ',
    statusGps: 'ലൈവ് GPS ദിശ',
    statusDemo: 'ഡെമോ മോഡ്',
    dragHint: 'ദിശ മാറ്റാൻ കറക്കുക',
    calibrationHint: 'കാലിബ്രേറ്റ് ചെയ്യാൻ ഫോൺ 8 ആകൃതിയിൽ ചലിപ്പിക്കുക',
    saveHarbor: 'തുറമുഖം സേവ്',
    clearHarbor: 'മായ്ക്കുക',
    harborSaved: 'തുറമുഖം സേവ് ചെയ്തു',
    harborLabel: 'തുറമുഖം',
    speakDirection: 'ദിശ കേൾക്കുക',
    expand: 'വലുതാക്കുക',
    closeModal: 'അടയ്ക്കുക',
    helmTitle: 'ഹെൽം കോമ്പസ്',
    waves: 'തിരമാല',
    wind: 'കാറ്റ്',
    headSea: 'നേർ തിര',
    followingSea: 'പിൻ തിര',
    quarteringSea: 'ചെരിഞ്ഞ തിര',
    beamWarning: 'ബീം സീ — മുൻഭാഗം തിരയ്ക്ക് നേരെ തിരിക്കുക',
    beamSpoken: 'മുന്നറിയിപ്പ്! തിരകൾ വള്ളത്തിന്റെ വശത്ത് അടിക്കുന്നു. മുൻഭാഗം തിരയ്ക്ക് നേരെ തിരിക്കുക.',
    turnLeft: 'ഇടത്തേക്ക് തിരിയുക',
    turnRight: 'വലത്തേക്ക് തിരിയുക',
    onCourse: 'തുറമുഖത്തേക്ക് നേരെ',
    sensorUnavailable: 'സെൻസർ ലഭ്യമല്ല — GPS അല്ലെങ്കിൽ ഡ്രാഗ് ഡെമോ ഉപയോഗിക്കുക',
    gpsWaiting: 'GPS ചലനത്തിനായി കാത്തിരിക്കുന്നു…',
    headingWord: 'ദിശ',
    speedWord: 'വേഗത',
    distanceWord: 'ദൂരം',
    cardinals8: ['വ', 'വകി', 'കി', 'തെകി', 'തെ', 'തെപ', 'പ', 'വപ'],
  },
  gu: {
    title: 'દરિયાઈ હોકાયંત્ર',
    liveCompass: 'લાઇવ હોકાયંત્ર',
    dragDemo: 'ડ્રેગ ડેમો',
    statusMagnetometer: 'લાઇવ મેગ્નેટોમીટર',
    statusGps: 'લાઇવ GPS દિશા',
    statusDemo: 'ડેમો ડ્રેગ મોડ',
    dragHint: 'દિશા બદલવા ડાયલ ફેરવો',
    calibrationHint: 'કેલિબ્રેટ કરવા ફોનને 8 આકારમાં ફેરવો',
    saveHarbor: 'બંદર સાચવો',
    clearHarbor: 'દૂર કરો',
    harborSaved: 'બંદર સ્થાન સાચવાયું',
    harborLabel: 'બંદર',
    speakDirection: 'દિશા સાંભળો',
    expand: 'મોટું કરો',
    closeModal: 'બંધ કરો',
    helmTitle: 'હેલ્મ હોકાયંત્ર',
    waves: 'મોજાં',
    wind: 'પવન',
    headSea: 'સામેના મોજાં',
    followingSea: 'પાછળના મોજાં',
    quarteringSea: 'ત્રાંસા મોજાં',
    beamWarning: 'બીમ સી — હોડીનો આગલો ભાગ મોજાં તરફ રાખો',
    beamSpoken: 'ચેતવણી! મોજાં હોડીની બાજુએ અથડાઈ રહ્યાં છે. આગલો ભાગ મોજાં તરફ ફેરવો.',
    turnLeft: 'બંદર માટે ડાબે વળો',
    turnRight: 'બંદર માટે જમણે વળો',
    onCourse: 'બંદર તરફ સીધા',
    sensorUnavailable: 'સેન્સર નથી — GPS અથવા ડ્રેગ ડેમો વાપરો',
    gpsWaiting: 'GPS ગતિની રાહ…',
    headingWord: 'દિશા',
    speedWord: 'ઝડપ',
    distanceWord: 'અંતર',
    cardinals8: ['ઉ', 'ઉપૂ', 'પૂ', 'દપૂ', 'દ', 'દપ', 'પ', 'ઉપ'],
  },
  bn: {
    title: 'সামুদ্রিক কম্পাস',
    liveCompass: 'লাইভ কম্পাস',
    dragDemo: 'ড্র্যাগ ডেমো',
    statusMagnetometer: 'লাইভ ম্যাগনেটোমিটার',
    statusGps: 'লাইভ GPS দিক',
    statusDemo: 'ডেমো ড্র্যাগ মোড',
    dragHint: 'দিক বদলাতে ডায়াল ঘোরান',
    calibrationHint: 'ক্যালিব্রেট করতে ফোনটি ৮ আকারে ঘোরান',
    saveHarbor: 'বন্দর সংরক্ষণ',
    clearHarbor: 'মুছুন',
    harborSaved: 'বন্দর অবস্থান সংরক্ষিত',
    harborLabel: 'বন্দর',
    speakDirection: 'দিক শুনুন',
    expand: 'বড় করুন',
    closeModal: 'বন্ধ করুন',
    helmTitle: 'হেল্ম কম্পাস',
    waves: 'ঢেউ',
    wind: 'হাওয়া',
    headSea: 'সামনের ঢেউ',
    followingSea: 'পিছনের ঢেউ',
    quarteringSea: 'কোনাকুনি ঢেউ',
    beamWarning: 'বিম সি — নৌকার মুখ ঢেউয়ের দিকে ঘোরান',
    beamSpoken: 'সতর্কতা! ঢেউ নৌকার পাশে আঘাত করছে। নৌকার মুখ ঢেউয়ের দিকে ঘোরান।',
    turnLeft: 'বন্দরের জন্য বামে ঘুরুন',
    turnRight: 'বন্দরের জন্য ডানে ঘুরুন',
    onCourse: 'বন্দরের দিকে সোজা',
    sensorUnavailable: 'সেন্সর নেই — GPS বা ড্র্যাগ ডেমো ব্যবহার করুন',
    gpsWaiting: 'GPS গতির অপেক্ষায়…',
    headingWord: 'দিক',
    speedWord: 'গতি',
    distanceWord: 'দূরত্ব',
    cardinals8: ['উ', 'উপূ', 'পূ', 'দপূ', 'দ', 'দপ', 'প', 'উপ'],
  },
  or: {
    title: 'ସମୁଦ୍ର କମ୍ପାସ୍',
    liveCompass: 'ଲାଇଭ୍ କମ୍ପାସ୍',
    dragDemo: 'ଡ୍ରାଗ୍ ଡେମୋ',
    statusMagnetometer: 'ଲାଇଭ୍ ମ୍ୟାଗ୍ନେଟୋମିଟର',
    statusGps: 'ଲାଇଭ୍ GPS ଦିଗ',
    statusDemo: 'ଡେମୋ ଡ୍ରାଗ୍ ମୋଡ୍',
    dragHint: 'ଦିଗ ବଦଳାଇବାକୁ ଘୁରାନ୍ତୁ',
    calibrationHint: 'କ୍ୟାଲିବ୍ରେଟ୍ କରିବାକୁ ଫୋନ୍‌କୁ ୮ ଆକାରରେ ବୁଲାନ୍ତୁ',
    saveHarbor: 'ବନ୍ଦର ସଞ୍ଚୟ',
    clearHarbor: 'ଲିଭାନ୍ତୁ',
    harborSaved: 'ବନ୍ଦର ସ୍ଥାନ ସଞ୍ଚୟ ହେଲା',
    harborLabel: 'ବନ୍ଦର',
    speakDirection: 'ଦିଗ ଶୁଣନ୍ତୁ',
    expand: 'ବଡ଼ କରନ୍ତୁ',
    closeModal: 'ବନ୍ଦ କରନ୍ତୁ',
    helmTitle: 'ହେଲ୍ମ କମ୍ପାସ୍',
    waves: 'ଢେଉ',
    wind: 'ପବନ',
    headSea: 'ଆଗ ଢେଉ',
    followingSea: 'ପଛ ଢେଉ',
    quarteringSea: 'ତେରଛା ଢେଉ',
    beamWarning: 'ବିମ୍ ସି — ଡଙ୍ଗାର ଆଗ ଢେଉ ଆଡ଼କୁ ବୁଲାନ୍ତୁ',
    beamSpoken: 'ସତର୍କତା! ପାର୍ଶ୍ୱ ଢେଉ ଡଙ୍ଗାରେ ମାଡ଼ ହେଉଛି। ଡଙ୍ଗାର ଆଗ ଢେଉ ଆଡ଼କୁ ବୁଲାନ୍ତୁ।',
    turnLeft: 'ବନ୍ଦର ପାଇଁ ବାମକୁ ବୁଲନ୍ତୁ',
    turnRight: 'ବନ୍ଦର ପାଇଁ ଡାହାଣକୁ ବୁଲନ୍ତୁ',
    onCourse: 'ବନ୍ଦର ଆଡ଼କୁ ସିଧା',
    sensorUnavailable: 'ସେନ୍ସର ନାହିଁ — GPS କିମ୍ବା ଡ୍ରାଗ୍ ଡେମୋ ବ୍ୟବହାର କରନ୍ତୁ',
    gpsWaiting: 'GPS ଗତିକୁ ଅପେକ୍ଷା…',
    headingWord: 'ଦିଗ',
    speedWord: 'ବେଗ',
    distanceWord: 'ଦୂରତା',
    cardinals8: ['ଉ', 'ଉପୂ', 'ପୂ', 'ଦପୂ', 'ଦ', 'ଦପ', 'ପ', 'ଉପ'],
  },
};

export function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function formatHeading3(deg: number): string {
  return `${String(Math.round(normalizeDeg(deg)) % 360).padStart(3, '0')}°`;
}

export function getCardinalIndex(deg: number): number {
  return Math.round(normalizeDeg(deg) / 45) % 8;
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

/** Classify relative wave/swell direction angle into nautical sea-state zones */
export function classifySeaAngle(headingDeg: number, waveDirectionDeg: number): SeaAngleClass {
  const rel = Math.abs(computeRelativeAngle(headingDeg, waveDirectionDeg));
  if (rel >= 70 && rel <= 110) return 'beam';
  if (rel < 45) return 'head';
  if (rel > 135) return 'following';
  return 'quartering';
}

/** Great-circle Haversine distance in kilometers */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) *
      Math.cos(lat2 * toRad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Initial true bearing in degrees [0, 360) from point 1 to point 2 */
export function computeInitialBearingDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = Math.PI / 180;
  const φ1 = lat1 * toRad;
  const φ2 = lat2 * toRad;
  const Δλ = (lon2 - lon1) * toRad;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return normalizeDeg((Math.atan2(y, x) * 180) / Math.PI);
}

function readSavedHarbor(): SavedHarbor | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const rawCoords = localStorage.getItem(HARBOR_COORDS_KEY);
    if (rawCoords) {
      const parsed = JSON.parse(rawCoords) as Partial<SavedHarbor>;
      if (typeof parsed.bearingDeg === 'number' && Number.isFinite(parsed.bearingDeg)) {
        return {
          bearingDeg: normalizeDeg(parsed.bearingDeg),
          lat: typeof parsed.lat === 'number' && Number.isFinite(parsed.lat) ? parsed.lat : undefined,
          lon: typeof parsed.lon === 'number' && Number.isFinite(parsed.lon) ? parsed.lon : undefined,
          savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : undefined,
        };
      }
    }
    const rawBearing = localStorage.getItem(HARBOR_BEARING_KEY);
    if (rawBearing !== null) {
      const val = Number(rawBearing);
      if (Number.isFinite(val)) {
        return { bearingDeg: normalizeDeg(val) };
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface PermissionableOrientation extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

interface OrientationCtor {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface AbsoluteSensorLike {
  quaternion?: [number, number, number, number];
  start: () => void;
  stop: () => void;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
}

interface GpsFix {
  lat: number;
  lon: number;
  speedKts: number;
  headingDeg: number | null;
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
  const [liveRequested, setLiveRequested] = useState(false);
  const [sourceMode, setSourceMode] = useState<CompassSourceMode>('demo');
  const [lowAccuracy, setLowAccuracy] = useState(false);
  const [sensorNotice, setSensorNotice] = useState<string | null>(null);
  const [harbor, setHarbor] = useState<SavedHarbor | null>(() => readSavedHarbor());
  const [gpsFix, setGpsFix] = useState<GpsFix | null>(null);
  const [dragging, setDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const headingRef = useRef(0);
  const sawMagnetometerRef = useRef(false);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const modalDialRef = useRef<HTMLDivElement | null>(null);
  const dragActiveRef = useRef(false);

  const getScreenOffset = useCallback(() => {
    if (typeof window === 'undefined') return 0;
    const angle =
      window.screen?.orientation?.angle ??
      (window as unknown as { orientation?: number }).orientation ??
      0;
    return Number.isFinite(angle) ? Number(angle) : 0;
  }, []);

  const applySmoothedHeading = useCallback((rawHeading: number, nextMode: CompassSourceMode) => {
    const smoothed = smoothHeadingCircular(headingRef.current, rawHeading, 0.22);
    headingRef.current = smoothed;
    setHeadingDeg(smoothed);
    setSourceMode(nextMode);
  }, []);

  // Magnetometer / Orientation sensors + GPS Course-Over-Ground fallback
  useEffect(() => {
    if (!liveRequested || typeof window === 'undefined') {
      sawMagnetometerRef.current = false;
      return;
    }

    sawMagnetometerRef.current = false;
    let sawAbsolute = false;
    let absSensor: AbsoluteSensorLike | null = null;
    let watchId: number | null = null;

    // 1. Try W3C AbsoluteOrientationSensor (Android Chrome)
    const SensorCtor = (
      window as unknown as {
        AbsoluteOrientationSensor?: new (opts: { frequency: number; referenceFrame?: string }) => AbsoluteSensorLike;
      }
    ).AbsoluteOrientationSensor;

    const onAbsSensorReading = () => {
      const q = absSensor?.quaternion;
      if (!q || q.length < 4) return;
      const [x, y, z, w] = q;
      const yawRad = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));
      const yawDeg = normalizeDeg((-yawRad * 180) / Math.PI + getScreenOffset());
      sawAbsolute = true;
      sawMagnetometerRef.current = true;
      setLowAccuracy(false);
      setSensorNotice(null);
      applySmoothedHeading(yawDeg, 'magnetometer');
    };

    if (typeof SensorCtor === 'function') {
      try {
        absSensor = new SensorCtor({ frequency: 15, referenceFrame: 'device' });
        absSensor.addEventListener('reading', onAbsSensorReading);
        absSensor.start();
      } catch {
        absSensor = null;
      }
    }

    // 2. deviceorientationabsolute (Android Chrome fallback)
    const onAbsolute = (ev: Event) => {
      if (absSensor && sawAbsolute) return;
      const e = ev as PermissionableOrientation;
      if (typeof e.alpha !== 'number' || !Number.isFinite(e.alpha)) return;
      sawAbsolute = true;
      sawMagnetometerRef.current = true;
      setSensorNotice(null);
      setLowAccuracy(false);
      applySmoothedHeading(normalizeDeg(360 - e.alpha + getScreenOffset()), 'magnetometer');
    };

    // 3. deviceorientation (iOS Safari webkitCompassHeading or absolute alpha)
    const onStandard = (ev: Event) => {
      if (sawAbsolute) return;
      const e = ev as PermissionableOrientation;
      if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
        sawMagnetometerRef.current = true;
        setSensorNotice(null);
        const acc = e.webkitCompassAccuracy;
        setLowAccuracy(typeof acc === 'number' && Number.isFinite(acc) && acc > 25);
        applySmoothedHeading(
          normalizeDeg(e.webkitCompassHeading + getScreenOffset()),
          'magnetometer'
        );
      } else if (e.absolute && typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
        sawMagnetometerRef.current = true;
        setSensorNotice(null);
        setLowAccuracy(false);
        applySmoothedHeading(normalizeDeg(360 - e.alpha + getScreenOffset()), 'magnetometer');
      }
    };

    window.addEventListener('deviceorientationabsolute', onAbsolute, true);
    window.addEventListener('deviceorientation', onStandard, true);

    // 4. GPS watchPosition: tracks live position for Harbor Return + Course-Over-Ground fallback
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      try {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            const speedMs = typeof pos.coords.speed === 'number' && pos.coords.speed > 0 ? pos.coords.speed : 0;
            const speedKts = speedMs * 1.94384;
            const cog =
              typeof pos.coords.heading === 'number' &&
              Number.isFinite(pos.coords.heading) &&
              speedMs >= 0.5
                ? normalizeDeg(pos.coords.heading)
                : null;

            setGpsFix({ lat, lon, speedKts, headingDeg: cog });

            if (!sawMagnetometerRef.current && cog !== null) {
              setSensorNotice(null);
              applySmoothedHeading(cog, 'gps');
            } else if (!sawMagnetometerRef.current) {
              setSensorNotice(copy.gpsWaiting);
            }
          },
          () => {
            if (!sawMagnetometerRef.current) {
              setSensorNotice(copy.sensorUnavailable);
            }
          },
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
        );
      } catch {
        // Ignore geolocation errors
      }
    }

    const fallbackTimer = window.setTimeout(() => {
      if (!sawMagnetometerRef.current) {
        setSensorNotice(copy.sensorUnavailable);
      }
    }, 2500);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
      window.removeEventListener('deviceorientation', onStandard, true);
      if (absSensor) {
        try {
          absSensor.removeEventListener('reading', onAbsSensorReading);
          absSensor.stop();
        } catch {
          // Ignore stop errors
        }
      }
      if (watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [liveRequested, getScreenOffset, applySmoothedHeading, copy.gpsWaiting, copy.sensorUnavailable]);

  // Close expanded helm modal on Escape
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  // Explicit user-gesture Live Compass button (invokes iOS Safari requestPermission directly)
  const handleStartLiveCompass = async () => {
    triggerHaptic('TAP');
    setSensorNotice(null);
    setLowAccuracy(false);

    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      const ctor = window.DeviceOrientationEvent as unknown as OrientationCtor;
      if (typeof ctor.requestPermission === 'function') {
        try {
          const res = await ctor.requestPermission();
          if (res !== 'granted') {
            // Still enable live GPS fallback if user denied orientation
            setSensorNotice(copy.sensorUnavailable);
          }
        } catch {
          setSensorNotice(copy.sensorUnavailable);
        }
      }
    }
    setLiveRequested(true);
  };

  const handleSwitchDemoMode = () => {
    triggerHaptic('TAP');
    setLiveRequested(false);
    setSourceMode('demo');
    setLowAccuracy(false);
    setSensorNotice(null);
  };

  const updateHeadingFromPointer = (
    e: PointerEvent<HTMLDivElement>,
    el: HTMLDivElement | null
  ) => {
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
    const saveRecord = (lat?: number, lon?: number) => {
      const next: SavedHarbor = { bearingDeg: rounded, lat, lon, savedAt: Date.now() };
      setHarbor(next);
      try {
        localStorage.setItem(HARBOR_BEARING_KEY, String(rounded));
        localStorage.setItem(HARBOR_COORDS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      void speakWithFallback(`${copy.harborSaved}. ${formatHeading3(rounded)}.`, lang);
    };

    if (gpsFix) {
      saveRecord(gpsFix.lat, gpsFix.lon);
      return;
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => saveRecord(pos.coords.latitude, pos.coords.longitude),
        () => saveRecord(),
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
      );
    } else {
      saveRecord();
    }
  };

  const handleClearHarbor = () => {
    triggerHaptic('TAP');
    setHarbor(null);
    try {
      localStorage.removeItem(HARBOR_BEARING_KEY);
      localStorage.removeItem(HARBOR_COORDS_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Compute live return-to-harbor bearing & distance when both GPS fix & harbor coords exist
  const harborDistanceKm =
    gpsFix && harbor?.lat !== undefined && harbor?.lon !== undefined
      ? haversineDistanceKm(gpsFix.lat, gpsFix.lon, harbor.lat, harbor.lon)
      : null;
  const harborDistanceNm = harborDistanceKm !== null ? harborDistanceKm / 1.852 : null;

  const activeHarborBearing =
    gpsFix && harbor?.lat !== undefined && harbor?.lon !== undefined && (harborDistanceKm ?? 0) > 0.015
      ? computeInitialBearingDeg(gpsFix.lat, gpsFix.lon, harbor.lat, harbor.lon)
      : harbor?.bearingDeg ?? null;

  const harborDelta =
    activeHarborBearing !== null ? computeRelativeAngle(headingDeg, activeHarborBearing) : null;
  const harborGuidance =
    harborDelta === null
      ? null
      : Math.abs(harborDelta) <= 15
      ? copy.onCourse
      : harborDelta < 0
      ? `${copy.turnLeft} (${Math.round(Math.abs(harborDelta))}°)`
      : `${copy.turnRight} (${Math.round(Math.abs(harborDelta))}°)`;

  // Sea-state relative direction vector
  const waveDir = weather?.waveDirectionDeg ?? null;
  const windDir = weather?.windDirectionDeg ?? null;
  const seaRefDir = waveDir ?? windDir;
  const seaClass: SeaAngleClass | null =
    seaRefDir !== null ? classifySeaAngle(headingDeg, seaRefDir) : null;
  const beamWarning = seaClass === 'beam';

  const seaStatusLabel =
    seaClass === 'beam'
      ? copy.beamWarning
      : seaClass === 'head'
      ? copy.headSea
      : seaClass === 'following'
      ? copy.followingSea
      : seaClass === 'quartering'
      ? copy.quarteringSea
      : null;

  const roundedHeading = Math.round(normalizeDeg(headingDeg)) % 360;
  const heading3 = formatHeading3(roundedHeading);
  const cardinalLabel = copy.cardinals8[getCardinalIndex(roundedHeading)];

  const statusPillLabel =
    sourceMode === 'magnetometer'
      ? copy.statusMagnetometer
      : sourceMode === 'gps'
      ? copy.statusGps
      : copy.statusDemo;

  const handleSpeakDirection = () => {
    triggerHaptic('TAP');
    const parts: string[] = [`${copy.headingWord} ${heading3} ${cardinalLabel}.`];
    if (harborGuidance) parts.push(`${harborGuidance}.`);
    if (harborDistanceKm !== null && harborDistanceNm !== null) {
      parts.push(
        `${copy.distanceWord} ${harborDistanceKm.toFixed(2)} km (${harborDistanceNm.toFixed(2)} nm).`
      );
    }
    if (beamWarning) parts.push(copy.beamSpoken);
    void speakWithFallback(parts.join(' '), lang);
  };

  const renderDial = (large: boolean) => {
    const refObj = large ? modalDialRef : dialRef;
    const sizeClass = large
      ? 'w-72 h-72 sm:w-80 sm:h-80'
      : compact
      ? 'w-40 h-40'
      : 'w-44 h-44 sm:w-48 sm:h-48';

    return (
      <div
        ref={refObj}
        onPointerDown={(e) => {
          if (sourceMode !== 'demo' && liveRequested) return;
          dragActiveRef.current = true;
          setDragging(true);
          e.currentTarget.setPointerCapture?.(e.pointerId);
          updateHeadingFromPointer(e, refObj.current);
        }}
        onPointerMove={(e) => {
          if (!dragActiveRef.current || (sourceMode !== 'demo' && liveRequested)) return;
          updateHeadingFromPointer(e, refObj.current);
        }}
        onPointerUp={() => {
          dragActiveRef.current = false;
          setDragging(false);
        }}
        onPointerCancel={() => {
          dragActiveRef.current = false;
          setDragging(false);
        }}
        aria-label={`${copy.title}: ${heading3} ${cardinalLabel}`}
        className={cn(
          'relative rounded-full flex items-center justify-center touch-none shrink-0',
          sizeClass,
          (!liveRequested || sourceMode === 'demo') && 'cursor-grab active:cursor-grabbing',
          beamWarning
            ? 'shadow-[0_0_28px_-4px_rgba(245,158,11,0.58)]'
            : 'shadow-[0_10px_28px_-10px_rgba(2,132,199,0.32)] dark:shadow-[0_0_26px_-6px_rgba(56,189,248,0.45)]'
        )}
      >
        {/* Outer Bezel: Porcelain/Navy in Daylight Harbor, Brass/Midnight Sapphire in Abyssal Night */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-[#0284C7]/45 bg-[radial-gradient(circle_at_50%_38%,#FFFFFF_0%,#E0F2FE_85%)] dark:border-[#C8A464]/75 dark:bg-[radial-gradient(circle_at_50%_40%,rgba(12,42,74,0.92)_0%,rgba(3,12,28,0.98)_78%)]"
        />

        {/* Rotating 360° Compass Rose (15° ticks + N/NE/E/SE/S/SW/W/NW) */}
        <div
          aria-hidden="true"
          style={{ transform: `rotate(${-headingDeg}deg)` }}
          className="absolute inset-1.5 rounded-full transition-transform duration-75 ease-out"
        >
          <svg viewBox="0 0 120 120" className="w-full h-full">
            {Array.from({ length: 24 }, (_, i) => {
              const deg = i * 15;
              const isCardinal = i % 6 === 0;
              const isInter = !isCardinal && i % 3 === 0;
              return (
                <line
                  key={deg}
                  x1="60"
                  y1={isCardinal ? '4' : isInter ? '6' : '8'}
                  x2="60"
                  y2={isCardinal ? '14' : isInter ? '12' : '11'}
                  className={
                    isCardinal
                      ? 'stroke-[#0284C7] dark:stroke-[#38BDF8]'
                      : isInter
                      ? 'stroke-slate-500 dark:stroke-[#C8A464]/90'
                      : 'stroke-slate-400/70 dark:stroke-[#C8A464]/45'
                  }
                  strokeWidth={isCardinal ? '2.2' : isInter ? '1.5' : '0.9'}
                  transform={`rotate(${deg} 60 60)`}
                />
              );
            })}
            {/* Cardinal Labels */}
            <text x="60" y="24" textAnchor="middle" fill="#DC2626" fontSize="9.5" fontWeight="800">
              {copy.cardinals8[0]}
            </text>
            <text
              x="98"
              y="63"
              textAnchor="middle"
              className="fill-[#0B1B2B] dark:fill-[#E0F2FE]"
              fontSize="8.5"
              fontWeight="800"
            >
              {copy.cardinals8[2]}
            </text>
            <text
              x="60"
              y="102"
              textAnchor="middle"
              className="fill-[#0B1B2B] dark:fill-[#E0F2FE]"
              fontSize="8.5"
              fontWeight="800"
            >
              {copy.cardinals8[4]}
            </text>
            <text
              x="22"
              y="63"
              textAnchor="middle"
              className="fill-[#0B1B2B] dark:fill-[#E0F2FE]"
              fontSize="8.5"
              fontWeight="800"
            >
              {copy.cardinals8[6]}
            </text>
            {/* Intercardinal Labels */}
            <text
              x="85"
              y="35"
              textAnchor="middle"
              className="fill-slate-600 dark:fill-sky-200/80"
              fontSize="5.8"
              fontWeight="700"
            >
              {copy.cardinals8[1]}
            </text>
            <text
              x="85"
              y="88"
              textAnchor="middle"
              className="fill-slate-600 dark:fill-sky-200/80"
              fontSize="5.8"
              fontWeight="700"
            >
              {copy.cardinals8[3]}
            </text>
            <text
              x="35"
              y="88"
              textAnchor="middle"
              className="fill-slate-600 dark:fill-sky-200/80"
              fontSize="5.8"
              fontWeight="700"
            >
              {copy.cardinals8[5]}
            </text>
            <text
              x="35"
              y="35"
              textAnchor="middle"
              className="fill-slate-600 dark:fill-sky-200/80"
              fontSize="5.8"
              fontWeight="700"
            >
              {copy.cardinals8[7]}
            </text>
          </svg>

          {/* Glowing Green Harbor Return-to-Shore Pointer */}
          {activeHarborBearing !== null && (
            <div
              style={{ transform: `rotate(${activeHarborBearing}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-[0_0_12px_#22C55E]" />
            </div>
          )}

          {/* Wave Direction Arrow (Cyan) */}
          {waveDir !== null && (
            <div
              style={{ transform: `rotate(${waveDir}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-2.5 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-cyan-500 dark:border-b-cyan-300" />
            </div>
          )}

          {/* Wind Direction Diamond (Amber) */}
          {windDir !== null && (
            <div
              style={{ transform: `rotate(${windDir}deg)` }}
              className="absolute inset-0 flex items-start justify-center"
            >
              <span className="mt-1.5 w-2.5 h-2.5 rotate-45 bg-amber-500 border border-white dark:bg-amber-400" />
            </div>
          )}
        </div>

        {/* Fixed Top Lubber Line (High-Contrast Red/Cyan) */}
        <div
          aria-hidden="true"
          className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[7px] border-r-[7px] border-t-[12px] border-l-transparent border-r-transparent border-t-[#DC2626] dark:border-t-[#38BDF8] drop-shadow"
        />

        {/* Center Heading Readout (3-digit tabular + cardinal/intercardinal) */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center pointer-events-none">
          <span
            className={cn(
              'font-mono font-extrabold tabular-nums text-[#0B1B2B] dark:text-[#F0F9FF] leading-none',
              large ? 'text-5xl' : 'text-2xl sm:text-3xl'
            )}
          >
            {heading3}
          </span>
          <span
            className={cn(
              'font-extrabold tracking-wider text-[#0284C7] dark:text-[#38BDF8] mt-1',
              large ? 'text-base' : 'text-xs'
            )}
          >
            {cardinalLabel}
          </span>
          {activeHarborBearing !== null && (
            <span className="text-[10px] font-bold text-[#15803D] dark:text-emerald-300 mt-0.5 inline-flex items-center gap-0.5 tabular-nums">
              <Anchor className="w-3 h-3" aria-hidden="true" />
              {formatHeading3(activeHarborBearing)}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderControls = (large: boolean) => (
    <div className="w-full flex flex-col items-center gap-2">
      {/* Live Compass vs Drag Demo Toggle Buttons */}
      <div className="w-full flex items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => void handleStartLiveCompass()}
          aria-pressed={liveRequested}
          data-testid={large ? 'helm-live-btn' : 'compass-live-btn'}
          className={cn(
            'min-h-[36px] flex-1 px-2.5 rounded-full text-[11px] font-extrabold border inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap',
            liveRequested
              ? 'bg-[#0284C7] text-white border-sky-300/70 shadow-[0_0_16px_-4px_rgba(56,189,248,0.55)]'
              : 'bg-sky-50 hover:bg-sky-100 text-[#0C4A6E] border-[#0284C7]/35 dark:bg-[#082447]/80 dark:hover:bg-[#0C315E] dark:text-sky-100 dark:border-sky-300/35'
          )}
        >
          <Radio className={cn('w-3.5 h-3.5 shrink-0', liveRequested && 'animate-pulse')} aria-hidden="true" />
          <span>{copy.liveCompass}</span>
        </button>

        <button
          type="button"
          onClick={handleSwitchDemoMode}
          aria-pressed={!liveRequested}
          data-testid={large ? 'helm-demo-btn' : 'compass-demo-btn'}
          className={cn(
            'min-h-[36px] px-2.5 rounded-full text-[11px] font-bold border inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap',
            !liveRequested
              ? 'bg-slate-800 text-white border-slate-700 dark:bg-sky-300/20 dark:text-sky-100 dark:border-sky-300/50'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 dark:bg-[#041226]/75 dark:text-slate-200 dark:border-sky-200/25'
          )}
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.dragDemo}</span>
        </button>
      </div>

      {/* Live Status Pill */}
      <div
        data-testid={large ? 'helm-status-pill' : 'compass-status-pill'}
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border',
          sourceMode === 'magnetometer'
            ? 'bg-sky-100 text-[#0C4A6E] border-[#0284C7]/40 dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-300/45'
            : sourceMode === 'gps'
            ? 'bg-emerald-100 text-[#14532D] border-emerald-600/40 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/45'
            : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800/70 dark:text-slate-200 dark:border-slate-600'
        )}
      >
        {sourceMode === 'gps' ? (
          <Navigation className="w-3 h-3 shrink-0" aria-hidden="true" />
        ) : sourceMode === 'magnetometer' ? (
          <Radio className="w-3 h-3 animate-pulse shrink-0" aria-hidden="true" />
        ) : (
          <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />
        )}
        <span>{statusPillLabel}</span>
        {gpsFix && gpsFix.speedKts > 0.2 && (
          <span className="font-mono tabular-nums opacity-85">
            · {gpsFix.speedKts.toFixed(1)} kt
          </span>
        )}
      </div>

      {/* Accessible Slider in Demo Drag Mode */}
      {(!liveRequested || sourceMode === 'demo') && (
        <label className="w-full max-w-[220px] flex flex-col items-center gap-0.5">
          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            {dragging ? `${heading3} ${cardinalLabel}` : copy.dragHint}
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
            className="w-full accent-[#0284C7] dark:accent-[#38BDF8] h-1.5 cursor-pointer"
          />
        </label>
      )}

      {/* Save Harbor + Speak Direction Actions */}
      <div className="w-full flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={handleSaveHarbor}
          className="min-h-[36px] px-3 rounded-full bg-[#15803D] hover:bg-[#166534] border border-emerald-400/50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Anchor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.saveHarbor}</span>
        </button>

        <button
          type="button"
          onClick={handleSpeakDirection}
          className="min-h-[36px] px-3 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] border border-[#0284C7]/40 text-[#0C4A6E] dark:bg-[#082B4A] dark:hover:bg-[#0D3A61] dark:border-sky-300/35 dark:text-sky-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.speakDirection}</span>
        </button>

        {harbor && (
          <button
            type="button"
            onClick={handleClearHarbor}
            className="min-h-[36px] px-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 dark:bg-[#041226]/75 dark:hover:bg-[#0B203B] dark:border-sky-200/25 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            {copy.clearHarbor}
          </button>
        )}
      </div>

      {/* Saved Harbor Bearing + Live Distance (km / nm) */}
      {harborGuidance && (
        <div className="w-full px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-600/35 text-[#14532D] dark:bg-emerald-950/65 dark:border-emerald-400/40 dark:text-emerald-200 text-[11px] font-bold flex flex-wrap items-center justify-between gap-1.5 tabular-nums">
          <span>{harborGuidance}</span>
          {harborDistanceKm !== null && harborDistanceNm !== null && (
            <span className="font-mono font-extrabold">
              {harborDistanceKm.toFixed(2)} km ({harborDistanceNm.toFixed(2)} nm)
            </span>
          )}
        </div>
      )}

      {/* Sea-State Relative Angle & Beam-Sea Alert */}
      {seaStatusLabel && (
        beamWarning ? (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('WARNING');
              void speakWithFallback(copy.beamSpoken, lang);
            }}
            className="w-full px-3 py-2 rounded-xl bg-amber-100 border border-[#B45309] text-[#78350F] dark:bg-amber-950/80 dark:border-amber-400/65 dark:text-amber-200 text-[11px] font-extrabold flex items-center justify-between gap-2 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 text-left">
              <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>{seaStatusLabel}</span>
            </span>
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        ) : (
          <div className="w-full px-3 py-1.5 rounded-xl bg-sky-50 border border-[#0284C7]/25 text-[#0C4A6E] dark:bg-[#082447]/65 dark:border-sky-300/25 dark:text-sky-200 text-[11px] font-bold text-center">
            {seaStatusLabel}
          </div>
        )
      )}

      {/* Wave / Wind Legend */}
      {(waveDir !== null || windDir !== null) && (
        <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
          {waveDir !== null && (
            <span className="inline-flex items-center gap-1">
              <Waves className="w-3 h-3 text-cyan-600 dark:text-cyan-300 shrink-0" aria-hidden="true" />
              {copy.waves}: {Math.round(waveDir)}°
            </span>
          )}
          {windDir !== null && (
            <span className="inline-flex items-center gap-1">
              <Wind className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              {copy.wind}: {Math.round(windDir)}°
            </span>
          )}
        </div>
      )}

      {/* Figure-8 Calibration Hint or Sensor Notice */}
      {lowAccuracy && (
        <div className="w-full px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-500/40 text-[#78350F] dark:bg-amber-950/60 dark:border-amber-400/40 dark:text-amber-200 text-[11px] font-semibold text-center">
          {copy.calibrationHint}
        </div>
      )}

      {sensorNotice && (
        <div className="text-[11px] font-semibold text-[#78350F] dark:text-amber-200 text-center">
          {sensorNotice}
        </div>
      )}
    </div>
  );

  return (
    <>
      <div
        data-testid="marine-compass"
        className={cn(
          'flex flex-col items-center gap-2.5 text-[var(--fg)] select-none',
          className
        )}
      >
        {/* Top Row: Title + Expand Helm Modal Button */}
        <div className="w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Compass className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-sky-100 truncate">
              {copy.title}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('TAP');
              setExpanded(true);
            }}
            data-testid="compass-expand-btn"
            aria-label={copy.expand}
            className="min-h-[32px] px-2.5 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-sky-50 border border-slate-300 text-slate-800 dark:bg-[#082447]/80 dark:hover:bg-[#0D325E] dark:border-sky-300/30 dark:text-sky-100 inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
          >
            <Maximize2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{copy.expand}</span>
          </button>
        </div>

        {/* Dial */}
        {renderDial(false)}

        {/* Controls & Status */}
        {renderControls(false)}
      </div>

      {/* Full-Screen Helm Compass Modal */}
      {expanded &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.helmTitle}
            data-testid="helm-compass-modal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 dark:bg-[#01050D]/85 backdrop-blur-md"
            onClick={() => setExpanded(false)}
          >
            <div
              className="w-full max-w-md max-h-[94vh] overflow-y-auto rounded-3xl border border-slate-300 bg-white/95 dark:border-sky-300/35 dark:bg-[linear-gradient(155deg,rgba(8,28,56,0.96)_0%,rgba(2,10,24,0.98)_100%)] p-5 sm:p-6 shadow-2xl flex flex-col items-center gap-4 text-[var(--fg)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-sky-200/15">
                <div className="flex items-center gap-2">
                  <Compass className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <h2 className="text-lg font-extrabold m-0 text-slate-900 dark:text-sky-100">
                    {copy.helmTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label={copy.closeModal}
                  className="min-h-[42px] min-w-[42px] rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 dark:bg-[#0B203B] dark:hover:bg-[#132E52] dark:border-sky-300/30 dark:text-sky-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {renderDial(true)}
              {renderControls(true)}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
