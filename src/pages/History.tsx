/**
 * NeerVahak - Safety Check History Page
 * List of saved pre-departure checks from IndexedDB
 */

import { useEffect, useState, type ReactNode } from 'react';
import { loadAllSessions, deleteSession } from '../utils/storage';
import type { BoatSpec, PhysicsResult, StoredSession } from '../engine/types';
import { boats } from '../data/boats.json';
import { Calendar, Trash2, FileDown } from 'lucide-react';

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

  const getVerdictColor = (verdict: PhysicsResult['verdict']) => {
    if (verdict === 'safe') return 'text-emerald-600 dark:text-emerald-400';
    if (verdict === 'caution') return 'text-amber-600 dark:text-amber-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getVerdictBadge = (verdict: PhysicsResult['verdict']) => {
    if (verdict === 'safe') return 'bg-emerald-100 text-emerald-900';
    if (verdict === 'caution') return 'bg-amber-100 text-amber-900';
    return 'bg-red-100 text-red-900';
  };

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Check History</h1>
        </div>

        {/* Stats */}
        {sessions.length > 0 && (
          <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4 mb-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className={`text-xl font-bold ${sessions.filter(s => s.physics.verdict === 'safe').length > 0 ? getVerdictColor('safe') : 'text-muted-light'}`}>
                  {sessions.filter(s => s.physics.verdict === 'safe').length}
                </div>
                <div className="text-xs text-muted-light">Safe Departures</div>
              </div>
              <div>
                <div className={`text-xl font-bold ${sessions.filter(s => s.physics.verdict === 'caution').length > 0 ? getVerdictColor('caution') : 'text-muted-light'}`}>
                  {sessions.filter(s => s.physics.verdict === 'caution').length}
                </div>
                <div className="text-xs text-muted-light">Cautious</div>
              </div>
              <div>
                <div className={`text-xl font-bold ${sessions.filter(s => s.physics.verdict === 'danger').length > 0 ? getVerdictColor('danger') : 'text-muted-light'}`}>
                  {sessions.filter(s => s.physics.verdict === 'danger').length}
                </div>
                <div className="text-xs text-muted-light">Danger / Not Departed</div>
              </div>
            </div>
          </div>
        )}

        {/* History List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full mx-auto" />
            <p className="text-sm text-muted-light mt-3">Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl">
            <Calendar className="w-12 h-12 mx-auto text-muted-light mb-2" />
            <h3 className="font-bold mb-2">No History Found</h3>
            <p className="text-sm text-muted-light dark:text-muted-dark mb-4">
              Never taken a safety check? Start one to see your history here.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="btn btn-outline btn-sm"
            >
              Take a Safety Check
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const boat = _boats.find(b => b.id === session.boatId);
              const date = new Date(session.timestamp);
              return (
                <div
                  key={session.id}
                  className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-sm">
                        {boat?.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat?.name || session.boatId}
                      </h3>
                      <div className="text-xs text-muted-light flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        {formatDate(date)}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-extrabold uppercase ${getVerdictBadge(session.physics.verdict)}`}>
                      {session.physics.verdict}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3">
                    <div>
                      <div className="text-muted-light">Total Load</div>
                      <div className="font-medium">{session.load.totalWeight} kg</div>
                    </div>
                    <div>
                      <div className="text-muted-light">GM</div>
                      <div className="font-medium">{session.physics.GM.toFixed(3)} m</div>
                    </div>
                    <div>
                      <div className="text-muted-light">Roll Period</div>
                      <div className="font-medium">
                        {Number.isFinite(session.physics.rollPeriod)
                          ? `${session.physics.rollPeriod.toFixed(2)}s`
                          : '∞'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-light">Freeboard</div>
                      <div className="font-medium">
                        {session.physics.wolfson ? `${session.physics.wolfson.freeboardCm.toFixed(1)}cm` : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectSession(session)}
                      className="btn btn-outline btn-sm flex-1 flex items-center gap-1.5"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport(session)}
                      className="btn btn-outline btn-sm flex-1 flex items-center gap-1.5"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(session.id)}
                      className="btn btn-outline btn-sm flex items-center gap-1.5 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Delete Confirmation Modal */}
                  {showDeleteConfirm === session.id && (
                    <div className="absolute inset-0 bg-black/50 dark:bg-black/70 rounded-2xl flex items-center justify-center">
                      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 max-w-xs mx-4">
                        <h3 className="font-bold mb-2">Delete Session?</h3>
                        <p className="text-xs text-muted-light mb-3">This cannot be undone.</p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setShowDeleteConfirm(null)}
                            className="flex-1 btn btn-outline btn-sm"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(session.id)}
                            className="flex-1 btn btn-danger btn-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}