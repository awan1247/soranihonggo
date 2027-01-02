import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Hash,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Undo2,
} from 'lucide-react';
import { fetchKanjiVG, type KanjiVGData } from '../utils/kanjiVG';

interface Point {
  x: number;
  y: number;
}

interface StrokePracticeCanvasProps {
  character: string;
  title: string;
  ariaLabel: string;
  strokeCountHint?: number;
  accent?: 'sky' | 'merah' | 'hijau';
  helperText?: string;
}

const ACCENT_STYLES = {
  sky: {
    guideStroke: 'rgba(2, 132, 199, 0.24)',
    guideText: 'rgba(2, 132, 199, 0.16)',
    animActive: '#0284C7',
    animDone: '#0369A1',
    numColor: '#0369A1',
    btnActive: 'bg-[#0284C7] text-white',
    border: 'border-[#9ACCF0] dark:border-sky-500/60',
  },
  merah: {
    guideStroke: 'rgba(185, 28, 28, 0.22)',
    guideText: 'rgba(185, 28, 28, 0.14)',
    animActive: '#DC2626',
    animDone: '#991B1B',
    numColor: '#B91C1C',
    btnActive: 'bg-[#BE123C] text-white',
    border: 'border-[#FDA4AF] dark:border-rose-500/60',
  },
  hijau: {
    guideStroke: 'rgba(4, 120, 87, 0.22)',
    guideText: 'rgba(4, 120, 87, 0.14)',
    animActive: '#059669',
    animDone: '#047857',
    numColor: '#047857',
    btnActive: 'bg-[#059669] text-white',
    border: 'border-[#6EE7B7] dark:border-emerald-500/60',
  },
};

