/**
 * NeerVahak - Safety Check History Page
 * List of saved pre-departure checks from IndexedDB
 */

import { useEffect, useState, type ReactNode } from 'react';
import { loadAllSessions, deleteSession } from '../utils/storage';
import type { BoatSpec, PhysicsResult, StoredSession } from '../engine/types';
import { boats } from '../data/boats.json';
import { Calendar, Trash2, FileDown, ArrowLeft } from 'lucide-react';
import { LiquidWaterLayout, WaterCard, WaterButton } from '../components';
import { t } from '../i18n/translations';

function formatDate(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} • ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

const _boats = boats as unknown as BoatSpec[];

interface HistoryProps {
  currentLanguage: string;
  onBack: () => void;
  onSelectSession: (session: StoredSession) => void;
}

export function History({ currentLanguage, onBack, onSelectSession }: HistoryProps): ReactNode {
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true);
      try {
        const allSessions = await loadAllSessions();
        setSessions(allSessions.sort((a, b) => b.timestamp - a.timestamp));
      } catch (e) {
        console.error('Failed to load sessions:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, []);

  const handleDelete = async (sessionId: string) => {
    await deleteSession(sessionId);
    setSessions(sessions.filter(s => s.id !== sessionId));
    setShowDeleteConfirm(null);
  };

  const handleExport = (session: StoredSession) => {
    const boat = _boats.find(b => b.id === session.boatId);
    const rows = [
      'metric,value',
      `boat,${boat?.name || session.boatId}`,
      `timestamp,${new Date(session.timestamp).toISOString()}`,
      `load_kg,${session.load.totalWeight}`,
      `GM_m,${session.physics.GM.toFixed(3)}`,
      `verdict,${session.physics.verdict}`,
      `freeboard_cm,${session.physics.wolfson?.freeboardCm?.toFixed(1) || 'N/A'}`,
      `rollPeriod_s,${Number.isFinite(session.physics.rollPeriod) ? session.physics.rollPeriod.toFixed(2) : 'Infinity'}`,
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neervahak-session-${session.boatId}-${session.timestamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getVerdictBadge = (verdict: PhysicsResult['verdict']) => {
    if (verdict === 'safe') return 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40';
    if (verdict === 'caution') return 'bg-amber-500/20 text-amber-200 border border-amber-400/40';
    return 'bg-red-500/20 text-red-200 border border-red-400/40';
  };

  return (
    <LiquidWaterLayout backgroundVariant="calm" className="text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center gap-3">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back', currentLanguage)}</span>
          </WaterButton>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {t('history', currentLanguage)}
          </h1>
        </div>

        {/* Stats */}
        {sessions.length > 0 && (
          <WaterCard className="p-5 text-white">
            <div className="grid grid-cols-3 gap-4 text-center tabular-nums">
              <div>
                <div className="text-2xl font-extrabold text-emerald-300">
                  {sessions.filter((s) => s.physics.verdict === 'safe').length}
                </div>
                <div className="text-xs text-sky-100/80">Safe Departures</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-amber-300">
                  {sessions.filter((s) => s.physics.verdict === 'caution').length}
                </div>
                <div className="text-xs text-sky-100/80">Cautious</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-red-300">
                  {sessions.filter((s) => s.physics.verdict === 'danger').length}
                </div>
                <div className="text-xs text-sky-100/80">Danger / Not Departed</div>
              </div>
            </div>
          </WaterCard>
        )}

        {/* History List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full mx-auto" />
            <p className="text-sm text-sky-100 mt-3">Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <WaterCard className="text-center py-12 px-6 text-white space-y-3">
            <Calendar className="w-12 h-12 mx-auto text-sky-300" />
            <h3 className="font-extrabold text-lg text-white">No History Found</h3>
            <p className="text-sm text-sky-100/85 max-w-md mx-auto">
              Never taken a safety check? Start one to see your saved history here.
            </p>
            <div className="pt-2">
              <WaterButton variant="primary" size="md" onClick={onBack}>
                {t('checkStability', currentLanguage)}
              </WaterButton>
            </div>
          </WaterCard>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => {
              const boat = _boats.find((b) => b.id === session.boatId);
              const date = new Date(session.timestamp);
              return (
                <WaterCard key={session.id} className="relative p-5 text-white space-y-4">
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <h3 className="font-bold text-base text-white m-0">
                        {boat?.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] ||
                          boat?.name ||
                          session.boatId}
                      </h3>
                      <div className="text-xs text-sky-100/80 flex items-center gap-1.5 mt-1">
                        <Calendar className="w-3.5 h-3.5 text-sky-300" />
                        <span>{formatDate(date)}</span>
                      </div>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${getVerdictBadge(
                        session.physics.verdict
                      )}`}
                    >
                      {session.physics.verdict}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs p-3 rounded-2xl bg-slate-950/50 border border-white/10 tabular-nums">
                    <div>
                      <div className="text-sky-200/80">Total Load</div>
                      <div className="font-bold text-sm text-white">{session.load.totalWeight} kg</div>
                    </div>
                    <div>
                      <div className="text-sky-200/80">GM</div>
                      <div className="font-bold text-sm text-white">{session.physics.GM.toFixed(3)} m</div>
                    </div>
                    <div>
                      <div className="text-sky-200/80">Roll Period</div>
                      <div className="font-bold text-sm text-white">
                        {Number.isFinite(session.physics.rollPeriod)
                          ? `${session.physics.rollPeriod.toFixed(2)}s`
                          : '∞'}
                      </div>
                    </div>
                    <div>
                      <div className="text-sky-200/80">Freeboard</div>
                      <div className="font-bold text-sm text-white">
                        {session.physics.wolfson ? `${session.physics.wolfson.freeboardCm.toFixed(1)} cm` : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <WaterButton
                      variant="primary"
                      size="sm"
                      onClick={() => onSelectSession(session)}
                      className="flex-1"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>View Details</span>
                    </WaterButton>
                    <WaterButton
                      variant="secondary"
                      size="sm"
                      onClick={() => handleExport(session)}
                      className="flex-1"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Export CSV</span>
                    </WaterButton>
                    <WaterButton
                      variant="danger"
                      size="sm"
                      aria-label="Delete session"
                      onClick={() => setShowDeleteConfirm(session.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </WaterButton>
                  </div>

                  {showDeleteConfirm === session.id && (
                    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md rounded-3xl flex items-center justify-center z-20 p-4">
                      <div className="liquid-glass-ocean rounded-2xl p-5 max-w-xs w-full text-center space-y-3">
                        <h3 className="font-extrabold text-white m-0">Delete Session?</h3>
                        <p className="text-xs text-slate-200 m-0">This cannot be undone.</p>
                        <div className="flex gap-2 pt-1">
                          <WaterButton
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowDeleteConfirm(null)}
                            className="flex-1"
                          >
                            Cancel
                          </WaterButton>
                          <WaterButton
                            variant="danger"
                            size="sm"
                            onClick={() => handleDelete(session.id)}
                            className="flex-1"
                          >
                            Delete
                          </WaterButton>
                        </div>
                      </div>
                    </div>
                  )}
                </WaterCard>
              );
            })}
          </div>
        )}
      </div>
    </LiquidWaterLayout>
  );
}