/**
 * NeerVahak - "Neer" Hybrid Offline-First AI Assistant, Camera Lens & Weight Quiz
 * Fully localized across all 7 coastal languages (en, hi, ta, ml, gu, bn, or).
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  X,
  Send,
  Camera,
  Scale,
  Volume2,
  Upload,
  CheckCircle2,
  Wifi,
  WifiOff,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { BoatSpec, LoadState, PhysicsResult } from '../engine/types';
import type { WeatherDisplayData } from '../utils/weather';
import type { GeoCoords, PermissionsSnapshot } from '../utils/permissions';
import {
  analyzeLensPhoto,
  askNeer,
  buildLoadStateFromBreakdown,
  calculateQuickWeight,
  canUseGeminiOnline,
  compressImageToJpeg,
  type CatchLevel,
  type GearLevel,
  type IceLevel,
  type LensEstimateResult,
  type NeerTab,
  type WeightBuild,
} from '../utils/neerAI';
import { loadLastLensPhotoOffline, saveLensPhotoOffline } from '../utils/neerDB';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { t } from '../i18n/translations';
import { PermissionsSetupCard } from './PermissionsSetupCard';

export interface NeerAssistantProps {
  currentLanguage: string;
  boat: BoatSpec;
  load: LoadState;
  physics: PhysicsResult | null;
  weather: WeatherDisplayData | null;
  permissions: PermissionsSnapshot;
  onPermissionsChange: (next: PermissionsSnapshot) => void;
  onLocationGranted?: (coords: GeoCoords) => void;
  onApplyLoad: (nextLoad: LoadState) => void;
  onNavigateToCheck: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'neer';
  text: string;
  source?: 'gemini' | 'offline';
  suggestedTab?: NeerTab;
}

export function NeerAssistant({
  currentLanguage,
  boat,
  load,
  physics,
  weather,
  permissions,
  onPermissionsChange,
  onLocationGranted,
  onApplyLoad,
  onNavigateToCheck,
}: NeerAssistantProps): ReactNode {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NeerTab>('chat');
  const [showPerms, setShowPerms] = useState(false);

  const lang = currentLanguage as LangCode;
  const geminiOnline = canUseGeminiOnline();

  // Chat state (welcome message updates dynamically whenever currentLanguage changes)
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'neer',
      text: t('neerWelcome', currentLanguage),
      source: geminiOnline ? 'gemini' : 'offline',
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome' ? { ...m, text: t('neerWelcome', currentLanguage) } : m
      )
    );
  }, [currentLanguage]);

  // Lens state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [analyzingLens, setAnalyzingLens] = useState(false);
  const [lensResult, setLensResult] = useState<LensEstimateResult | null>(null);

  // Quick Weight Quiz state (defaults: 3 avg adults = 210, half catch = 30, 1-2 ice = 50, nets = 20 -> 310 kg)
  const [adults, setAdults] = useState<number>(3);
  const [build, setBuild] = useState<WeightBuild>('average');
  const [catchLevel, setCatchLevel] = useState<CatchLevel>('half');
  const [iceLevel, setIceLevel] = useState<IceLevel>('oneTwo');
  const [gearLevel, setGearLevel] = useState<GearLevel>('netsOnly');

  const quickWeight = calculateQuickWeight({
    adults,
    build,
    catchLevel,
    iceLevel,
    gearLevel,
  });

  useEffect(() => {
    if (!open || activeTab !== 'lens') {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
    } else if (!capturedPhoto) {
      loadLastLensPhotoOffline()
        .then((saved) => {
          if (saved?.dataUrl) setCapturedPhoto(saved.dataUrl);
        })
        .catch(() => {});
    }
  }, [open, activeTab, capturedPhoto]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u_${Date.now()}`, role: 'user', text: q }]);
    setSending(true);
    try {
      const reply = await askNeer(q, {
        language: currentLanguage,
        boat,
        load,
        physics,
        weather,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `n_${Date.now()}`,
          role: 'neer',
          text: reply.text,
          source: reply.source,
          suggestedTab: reply.suggestedTab,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleStartCamera = async () => {
    setCameraError(null);
    setLensResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(t('lensCameraError', currentLanguage));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      onPermissionsChange({ ...permissions, camera: 'granted' });
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      onPermissionsChange({ ...permissions, camera: 'denied' });
      setCameraError(t('lensCameraError', currentLanguage));
    }
  };

  const processCapturedImage = async (source: File | HTMLCanvasElement) => {
    setAnalyzingLens(true);
    setLensResult(null);
    try {
      const compressed = await compressImageToJpeg(source, 800, 0.78);
      setCapturedPhoto(compressed.dataUrl);
      await saveLensPhotoOffline(compressed.dataUrl);
      const aiRes = await analyzeLensPhoto(compressed.base64, {
        language: currentLanguage,
        boat,
        load,
        physics,
        weather,
      });
      if (aiRes) {
        setLensResult(aiRes);
      } else {
        setLensResult({
          boatTypeOrItems: boat.nameLocal?.[currentLanguage] || boat.name,
          estimatedWeightKg: quickWeight.totalKg,
          breakdown: {
            crewKg: quickWeight.crewKg,
            catchKg: quickWeight.catchKg,
            iceKg: quickWeight.iceKg,
            gearKg: quickWeight.gearKg,
          },
          safetyNotes: [t('lensOfflineSaved', currentLanguage), t('lensWaterlineTip', currentLanguage)],
          confidence: 'medium',
          source: 'offline',
        });
      }
    } finally {
      setAnalyzingLens(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }
    stopCamera();
    void processCapturedImage(canvas);
  };

  const handleApplyQuickWeight = () => {
    const nextLoad = buildLoadStateFromBreakdown(
      load,
      {
        crewKg: quickWeight.crewKg,
        catchKg: quickWeight.catchKg,
        iceKg: quickWeight.iceKg,
        gearKg: quickWeight.gearKg,
        crewCount: quickWeight.adults,
        crewWeightPerUnit: quickWeight.weightPerAdult,
        catchCrates: quickWeight.catchCrates,
        iceBoxes: quickWeight.iceBoxes,
      },
      currentLanguage
    );
    onApplyLoad(nextLoad);
    onNavigateToCheck();
    setOpen(false);
  };

  const handleApplyLensWeight = () => {
    if (!lensResult) return;
    const nextLoad = buildLoadStateFromBreakdown(
      load,
      lensResult.breakdown,
      currentLanguage
    );
    onApplyLoad(nextLoad);
    onNavigateToCheck();
    setOpen(false);
  };

  const kgUnit = t('unitKg', currentLanguage);

  const modalContent = open ? (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1F3A]/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('neerTitle', currentLanguage)}
    >
      <div className="w-full sm:max-w-lg max-h-[85dvh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-[#E2E8F0] flex flex-col overflow-hidden text-[#0B1F3A]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0369A1] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-base font-bold leading-tight">
                {t('neerTitle', currentLanguage)}
              </div>
              <div className="text-[11px] font-semibold text-sky-100 flex items-center gap-1">
                {geminiOnline ? (
                  <>
                    <Wifi className="w-3 h-3" />
                    <span>{t('neerOnlineAI', currentLanguage)}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3" />
                    <span>{t('neerOfflineLocal', currentLanguage)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPerms((v) => !v)}
              className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              aria-label={t('permTitle', currentLanguage)}
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors"
              aria-label={t('neerClose', currentLanguage)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional inline Permissions panel */}
        {showPerms && (
          <div className="p-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <PermissionsSetupCard
              compact
              currentLanguage={currentLanguage}
              permissions={permissions}
              onPermissionsChange={onPermissionsChange}
              onLocationGranted={onLocationGranted}
            />
          </div>
        )}

        {/* 3 Tabs */}
        <div className="grid grid-cols-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <button
            type="button"
            data-testid="neer-tab-chat"
            onClick={() => setActiveTab('chat')}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors ${
              activeTab === 'chat'
                ? 'border-[#0369A1] text-[#0369A1] bg-white'
                : 'border-transparent text-[#475569] hover:text-[#0B1F3A]'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{t('neerTabChat', currentLanguage)}</span>
          </button>
          <button
            type="button"
            data-testid="neer-tab-lens"
            onClick={() => setActiveTab('lens')}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors ${
              activeTab === 'lens'
                ? 'border-[#0369A1] text-[#0369A1] bg-white'
                : 'border-transparent text-[#475569] hover:text-[#0B1F3A]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t('neerTabLens', currentLanguage)}</span>
          </button>
          <button
            type="button"
            data-testid="neer-tab-weight"
            onClick={() => setActiveTab('weight')}
            className={`py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border-b-2 transition-colors ${
              activeTab === 'weight'
                ? 'border-[#0369A1] text-[#0369A1] bg-white'
                : 'border-transparent text-[#475569] hover:text-[#0B1F3A]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{t('neerTabWeight', currentLanguage)}</span>
          </button>
        </div>

        {/* TAB 1: CHAT */}
        {activeTab === 'chat' && (
          <div className="flex flex-col flex-1 min-h-[320px] max-h-[62vh]">
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F6F8FA]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#0369A1] text-white font-semibold'
                        : 'bg-white text-[#0B1F3A] border border-[#E2E8F0] shadow-sm'
                    }`}
                  >
                    <div>{m.text}</div>
                    {m.role === 'neer' && (
                      <div className="mt-1.5 flex items-center justify-between gap-2 pt-1 border-t border-[#E2E8F0]">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold text-[#475569]">
                            {m.source === 'gemini'
                              ? t('neerOnlineAI', currentLanguage)
                              : t('neerOfflineLocal', currentLanguage)}
                          </span>
                          {m.suggestedTab && (
                            <button
                              type="button"
                              onClick={() => setActiveTab(m.suggestedTab!)}
                              className="text-[11px] font-bold underline text-[#0369A1] cursor-pointer"
                            >
                              {t('open', currentLanguage)} →
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void speakWithFallback(m.text, lang)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0369A1] hover:text-[#075985] cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>{t('neerSpeak', currentLanguage)}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#475569]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0369A1]" />
                  <span>{t('neerTitle', currentLanguage)}…</span>
                </div>
              )}
            </div>

            {/* Quick Chips */}
            <div className="px-3 py-2 flex flex-nowrap sm:flex-wrap overflow-x-auto gap-1.5 border-t border-[#E2E8F0] bg-[#F8FAFC]">
              {[
                t('neerChipWeather', currentLanguage),
                t('neerChipHowTo', currentLanguage),
                t('neerChipWeight', currentLanguage),
                t('neerChipSafe', currentLanguage),
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void handleSend(chip)}
                  className="shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-semibold text-[#0B1F3A] cursor-pointer hover:bg-[#F1F5F9] transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="p-3 border-t border-[#E2E8F0] bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('neerInputPlaceholder', currentLanguage)}
                className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#0B1F3A] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="w-10 h-10 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors"
                aria-label={t('neerSend', currentLanguage)}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: NEER LENS */}
        {activeTab === 'lens' && (
          <div className="p-4 overflow-y-auto space-y-3.5 max-h-[62vh] bg-white">
            <p className="text-xs text-[#475569] m-0">
              {t('lensSubtitle', currentLanguage)}
            </p>

            {cameraError && (
              <div className="p-2.5 rounded-xl bg-[#FEF3C7] border border-[#D97706] text-xs font-semibold text-[#78350F]">
                {cameraError}
              </div>
            )}

            {cameraActive ? (
              <div className="space-y-2">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full aspect-video object-cover rounded-xl bg-black border border-[#CBD5E1]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="py-2.5 rounded-xl bg-[#0369A1] text-white font-semibold text-sm cursor-pointer"
                  >
                    {t('lensCapturePhoto', currentLanguage)}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-semibold text-[#0B1F3A] cursor-pointer"
                  >
                    {t('lensStopCamera', currentLanguage)}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleStartCamera()}
                  className="py-3 px-3 rounded-xl bg-[#0369A1] hover:bg-[#075985] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t('lensStartCamera', currentLanguage)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-3 px-3 rounded-xl border border-[#0369A1] bg-white hover:bg-[#F0F9FF] text-[#0369A1] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t('lensUploadPhoto', currentLanguage)}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void processCapturedImage(f);
                  }}
                />
              </div>
            )}

            {capturedPhoto && (
              <img
                src={capturedPhoto}
                alt={t('lensTitle', currentLanguage)}
                className="w-full max-h-44 object-cover rounded-xl border border-[#CBD5E1]"
              />
            )}

            {analyzingLens && (
              <div className="py-4 flex items-center justify-center gap-2 text-sm font-bold text-[#0369A1]">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{t('lensAnalyzing', currentLanguage)}</span>
              </div>
            )}

            {lensResult && !analyzingLens && (
              <div className="p-3.5 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0B1F3A]">
                    {lensResult.boatTypeOrItems}
                  </span>
                  <span className="font-bold text-sm text-[#0369A1] tabular-nums">
                    ~{lensResult.estimatedWeightKg} {kgUnit}
                  </span>
                </div>
                {lensResult.safetyNotes.map((note, idx) => (
                  <p key={idx} className="text-xs text-[#475569] m-0">
                    • {note}
                  </p>
                ))}
                <button
                  type="button"
                  onClick={handleApplyLensWeight}
                  className="w-full py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm cursor-pointer transition-colors"
                >
                  {t('lensApplyWeight', currentLanguage)} (~{lensResult.estimatedWeightKg} {kgUnit})
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: OFFLINE WEIGHT QUIZ */}
        {activeTab === 'weight' && (
          <div className="p-4 overflow-y-auto space-y-3.5 max-h-[62vh] bg-white">
            <div>
              <h3 className="text-sm font-bold text-[#0B1F3A] m-0">
                {t('weightQuizTitle', currentLanguage)}
              </h3>
              <p className="text-xs text-[#475569] m-0 mt-0.5">
                {t('weightQuizSubtitle', currentLanguage)}
              </p>
            </div>

            {/* Q1: Adults + Build */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#0B1F3A] tabular-nums">
                {t('weightQ1Title', currentLanguage)} ({adults}) • {quickWeight.crewKg} {kgUnit}
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAdults(n)}
                    className={`py-2 rounded-lg text-xs font-bold tabular-nums cursor-pointer border transition-colors ${
                      adults === n
                        ? 'bg-[#0369A1] text-white border-[#0369A1]'
                        : 'bg-[#F8FAFC] text-[#0B1F3A] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {([
                  ['light', 'weightBuildLight'],
                  ['average', 'weightBuildAvg'],
                  ['heavy', 'weightBuildHeavy'],
                ] as const).map(([b, key]) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBuild(b)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                      build === b
                        ? 'bg-[#E0F2FE] text-[#0369A1] border-[#0369A1]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t(key, currentLanguage)}
                  </button>
                ))}
              </div>
            </div>

            {/* Q2: Catch */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#0B1F3A] tabular-nums">
                {t('weightQ2Title', currentLanguage)} • {quickWeight.catchKg} {kgUnit}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([
                  ['none', 'weightCatchNone'],
                  ['half', 'weightCatchHalf'],
                  ['full', 'weightCatchFull'],
                  ['overflowing', 'weightCatchOver'],
                ] as const).map(([val, key]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCatchLevel(val)}
                    className={`py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      catchLevel === val
                        ? 'bg-[#0369A1] text-white border-[#0369A1]'
                        : 'bg-[#F8FAFC] text-[#0B1F3A] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t(key, currentLanguage)}
                  </button>
                ))}
              </div>
            </div>

            {/* Q3: Ice Boxes */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#0B1F3A] tabular-nums">
                {t('weightQ3Title', currentLanguage)} • {quickWeight.iceKg} {kgUnit}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  ['none', 'weightIceNone'],
                  ['oneTwo', 'weightIce12'],
                  ['threePlus', 'weightIce3Plus'],
                ] as const).map(([val, key]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setIceLevel(val)}
                    className={`py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      iceLevel === val
                        ? 'bg-[#0369A1] text-white border-[#0369A1]'
                        : 'bg-[#F8FAFC] text-[#0B1F3A] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t(key, currentLanguage)}
                  </button>
                ))}
              </div>
            </div>

            {/* Q4: Gear / Engine */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#0B1F3A] tabular-nums">
                {t('weightQ4Title', currentLanguage)} • {quickWeight.gearKg} {kgUnit}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  ['netsOnly', 'weightGearNets'],
                  ['engineAndFuel', 'weightGearEngine'],
                ] as const).map(([val, key]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setGearLevel(val)}
                    className={`py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      gearLevel === val
                        ? 'bg-[#0369A1] text-white border-[#0369A1]'
                        : 'bg-[#F8FAFC] text-[#0B1F3A] border-[#CBD5E1] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t(key, currentLanguage)}
                  </button>
                ))}
              </div>
            </div>

            {/* Total */}
            <div
              data-testid="weight-quiz-total"
              className="p-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] flex items-center justify-between"
            >
              <span className="text-xs font-semibold text-[#0B1F3A]">
                {t('weightEstimatedTotal', currentLanguage)}
              </span>
              <span className="text-lg font-extrabold text-[#0369A1] tabular-nums">
                {quickWeight.totalKg} {kgUnit}
              </span>
            </div>

            <button
              type="button"
              data-testid="weight-quiz-apply"
              onClick={handleApplyQuickWeight}
              className="w-full py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('weightApplyBtn', currentLanguage)}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        type="button"
        data-testid="neer-fab-button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(74px+env(safe-area-inset-bottom))] md:bottom-5 right-3.5 md:right-5 z-40 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 md:px-4 rounded-full bg-[#0369A1] hover:bg-[#075985] text-white font-semibold text-xs md:text-sm shadow-md border border-[#075985] cursor-pointer transition-colors active:scale-95"
        aria-label={t('neerAskButton', currentLanguage)}
      >
        <Sparkles className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">{t('neerAskButton', currentLanguage)}</span>
      </button>
      {modalContent && typeof document !== 'undefined'
        ? createPortal(modalContent, document.body)
        : modalContent}
    </>
  );
}
