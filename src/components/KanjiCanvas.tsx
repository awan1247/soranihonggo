import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Undo2 } from 'lucide-react';

interface KanjiCanvasProps {
  character: string;
  strokeCount: number;
  accentColor?: 'merah' | 'hijau';
}

interface Point {
  x: number;
  y: number;
}

export function KanjiCanvas({
  character,
  strokeCount,
  accentColor = 'merah',
}: KanjiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const currentStrokeRef = useRef<Point[] | null>(null);

  const [showGuide, setShowGuide] = useState(true);
  const [drawnCount, setDrawnCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // 4-quadrant dashed guide grid
    ctx.save();
    ctx.strokeStyle = '#9ACCF0';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.restore();

    // Subtle trace guide character
    if (showGuide) {
      ctx.save();
      ctx.fillStyle =
        accentColor === 'merah'
          ? 'rgba(185, 28, 28, 0.14)'
          : 'rgba(4, 120, 87, 0.14)';
      ctx.font = `700 ${Math.floor(width * 0.72)}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(character, width / 2, height / 2 + width * 0.03);
      ctx.restore();
    }

    // Draw all completed strokes
    ctx.save();
    ctx.strokeStyle = '#0F2942';
    ctx.lineWidth = Math.max(7, Math.floor(width * 0.032));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawStroke = (pts: Point[]) => {
      if (pts.length === 0) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
      } else {
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
      }
      ctx.stroke();
    };

    strokesRef.current.forEach(drawStroke);
    if (currentStrokeRef.current) {
      drawStroke(currentStrokeRef.current);
    }
    ctx.restore();
  }, [accentColor, character, showGuide]);

  useEffect(() => {
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [redraw]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    currentStrokeRef.current = [getPoint(e)];
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    currentStrokeRef.current.push(getPoint(e));
    redraw();
  };

  const handlePointerEnd = () => {
    if (!currentStrokeRef.current) return;
    if (currentStrokeRef.current.length > 0) {
      strokesRef.current.push(currentStrokeRef.current);
      setDrawnCount(strokesRef.current.length);
    }
    currentStrokeRef.current = null;
    redraw();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setDrawnCount(strokesRef.current.length);
    redraw();
  };

  const handleClear = () => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setDrawnCount(0);
    redraw();
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[#CFE5F7] bg-[#F8FBFE] p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0F2942] dark:text-slate-100">
          Latihan Menulis (Canvas)
        </span>
        <span className="text-[#4F6E8C] tabular-nums dark:text-slate-400">
          Goresan Anda:{' '}
          <strong className="text-[#0F2942] dark:text-slate-100">
            {drawnCount}
          </strong>{' '}
          · Jumlah coretan (Kakusuu):{' '}
          <strong className="text-[#0284C7] dark:text-sky-400">
            {strokeCount}
          </strong>
        </span>
      </div>

      {/* Interactive Square Drawing Area */}
      <div className="mx-auto w-full max-w-[260px]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label={`Area latihan menulis kanji ${character}`}
          className="aspect-square w-full touch-none cursor-crosshair rounded-2xl border-2 border-[#9ACCF0] bg-white shadow-inner dark:border-sky-500/60"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#0369A1] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-700"
        >
          {showGuide ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Sembunyikan Bayangan
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Tampilkan Bayangan
            </>
          )}
        </button>

        <button
          type="button"
          disabled={drawnCount === 0}
          onClick={handleUndo}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-medium text-[#294B6A] hover:bg-[#EAF4FC] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Urungkan
        </button>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Hapus / Ulangi
        </button>
      </div>
    </div>
  );
}
