import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Undo2 } from 'lucide-react';

interface KanaCanvasProps {
  character: string;
  scriptLabel: string;
}

interface Point {
  x: number;
  y: number;
}

export function KanaCanvas({ character, scriptLabel }: KanaCanvasProps) {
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

    if (width === 0 || height === 0) return;

    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // 4-quadrant dashed guide grid
    ctx.save();
    ctx.strokeStyle = '#9ACCF0';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.restore();

    // Faint trace guide character centered inside box
    if (showGuide) {
      ctx.save();
      ctx.fillStyle = 'rgba(2, 132, 199, 0.16)';
      const fontScale = character.length > 1 ? 0.44 : 0.72;
      ctx.font = `700 ${Math.floor(width * fontScale)}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(character, width / 2, height / 2 + width * 0.025);
      ctx.restore();
    }

    // Completed & active strokes
    ctx.save();
    ctx.strokeStyle = '#0F2942';
    ctx.lineWidth = Math.max(8, Math.floor(width * 0.036));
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
  }, [character, showGuide]);

  // Reset strokes cleanly when switching to a different Kana character
  useEffect(() => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setDrawnCount(0);
    redraw();
  }, [character, redraw]);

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
    <div className="space-y-3.5 rounded-2xl border border-[#CFE5F7] bg-[#F8FBFE] p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0F2942] dark:text-slate-100">
          Kanvas Latihan Menulis
        </span>
        <span className="text-[#4F6E8C] tabular-nums dark:text-slate-400">
          Goresan:{' '}
          <strong className="text-[#0F2942] dark:text-slate-100">
            {drawnCount}
          </strong>
        </span>
      </div>

      <div className="mx-auto w-full max-w-[270px]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label={`Area latihan menulis ${scriptLabel} ${character}`}
          className="aspect-square w-full touch-none cursor-crosshair rounded-2xl border-2 border-[#9ACCF0] bg-white shadow-inner dark:border-sky-500/60"
        />
      </div>

      <p className="text-center text-[11px] text-[#4F6E8C] dark:text-slate-400">
        Gunakan jari, stylus, atau mouse untuk menjiplak huruf di dalam kotak.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3.5 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-700"
        >
          {showGuide ? (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Sembunyikan Bayangan Huruf
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Tampilkan Bayangan Huruf
            </>
          )}
        </button>

        <button
          type="button"
          disabled={drawnCount === 0}
          onClick={handleUndo}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-medium text-[#294B6A] transition-colors hover:bg-[#EAF4FC] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Urungkan
        </button>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Hapus / Ulangi
        </button>
      </div>
    </div>
  );
}