export function StrokePracticeCanvas({
  character,
  title,
  ariaLabel,
  strokeCountHint,
  accent = 'sky',
  helperText = 'Gunakan jari, stylus, atau mouse untuk menjiplak mengikuti nomor urutan goresan.',
}: StrokePracticeCanvasProps) {
  const chars = useMemo(() => Array.from(character.trim()), [character]);
  const [activeCharIdx, setActiveCharIdx] = useState(0);
  const currentChar = chars[activeCharIdx] ?? chars[0] ?? '';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const currentStrokeRef = useRef<Point[] | null>(null);
  const rafRef = useRef<number | null>(null);

  const [showGuide, setShowGuide] = useState(true);
  const [showNumbers, setShowNumbers] = useState(true);
  const [drawnCount, setDrawnCount] = useState(0);

  const [svgData, setSvgData] = useState<KanjiVGData | null>(null);
  const [loadingSvg, setLoadingSvg] = useState(false);

  // Animation state: animStrokeIdx = index currently drawing (-1 when idle)
  const [isAnimating, setIsAnimating] = useState(false);
  const [animStrokeIdx, setAnimStrokeIdx] = useState(-1);
  const [animProgress, setAnimProgress] = useState(0);

  const style = ACCENT_STYLES[accent];

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsAnimating(false);
    setAnimStrokeIdx(-1);
    setAnimProgress(0);
  }, []);

  // Reset selected char index whenever parent character changes
  useEffect(() => {
    setActiveCharIdx(0);
  }, [character]);

  // Load KanjiVG SVG data for the active character
  useEffect(() => {
    stopAnimation();
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setDrawnCount(0);

    if (!currentChar) {
      setSvgData(null);
      return;
    }

    let cancelled = false;
    setLoadingSvg(true);
    void fetchKanjiVG(currentChar).then((data) => {
      if (cancelled) return;
      setSvgData(data);
      setLoadingSvg(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currentChar, stopAnimation]);

  // Clean up animation frame on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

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

    // Fallback font trace guide when KanjiVG SVG is unavailable
    if (showGuide && !svgData && currentChar) {
      ctx.save();
      ctx.fillStyle = style.guideText;
      ctx.font = `700 ${Math.floor(width * 0.72)}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentChar, width / 2, height / 2 + width * 0.025);
      ctx.restore();
    }

    // User strokes
    ctx.save();
    ctx.strokeStyle = '#0F2942';
    ctx.lineWidth = Math.max(7, Math.floor(width * 0.033));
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
  }, [currentChar, showGuide, style.guideText, svgData]);

  useEffect(() => {
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [redraw]);

  const handlePlayAnimation = () => {
    if (isAnimating) {
      stopAnimation();
      return;
    }
    if (!svgData || svgData.strokes.length === 0) return;

    setIsAnimating(true);
    setAnimStrokeIdx(0);
    setAnimProgress(0);

    let idx = 0;
    let strokeStartTime = performance.now();
    const total = svgData.strokes.length;

    const tick = (now: number) => {
      const s = svgData.strokes[idx];
      if (!s) {
        stopAnimation();
        return;
      }
      // Duration scales subtly with stroke length for natural brush pacing
      const strokeDuration = Math.min(720, Math.max(360, s.length * 10));
      const pauseDuration = 170;
      const elapsed = now - strokeStartTime;

      if (elapsed <= strokeDuration) {
        const p = Math.min(1, elapsed / strokeDuration);
        setAnimStrokeIdx(idx);
        setAnimProgress(p);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (elapsed <= strokeDuration + pauseDuration) {
        setAnimStrokeIdx(idx);
        setAnimProgress(1);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      idx += 1;
      if (idx >= total) {
        // Hold final state briefly before finishing
        setIsAnimating(false);
        setAnimStrokeIdx(total);
        setAnimProgress(1);
        rafRef.current = null;
        return;
      }
      strokeStartTime = now;
      setAnimStrokeIdx(idx);
      setAnimProgress(0);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isAnimating) stopAnimation();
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
    stopAnimation();
    strokesRef.current = [];
    currentStrokeRef.current = null;
    setDrawnCount(0);
    redraw();
  };

  const totalStrokes = svgData?.strokes.length ?? strokeCountHint;

  return (
    <div className="space-y-3 rounded-2xl border border-[#CFE5F7] bg-[#F8FBFE] p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0F2942] dark:text-slate-100">
          {title}
        </span>
        <span className="text-[#4F6E8C] tabular-nums dark:text-slate-400">
          Goresan:{' '}
          <strong className="text-[#0F2942] dark:text-slate-100">
            {drawnCount}
          </strong>
          {totalStrokes ? (
            <>
              {' '}
              · Urutan:{' '}
              <strong className="text-[#0284C7] dark:text-sky-400">
                {totalStrokes} coretan
              </strong>
            </>
          ) : null}
        </span>
      </div>

      {/* Switcher for 2-character Kana combinations (Yoon) */}
      {chars.length > 1 && (
        <div className="flex items-center justify-center gap-2">
          <span className="text-[11px] text-[#4F6E8C] dark:text-slate-400">
            Pilih huruf:
          </span>
          {chars.map((ch, idx) => (
            <button
              key={`${ch}-${idx}`}
              type="button"
              onClick={() => setActiveCharIdx(idx)}
              className={`font-jp flex h-9 min-w-[38px] items-center justify-center rounded-xl border px-3 text-base font-bold transition-colors ${
                idx === activeCharIdx
                  ? 'border-[#0284C7] bg-[#0284C7] text-white'
                  : 'border-[#CFE5F7] bg-white text-[#0F2942] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      )}

      {/* Square Drawing Frame with KanjiVG SVG Stroke Order Overlay */}
      <div className="relative mx-auto w-full max-w-[268px]">
        <div
          className={`relative aspect-square w-full overflow-hidden rounded-2xl border-2 bg-white shadow-inner ${style.border}`}
        >
          {/* Background SVG: Grid, KanjiVG Guide Paths, Animation, Stroke Numbers */}
          <svg
            viewBox="0 0 109 109"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full select-none"
          >
            {/* 4-quadrant dashed guide grid */}
            <line
              x1="54.5"
              y1="0"
              x2="54.5"
              y2="109"
              stroke="#9ACCF0"
              strokeWidth="0.9"
              strokeDasharray="3.5 3.5"
            />
            <line
              x1="0"
              y1="54.5"
              x2="109"
              y2="54.5"
              stroke="#9ACCF0"
              strokeWidth="0.9"
              strokeDasharray="3.5 3.5"
            />

            {/* Faint KanjiVG vector stroke paths */}
            {showGuide &&
              svgData?.strokes.map((s) => (
                <path
                  key={`guide-${s.id}`}
                  d={s.d}
                  fill="none"
                  stroke={style.guideStroke}
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

            {/* Animated Stroke Order Playback */}
            {animStrokeIdx >= 0 &&
              svgData?.strokes.map((s, idx) => {
                if (idx > animStrokeIdx) return null;
                const isCurrent = isAnimating && idx === animStrokeIdx;
                const len = Math.max(1, s.length || 120);
                return (
                  <path
                    key={`anim-${s.id}`}
                    d={s.d}
                    fill="none"
                    stroke={isCurrent ? style.animActive : style.animDone}
                    strokeWidth={isCurrent ? '5.2' : '4.2'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={isCurrent ? `${len}` : undefined}
                    strokeDashoffset={
                      isCurrent ? `${len * (1 - animProgress)}` : undefined
                    }
                  />
                );
              })}

            {/* Stroke Order Numbers (1, 2, 3...) */}
            {showNumbers &&
              svgData?.strokes.map((s, idx) => {
                const isHighlighted = isAnimating && idx === animStrokeIdx;
                return (
                  <text
                    key={`num-${s.id}`}
                    x={s.numPos.x}
                    y={s.numPos.y}
                    fontSize={isHighlighted ? '9.5' : '7.4'}
                    fontWeight="700"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                    fill={isHighlighted ? style.animActive : style.numColor}
                    opacity={isHighlighted ? 1 : 0.85}
                  >
                    {s.index}
                  </text>
                );
              })}
          </svg>

          {/* Interactive Drawing Canvas */}
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            aria-label={`${ariaLabel} ${currentChar}`}
            className="relative z-10 h-full w-full touch-none cursor-crosshair"
          />

          {/* Subtle loading indicator while fetching KanjiVG SVG */}
          {loadingSvg && (
            <span className="pointer-events-none absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-medium text-[#0369A1] shadow-sm">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Memuat urutan...
            </span>
          )}

          {/* Active stroke badge while animating */}
          {isAnimating && svgData && animStrokeIdx >= 0 && animStrokeIdx < svgData.strokes.length && (
            <span className="pointer-events-none absolute bottom-2 left-2 z-20 rounded-lg bg-[#0F2942]/85 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
              Goresan {animStrokeIdx + 1} / {svgData.strokes.length}
            </span>
          )}
        </div>
      </div>

      {/* Primary Stroke Order Animation Button */}
      <button
        type="button"
        disabled={loadingSvg || !svgData}
        onClick={handlePlayAnimation}
        className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors disabled:opacity-50 ${
          isAnimating
            ? 'bg-[#0F2942] text-white dark:bg-slate-200 dark:text-slate-950'
            : `${style.btnActive} shadow-sm hover:opacity-95`
        }`}
      >
        {isAnimating ? (
          <>
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Hentikan Animasi</span>
          </>
        ) : (
          <>
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Putar Urutan Coretan (Animasi)</span>
          </>
        )}
      </button>

      {helperText && (
        <p className="text-center text-[11px] text-[#4F6E8C] dark:text-slate-400">
          {svgData
            ? helperText
            : loadingSvg
              ? 'Menyiapkan data urutan goresan KanjiVG...'
              : 'Mode bebas aktif (data urutan coretan sedang tidak tersedia secara offline).'}
        </p>
      )}

      {/* Secondary Canvas Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#0369A1] transition-colors hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-sky-300 dark:hover:bg-slate-700"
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

        {svgData && (
          <button
            type="button"
            onClick={() => setShowNumbers((prev) => !prev)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              showNumbers
                ? 'border-[#0284C7] bg-[#E5F1FA] text-[#0369A1] dark:border-sky-500/50 dark:bg-sky-500/20 dark:text-sky-300'
                : 'border-[#CFE5F7] bg-white text-[#4F6E8C] hover:bg-[#EAF4FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            Nomor Urutan
          </button>
        )}

        <button
          type="button"
          disabled={drawnCount === 0}
          onClick={handleUndo}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-medium text-[#294B6A] transition-colors hover:bg-[#EAF4FC] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Urungkan
        </button>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CFE5F7] bg-white px-3 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Hapus / Ulangi
        </button>
      </div>
    </div>
  );
}
