/**
 * NeerVahak - Authentic UK MCA MGN 526 (F) Wheelhouse Stability Notice
 * Mirrors Appendices 1 & 2 (Figures 2-6): Vessel block, traffic-light safety zone table,
 * exact Hourglass/Triangle freeboard mark geometry, and Simple Efforts for Maintaining Stability.
 */

import type { ReactNode } from 'react';
import { Printer, Download } from 'lucide-react';
import type { BoatSpec, PhysicsResult } from '../engine/types';
import { resolveDeckType } from '../engine/stability';
import { roundWolfsonValues } from '../engine/mgn526';

interface StabilityNoticeCardProps {
  boat: BoatSpec;
  physics: PhysicsResult;
}

export function StabilityNoticeCard({ boat, physics }: StabilityNoticeCardProps): ReactNode {
  const wolfson = physics.wolfson;
  if (!wolfson) return null;

  const deckType = resolveDeckType(boat);
  const rounded = roundWolfsonValues(
    boat.L,
    wolfson.HsAmber,
    wolfson.HsRed,
    wolfson.FAmberCm,
    wolfson.FRedCm
  );

  const fRedMm = Math.round(wolfson.FRedCm * 10);
  const fAmberMm = wolfson.FAmberCm ? Math.round(wolfson.FAmberCm * 10) : null;

  const handleDownloadNoticeHTML = () => {
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Wolfson Stability Notice - ${boat.name}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th, td { border: 1.5px solid #0f172a; padding: 8px; text-align: left; font-size: 13px; }
  .green { background: #22c55e; color: #052e16; font-weight: bold; }
  .amber { background: #f59e0b; color: #451a03; font-weight: bold; }
  .red { background: #ef4444; color: #ffffff; font-weight: bold; }
  .note { border: 1.5px solid #0f172a; padding: 12px; font-size: 12px; }
</style>
</head>
<body>
  <h2>STABILITY NOTICE (UK MCA MGN 526 (F) — Wolfson Method)</h2>
  <table>
    <tr>
      <td><strong>Vessel:</strong> ${boat.name}<br/><strong>Reg No:</strong> ${boat.regNo || '—'}<br/><strong>Owner:</strong> ${boat.owner || '—'}<br/><strong>LOA:</strong> ${boat.L.toFixed(2)} m &nbsp; <strong>Beam:</strong> ${boat.B.toFixed(2)} m</td>
      <th>Loading &amp; Lifting Guidance</th><th>Safety Zone</th><th>Minimum Freeboard</th><th>Max Recommended Sea State (Hs)</th>
    </tr>
    ${deckType === 'decked' ? `
    <tr>
      <td>Decked Vessel</td>
      <td>Good margin of residual freeboard</td>
      <td class="green">Good margin of safety</td>
      <td>At least ${rounded.FAmberCmRounded} cm</td>
      <td>All but extreme sea states</td>
    </tr>` : ''}
    <tr>
      <td>${deckType === 'open' ? 'Open / Undecked Vessel' : 'Moderate Load / Lift'}</td>
      <td>${deckType === 'open' ? `Even with freeboard ≥ ${rounded.FRedCmRounded} cm, swamping may be a hazard` : `Loading or lifting reduces freeboard below ${rounded.FAmberCmRounded} cm`}</td>
      <td class="amber">Low level of safety</td>
      <td>${deckType === 'open' ? `At least ${rounded.FRedCmRounded} cm` : `${rounded.FRedCmRounded} to ${rounded.FAmberCmRounded} cm`}</td>
      <td>${rounded.HsAmberRounded.toFixed(1)} m</td>
    </tr>
    <tr>
      <td>Excessive Load / Lift</td>
      <td>Excessive loading or lifting reduces freeboard below ${rounded.FRedCmRounded} cm</td>
      <td class="red">Danger of capsize</td>
      <td>Less than ${rounded.FRedCmRounded} cm</td>
      <td>${rounded.HsRedRounded.toFixed(1)} m</td>
    </tr>
  </table>
  <p><strong>Freeboard Mark (25% LOA = ${wolfson.freeboardMarkPositionM.toFixed(2)} m forward from stern):</strong>
    ${deckType === 'decked'
      ? `Hourglass mark: ${fRedMm} mm down from deck edge, height ${fRedMm} mm, width ${Math.round(fRedMm * 0.5)} mm.`
      : `Inverted triangle mark: ${fRedMm} mm down from gunwale, height ${Math.round(fRedMm * 0.5)} mm, width ${Math.round(fRedMm * 0.25)} mm.`}</p>
  <div class="note">
    <strong>Simple efforts for maintaining stability (MGN 526 §3 &amp; Appendix 2):</strong>
    <ul>
      <li>Bring warp as low and far inboard as possible; close watertight doors/hatches; crew wear PFDs before freeing snags.</li>
      <li>Stop lifting immediately if freeboard drops below 50% of upright freeboard or deck edge immerses.</li>
      <li>Keep scuppers and freeing ports open and unobstructed; use longitudinal pound boards for deck catch.</li>
    </ul>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stability-notice-${boat.id}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-navy-900 border-2 border-slate-800 dark:border-slate-600 rounded-2xl p-4 space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 dark:border-slate-600 pb-2">
        <div>
          <h3 className="text-base font-extrabold tracking-wide uppercase m-0">
            Wheelhouse Stability Notice (MGN 526 F)
          </h3>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 m-0">
            {boat.name} • LOA {boat.L.toFixed(2)} m • Beam {boat.B.toFixed(2)} m • {deckType === 'open' ? 'Open Vessel (No Green Zone)' : 'Decked Vessel'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-xs font-semibold flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={handleDownloadNoticeHTML}
            className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-sky-700"
          >
            <Download className="w-3.5 h-3.5" /> Export Notice
          </button>
        </div>
      </div>

      {/* Authentic Traffic-Light Table (MGN 526 Appendix 1 Figs 2 & 3) */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse border border-slate-800 dark:border-slate-600">
          <thead>
            <tr className="bg-slate-100 dark:bg-navy-800">
              <th className="border border-slate-800 dark:border-slate-600 p-2 text-left">Loading &amp; Lifting Guidance</th>
              <th className="border border-slate-800 dark:border-slate-600 p-2 text-center">Safety Zone</th>
              <th className="border border-slate-800 dark:border-slate-600 p-2 text-center">Minimum Freeboard</th>
              <th className="border border-slate-800 dark:border-slate-600 p-2 text-center">Max Sea State (Hs)</th>
            </tr>
          </thead>
          <tbody>
            {deckType === 'decked' && (
              <tr>
                <td className="border border-slate-800 dark:border-slate-600 p-2">
                  Good margin of residual freeboard (waterline below mark)
                </td>
                <td className="border border-slate-800 dark:border-slate-600 p-2 text-center bg-emerald-500 text-slate-950 font-bold">
                  Good margin of safety
                </td>
                <td className="border border-slate-800 dark:border-slate-600 p-2 text-center font-semibold">
                  At least {rounded.FAmberCmRounded} cm
                </td>
                <td className="border border-slate-800 dark:border-slate-600 p-2 text-center">
                  All but extreme
                </td>
              </tr>
            )}
            <tr>
              <td className="border border-slate-800 dark:border-slate-600 p-2">
                {deckType === 'open'
                  ? `Even with freeboard ≥ ${rounded.FRedCmRounded} cm, swamping by wave action may be a hazard`
                  : `Loading or lifting reduces freeboard below ${rounded.FAmberCmRounded} cm (waterline within mark)`}
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center bg-amber-400 text-slate-950 font-bold">
                Low level of safety
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center font-semibold">
                {deckType === 'open'
                  ? `At least ${rounded.FRedCmRounded} cm`
                  : `${rounded.FRedCmRounded} to ${rounded.FAmberCmRounded} cm`}
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center font-bold">
                {rounded.HsAmberRounded.toFixed(1)} m
              </td>
            </tr>
            <tr>
              <td className="border border-slate-800 dark:border-slate-600 p-2">
                Excessive loading or lifting reduces freeboard to less than {rounded.FRedCmRounded} cm (waterline above mark)
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center bg-red-600 text-white font-bold">
                Danger of capsize
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center font-semibold">
                Less than {rounded.FRedCmRounded} cm
              </td>
              <td className="border border-slate-800 dark:border-slate-600 p-2 text-center font-bold">
                {rounded.HsRedRounded.toFixed(1)} m
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Exact Millimeter Paint Mark Specs */}
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-300 dark:border-navy-700 text-xs space-y-1">
        <div className="font-bold">
          Freeboard Guidance Mark ({deckType === 'decked' ? 'Hourglass' : 'Inverted Triangle'}) at{' '}
          {wolfson.freeboardMarkPositionM.toFixed(2)} m from stern (25% LOA):
        </div>
        {deckType === 'decked' ? (
          <div>
            Top edge <strong>{fRedMm} mm</strong> below deck at side • Mark height <strong>{fRedMm} mm</strong> • Width{' '}
            <strong>{Math.round(fRedMm * 0.5)} mm</strong> (total F_amber = {fAmberMm} mm)
          </div>
        ) : (
          <div>
            Top edge <strong>{fRedMm} mm</strong> below top of gunwale • Triangle height{' '}
            <strong>{Math.round(fRedMm * 0.5)} mm</strong> • Base width <strong>{Math.round(fRedMm * 0.25)} mm</strong>
          </div>
        )}
      </div>

      {/* Simple Efforts for Maintaining Stability (Appendix 2, p. 27) */}
      <div className="p-3 rounded-xl border border-slate-300 dark:border-navy-700 text-xs space-y-1">
        <div className="font-bold uppercase tracking-wide">Simple Efforts for Maintaining Stability</div>
        <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-slate-300 m-0">
          <li>Keep warp low &amp; inboard; close all watertight doors/hatches; crew wear PFDs before freeing snags.</li>
          <li>Stop lifting immediately if freeboard drops below 50% of upright freeboard or deck edge immerses.</li>
          <li>Keep scuppers/freeing ports clear; use longitudinal pound boards or hopper dividers for catch on deck.</li>
          <li>Vessel may become unsafe if taller derricks, bigger winches, or extra top weight are fitted without re-check.</li>
        </ul>
      </div>
    </div>
  );
}
