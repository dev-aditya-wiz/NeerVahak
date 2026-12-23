/**
 * NeerVahak - Home Page
 * Calm, action-first maritime safety dashboard inspired by marine chartplotters
 * and aviation pre-departure checklists. Zero marketing clutter or 3D gimmicks.
 */

import { useEffect, useState, type ReactNode } from 'react';
import type { BoatSpec, StoredSession } from '../engine/types';
import { boats } from '../data/boats.json';
import {
  Ship,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  OctagonX,
  Play,
  History,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { SurfaceCard, ActionButton, VerdictIcon } from '../components';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { loadAllSessions } from '../utils/storage';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface HomeProps {
  currentLanguage: string;
  selectedBoat?: BoatSpec | null;
  onSelectBoat: (boat: BoatSpec) => void;
  onStartCheck?: () => void;
  onOpenDemo?: () => void;
  onOpenStudio?: () => void;
  onOpenAbout?: () => void;
  onOpenGallery?: () => void;
  onOpenFAQ?: () => void;
  onOpenHistory?: () => void;
  onOpenRegionGuide?: () => void;
  customBoats?: BoatSpec[];
}

export function Home({
  currentLanguage,
  selectedBoat,
  onSelectBoat,
  onStartCheck,
  onOpenDemo,
  onOpenGallery,
  onOpenHistory,
  customBoats = [],
}: HomeProps): ReactNode {
  const allBoats = [..._boats, ...customBoats];
  const activeBoat = selectedBoat ?? allBoats[0] ?? _boats[0];
  const lang = currentLanguage as LangCode;
  const [recentSessions, setRecentSessions] = useState<StoredSession[]>([]);

  useEffect(() => {
    let active = true;
    loadAllSessions()
      .then((sessions) => {
        if (active) {
          setRecentSessions(sessions.sort((a, b) => b.timestamp - a.timestamp).slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const speakPhrase = (text: string) => {
    void speakWithFallback(text, lang);
  };

  const boatDisplayName = (boat: BoatSpec) =>
    boat.nameLocal?.[currentLanguage] || boat.name;

  const formatTimestamp = (ts: number) => {
    const d = new Date(ts);
    return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • ${d
      .getHours()
      .toString()
      .padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Primary Action Card: Start Pre-Departure Safety Check */}
      <SurfaceCard padding="lg" className="border-2 border-[#0369A1]/30 dark:border-[#38BDF8]/40">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Boat Thumbnail */}
          <div className="md:col-span-4">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#F1F5F9] dark:bg-[#0B1522] border border-[#CBD5E1] dark:border-[#263B54]">
              <img
                src={activeBoat.image || '/boats/fishing-boat.png'}
                alt={boatDisplayName(activeBoat)}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0F172A]/85 text-white text-[11px] font-bold uppercase">
                {activeBoat.deckType === 'open'
                  ? t('openCraft', currentLanguage)
                  : t('deckedCraft', currentLanguage)}
              </span>
            </div>
          </div>

          {/* Copy & Actions */}
          <div className="md:col-span-8 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#0369A1] dark:text-[#7DD3FC]">
                  {t('preDepartureBadge', currentLanguage)}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] m-0">
                  Start Pre-Departure Safety Check
                </h1>
                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
                  Selected vessel:{' '}
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">
                    {boatDisplayName(activeBoat)}
                  </strong>{' '}
                  <span className="font-mono tabular-nums text-xs sm:text-sm">
                    ({activeBoat.L}m × {activeBoat.B}m • Draft {activeBoat.T}m)
                  </span>
                </p>
              </div>

              {onOpenGallery && (
                <ActionButton
                  variant="outline"
                  size="sm"
                  onClick={onOpenGallery}
                  className="shrink-0"
                >
                  <Ship className="w-4 h-4" />
                  <span>Change Boat</span>
                </ActionButton>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <ActionButton
                variant="primary"
                size="lg"
                onClick={() => (onStartCheck ? onStartCheck() : onSelectBoat(activeBoat))}
                className="sm:flex-1"
              >
                <Ship className="w-5 h-5" />
                <span>Start Stability Check</span>
                <ArrowRight className="w-5 h-5" />
              </ActionButton>

              <ActionButton
                variant="secondary"
                size="lg"
                onClick={() =>
                  speakPhrase(
                    `${t('howItWorks', currentLanguage)}. ${t('stepGuide1Title', currentLanguage)}. ${t('stepGuide2Title', currentLanguage)}. ${t('stepGuide3Title', currentLanguage)}`
                  )
                }
              >
                <Volume2 className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />
                <span>Listen to Guide</span>
              </ActionButton>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Compact Traffic-Light Legend (Tap any zone to hear audio) */}
      <section aria-labelledby="traffic-legend-heading" className="space-y-2.5">
        <h2
          id="traffic-legend-heading"
          className="text-sm font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] m-0"
        >
          {t('trafficTitle', currentLanguage)} — Tap to Listen
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => speakPhrase(t('trafficGreen', currentLanguage))}
            className="min-h-[56px] w-full text-left px-4 py-3 rounded-xl border border-[#15803D] dark:border-[#22C55E] bg-[#DCFCE7] dark:bg-[#0B331E] text-[#14532D] dark:text-[#BBF7D0] flex items-center gap-3 cursor-pointer hover:opacity-95 transition-opacity"
          >
            <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-sm font-bold leading-snug">
              {t('trafficGreen', currentLanguage)}
            </span>
            <Volume2 className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => speakPhrase(t('trafficYellow', currentLanguage))}
            className="min-h-[56px] w-full text-left px-4 py-3 rounded-xl border border-[#B45309] dark:border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#3A2308] text-[#78350F] dark:text-[#FDE68A] flex items-center gap-3 cursor-pointer hover:opacity-95 transition-opacity"
          >
            <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-sm font-bold leading-snug">
              {t('trafficYellow', currentLanguage)}
            </span>
            <Volume2 className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => speakPhrase(t('trafficRed', currentLanguage))}
            className="min-h-[56px] w-full text-left px-4 py-3 rounded-xl border border-[#B91C1C] dark:border-[#EF4444] bg-[#FEE2E2] dark:bg-[#3F1215] text-[#7F1D1D] dark:text-[#FECACA] flex items-center gap-3 cursor-pointer hover:opacity-95 transition-opacity"
          >
            <OctagonX className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-sm font-bold leading-snug">
              {t('trafficRed', currentLanguage)}
            </span>
            <Volume2 className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Choose Boat Type — Static Responsive Photo Grid */}
      <section aria-labelledby="choose-boat-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="choose-boat-heading"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] m-0"
            >
              Choose Boat Type
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
              Select your traditional craft to begin checking load balance
            </p>
          </div>
          {onOpenGallery && (
            <ActionButton variant="outline" size="sm" onClick={onOpenGallery}>
              View All ({allBoats.length})
            </ActionButton>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {allBoats.map((boat) => {
            const isSelected = boat.id === activeBoat.id;
            return (
              <SurfaceCard
                key={boat.id}
                padding="none"
                interactive
                onClick={() => onSelectBoat(boat)}
                className={
                  isSelected
                    ? 'overflow-hidden border-2 border-[#0369A1] dark:border-[#38BDF8]'
                    : 'overflow-hidden'
                }
              >
                <div className="relative aspect-[16/10] w-full bg-[#F1F5F9] dark:bg-[#0B1522] border-b border-[#CBD5E1] dark:border-[#263B54]">
                  <img
                    src={boat.image || '/boats/fishing-boat.png'}
                    alt={boatDisplayName(boat)}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-[#0F172A]/85 text-white text-[10px] font-bold uppercase">
                    {boat.deckType === 'open' ? 'Open' : 'Decked'}
                  </span>
                  {isSelected && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0369A1] text-white text-[10px] font-bold uppercase">
                      Selected
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1.5">
                  <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                    {boatDisplayName(boat)}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#CBD5E1] font-mono tabular-nums">
                    <span>
                      {boat.L}m × {boat.B}m
                    </span>
                    <span className="text-[#0369A1] dark:text-[#7DD3FC] font-sans font-semibold">
                      Check →
                    </span>
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* Recent Checks & Try Demo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SurfaceCard
          title="Recent Checks"
          icon={<History className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />}
          actions={
            onOpenHistory && (
              <ActionButton variant="ghost" size="sm" onClick={onOpenHistory}>
                View All
              </ActionButton>
            )
          }
        >
          {recentSessions.length === 0 ? (
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
              No saved checks yet. Complete a pre-departure stability check to store it offline on this device.
            </p>
          ) : (
            <ul className="space-y-2 m-0 p-0 list-none">
              {recentSessions.map((session) => {
                const boat = allBoats.find((b) => b.id === session.boatId);
                const v = session.physics.verdict;
                const badgeClass =
                  v === 'safe'
                    ? 'surface-safe'
                    : v === 'caution'
                    ? 'surface-caution'
                    : 'surface-danger';
                return (
                  <li
                    key={session.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {boat ? boatDisplayName(boat) : session.boatId}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          {formatTimestamp(session.timestamp)} • {session.load.totalWeight} kg
                        </span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold uppercase shrink-0 ${badgeClass}`}
                    >
                      <VerdictIcon verdict={v} className="w-3.5 h-3.5" />
                      <span>{v}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard
          title="Try Demo Scenarios"
          subtitle="Practice reading Safe vs. Overloaded verdicts before leaving harbor"
          icon={<Play className="w-5 h-5 text-[#15803D] dark:text-[#86EFAC]" />}
        >
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-0 mb-4">
            Load example fishing trips to see how uneven catch weight and bilge water lower stability.
          </p>
          {onOpenDemo && (
            <ActionButton variant="secondary" fullWidth onClick={onOpenDemo}>
              <Play className="w-4 h-4" />
              <span>Open Demo Scenarios</span>
            </ActionButton>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
