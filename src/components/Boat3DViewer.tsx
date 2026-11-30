/**
 * NeerVahak - Boat Viewer
 * 2.5D Canvas visualization with physics feedback
 */

import { useRef, useEffect, useState, useMemo } from 'react';
import type { BoatSpec, PhysicsResult, LoadState } from '../engine/types';
import { Ship } from 'lucide-react';

export function Boat3DViewer({
  boat,
  physics,
  load,
  className = '',
  currentLanguage,
}: {
  boat: BoatSpec;
  physics: PhysicsResult;
  load: LoadState;
  className?: string;
  currentLanguage?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [heelAngle, setHeelAngle] = useState(0);

  // Calculate visual draft based on displacement
  const visualDraft = useMemo(() => {
    const baseDraft = boat.T;
    const loadFactor = load.totalWeight / (boat.L * boat.B * boat.Cb * 1.025 * 100) || 0;
    return Math.min(baseDraft * 1.3, baseDraft + loadFactor * 0.1);
  }, [boat, load]);

  // Compute heel angle based on stability
  useEffect(() => {
    const targetHeel = physics.GM < boat.GM_caution ? 10 : 0;
    setHeelAngle(prev => prev + (targetHeel - prev) * 0.05);
  }, [physics.GM, boat.GM_caution]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      draw(ctx, rect.width, rect.height);
    };

    resize();
    window.addEventListener('resize', resize);

    const animationId = requestAnimationFrame(() => draw(ctx, canvas.width, canvas.height));

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, [boat, physics, load, heelAngle, visualDraft]);

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    // Clear with water blue gradient
    const gradient = ctx.createLinearGradient(0, height, 0, height * 0.7);
    gradient.addColorStop(0, '#0077be');
    gradient.addColorStop(1, '#005588');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Waterline
    const waterlineY = height * 0.65 - visualDraft * 80;
    ctx.strokeStyle = '#003366';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, waterlineY);
    ctx.lineTo(width, waterlineY);
    ctx.stroke();

    // Boat hull (side view)
    const cx = width / 2;
    const scale = Math.min(width, height) * 0.0025;

    ctx.save();
    ctx.translate(cx, waterlineY);
    ctx.rotate(heelAngle * Math.PI / 180);

    // Draw hull outline
    ctx.beginPath();
    const halfL = boat.L * scale * 0.45;
    const halfB = boat.B * scale * 0.35;
    const T = boat.T * scale;

    // Start at deck
    ctx.moveTo(0, -halfB);
    // Bow
    ctx.lineTo(-halfL, -T);
    // Stern
    ctx.lineTo(halfL, -T);
    // Bottom
    ctx.lineTo(0, -T + T * 0.3);
    ctx.closePath();

    // Fill hull
    ctx.fillStyle = '#8B4513';
    ctx.fill();

    // Stroke hull
    ctx.strokeStyle = '#5D3A1A';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw cargo items
    load.items.forEach((item, idx) => {
      drawCargoItem(ctx, item, scale, idx);
    });

    ctx.restore();

    // GM indicator
    if (physics.GM > 0) {
      drawGMIndicator(ctx, cx, waterlineY, scale, physics);
    }

    // Verdict
    drawVerdict(ctx, width, physics);
  };

  const drawCargoItem = (
    ctx: CanvasRenderingContext2D,
    item: any,
    scale: number,
    idx: number
  ) => {
    const boatHalf = Math.abs(boat.L) * scale * 0.45;
    const boatDepth = Math.abs(boat.T) * scale;
    const x = item.position.x * Math.abs(boat.L) * scale * 0.3;
    const yBase = -boatDepth - Math.abs(item.position.z) * scale * 0.3;

    const colors: Record<string, string> = {
      catch: '#8B4513',
      crew: '#DEB887',
      fuel: '#FFD700',
      gear: '#696969',
      ice: '#ADD8E6',
    };

    ctx.fillStyle = colors[item.type] || '#888';
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;

    const size = item.totalWeight > 0 ? Math.sqrt(item.totalWeight) * 0.5 : 3;
    ctx.fillRect(x - size, yBase - 2.5, size * 2, 5);
    ctx.strokeRect(x - size, yBase - 2.5, size * 2, 5);
  };

  const drawGMIndicator = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    waterlineY: number,
    scale: number,
    physics: PhysicsResult
  ) => {
    const color = physics.verdict === 'safe' ? '#059669' : physics.verdict === 'caution' ? '#d97706' : '#dc2626';
    const keelY = 0;
    const metacenterY = keelY - (physics.KB + physics.BM) * scale;

    // Vertical line
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, keelY);
    ctx.lineTo(0, metacenterY);
    ctx.stroke();

    // Metacenter marker
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, metacenterY, 4, 0, Math.PI * 2);
    ctx.fill();

    // GM value
    ctx.fillStyle = color;
    ctx.font = '12px Inter';
    ctx.textAlign = 'left';
    ctx.fillText(`GM: ${physics.GM.toFixed(2)}m`, 5, -metacenterY - 5);
  };

  const drawVerdict = (
    ctx: CanvasRenderingContext2D,
    width: number,
    physics: PhysicsResult
  ) => {
    const color = physics.verdict === 'safe' ? '#059669' : physics.verdict === 'caution' ? '#d97706' : '#dc2626';
    const verdictText = physics.verdict.toUpperCase();

    ctx.fillStyle = color;
    ctx.font = 'bold 16px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`${verdictText} - ${physics.GM.toFixed(2)}m`, width / 2, 30);
  };

  return (
    <div className={`relative aspect-video rounded-xl overflow-hidden bg-bg-light dark:bg-bg-dark ${className}`}>
      <canvas ref={canvasRef} className="w-full h-full" />

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex justify-center items-center">
        <div className="bg-black/50 dark:bg-white/10 rounded-xl px-4 py-2 text-white text-sm text-center">
          <div className="flex items-center justify-center gap-2">
            <Ship className="w-4 h-4" />
            <span className="font-semibold">{boat.name}</span>
          </div>
          <div className="mt-1">GM: {physics.GM.toFixed(2)}m • Roll: {physics.rollPeriod.toFixed(1)}s</div>
          <div className="text-xs opacity-90">Confidence: {Math.round(physics.confidence * 100)}%</div>
        </div>
      </div>
    </div>
  );
}