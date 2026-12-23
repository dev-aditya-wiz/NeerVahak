/**
 * NeerVahak - Safety Check History Page
 * Saved offline pre-departure checks from IndexedDB.
 */

import { useEffect, useState, type ReactNode } from 'react';
import { loadAllSessions, deleteSession } from '../utils/storage';
import type { BoatSpec, StoredSession } from '../engine/types';
import { boats } from '../data/boats.json';
import { Calendar, Trash2, FileDown, ArrowLeft, Eye } from 'lucide-react';
import { SurfaceCard, ActionButton, VerdictIcon } from '../components';
import { t } from '../i18n/translations';

function formatDate(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()} • ${date
    .getHours()
    .toString()
    .padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

const _boats = boats as unknown as BoatSpec[];

interface HistoryProps {
  currentLanguage: string;
  onBack: () => void;
  onSelectSession: (session: StoredSession) => void;
}

export function History({
  currentLanguage,
  onBack,
  onSelectSession,
}: HistoryProps): ReactNode {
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
    void fetchSessions();
  }, []);

  const handleDelete = async (sessionId: string) => {
    await deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setShowDeleteConfirm(null);
  };

  const handleExport = (session: StoredSession) => {
    const boat = _boats.find((b) => b.id === session.boatId);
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

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('history', currentLanguage)}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Offline stability records stored on this device
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      {/* Summary Counts */}
      {sessions.length > 0 && (
        <div className="grid grid-cols-3 gap-3 tabular-nums">
          <SurfaceCard tone="safe" padding="sm" className="text-center">
            <div className="text-2xl font-mono font-bold">
              {sessions.filter((s) => s.physics.verdict === 'safe').length}
            </div>
            <div className="text-xs font-bold uppercase">Safe</div>
          </SurfaceCard>
          <SurfaceCard tone="caution" padding="sm" className="text-center">
            <div className="text-2xl font-mono font-bold">
              {sessions.filter((s) => s.physics.verdict === 'caution').length}
            </div>
            <div className="text-xs font-bold uppercase">Caution</div>
          </SurfaceCard>
          <SurfaceCard tone="danger" padding="sm" className="text-center">
            <div className="text-2xl font-mono font-bold">
              {sessions.filter((s) => s.physics.verdict === 'danger').length}
            </div>
            <div className="text-xs font-bold uppercase">Danger</div>
          </SurfaceCard>
        </div>
      )}

      {loading ? (
        <SurfaceCard className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-[#0369A1] border-t-transparent rounded-full mx-auto" />
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] mt-3 m-0">
            Loading saved checks…
          </p>
        </SurfaceCard>
      ) : sessions.length === 0 ? (
        <SurfaceCard className="text-center py-12 space-y-3">
          <Calendar className="w-10 h-10 mx-auto text-[#0369A1] dark:text-[#7DD3FC]" />
          <h2 className="font-bold text-lg m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            No History Found
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto m-0">
            Complete a pre-departure stability check to save records offline here.
          </p>
          <div className="pt-2">
            <ActionButton variant="primary" onClick={onBack}>
              {t('home', currentLanguage)}
            </ActionButton>
          </div>
        </SurfaceCard>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const boat = _boats.find((b) => b.id === session.boatId);
            const date = new Date(session.timestamp);
            const badgeClass =
              session.physics.verdict === 'safe'
                ? 'surface-safe'
                : session.physics.verdict === 'caution'
                ? 'surface-caution'
                : 'surface-danger';

            return (
              <SurfaceCard key={session.id} className="relative space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                      {boat?.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] ||
                        boat?.name ||
                        session.boatId}
                    </h3>
                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1] flex items-center gap-1.5 mt-0.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{formatDate(date)}</span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-bold uppercase ${badgeClass}`}
                  >
                    <VerdictIcon verdict={session.physics.verdict} className="w-3.5 h-3.5" />
                    <span>{session.physics.verdict}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] tabular-nums">
                  <div>
                    <div className="text-[#475569] dark:text-[#CBD5E1]">Total Load</div>
                    <div className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {session.load.totalWeight} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-[#475569] dark:text-[#CBD5E1]">GM</div>
                    <div className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {session.physics.GM.toFixed(3)} m
                    </div>
                  </div>
                  <div>
                    <div className="text-[#475569] dark:text-[#CBD5E1]">Roll Period</div>
                    <div className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {Number.isFinite(session.physics.rollPeriod)
                        ? `${session.physics.rollPeriod.toFixed(2)} s`
                        : '∞'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#475569] dark:text-[#CBD5E1]">Freeboard</div>
                    <div className="font-mono font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {session.physics.wolfson
                        ? `${session.physics.wolfson.freeboardCm.toFixed(1)} cm`
                        : '—'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    variant="primary"
                    size="sm"
                    onClick={() => onSelectSession(session)}
                    className="flex-1 min-w-[130px]"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View Details</span>
                  </ActionButton>
                  <ActionButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport(session)}
                    className="flex-1 min-w-[130px]"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>Export CSV</span>
                  </ActionButton>
                  <ActionButton
                    variant="danger"
                    size="sm"
                    aria-label="Delete session"
                    onClick={() => setShowDeleteConfirm(session.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </ActionButton>
                </div>

                {showDeleteConfirm === session.id && (
                  <div className="p-3 rounded-lg bg-[#FEE2E2] dark:bg-[#3F1215] border border-[#B91C1C] flex flex-wrap items-center justify-between gap-2 text-sm text-[#7F1D1D] dark:text-[#FECACA]">
                    <span className="font-bold">Delete this saved record?</span>
                    <div className="flex gap-2">
                      <ActionButton
                        variant="outline"
                        size="sm"
                        onClick={() => setShowDeleteConfirm(null)}
                        className="bg-[#FFFFFF] dark:bg-[#132236]"
                      >
                        Cancel
                      </ActionButton>
                      <ActionButton
                        variant="danger"
                        size="sm"
                        onClick={() => void handleDelete(session.id)}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </div>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
