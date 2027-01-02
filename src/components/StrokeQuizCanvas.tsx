import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Lock } from 'lucide-react';
import {
  evaluateStroke,
  fetchKanjiVG,
  type KanjiVGData,
  type StrokePoint,
} from '../utils/kanjiVG';

export interface StrokeQuizBoxResult {
  mistakes: number;
  usedHint: boolean;
}

interface StrokeQuizCanvasProps {
  character: string;
  boxIndex: number;
  totalBoxes: number;
  status: 'locked' | 'active' | 'done';
  sizeClass: string;
  forceHint?: boolean;
  resetToken: number;
  replayToken: number;
  onStrokeFeedback?: (info: {
    boxIndex: number;
    ok: boolean;
    reason?: 'short' | 'direction' | 'position' | 'shape';
    consecutiveMistakes: number;
    hintShown: boolean;
    strokeNumber: number;
    totalStrokes: number;
  }) => void;
  onComplete: (result: StrokeQuizBoxResult) => void;
}

const REASON_LABEL: Record<string, string> = {
  short: 'Terlalu pendek',
  direction: 'Arah terbalik',
  position: 'Posisi meleset',
  shape: 'Bentuk kurang tepat',
};

export function StrokeQuizCanvas({
  character,
  boxIndex,
  totalBoxes,
  status,
  sizeClass,
  forceHint = false,
  resetToken,
  replayToken,
  onStrokeFeedback,
  onComplete,
}: StrokeQuizCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const liveStrokeRef = useRef<StrokePoint[]>([]);
  const rafRef = useRef<number | null>(null);
  const completedCalledRef = useRef(false);

  const [svgData, setSvgData] = useState<KanjiVGData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [completedCount, setCompletedCount] = useState(0);
  const [livePoints, setLivePoints] = useState<StrokePoint[]>([]);
  const [wrongFlash, setWrongFlash] = useState<StrokePoint[] | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [wrongReason, setWrongReason] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [consecutiveMistakes, setConsecutiveMistakes] = useState(0);
  const [showGhostHint, setShowGhostHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);

  // Replay animation state after completion
  const [animIdx, setAnimIdx] = useState(-1);
  const [animProgress, setAnimProgress] = useState(0);

  const stopAnim = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAnimIdx(-1);
    setAnimProgress(0);
  }, []);

  // Load KanjiVG SVG data for this box's character
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    void fetchKanjiVG(character).then((data) => {
      if (cancelled) return;
      if (!data) {
        setLoadFailed(true);
        setSvgData(null);
      } else {
        setSvgData(data);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [character]);

  // Reset box state when character or resetToken changes
  useEffect(() => {
    stopAnim();
    completedCalledRef.current = false;
    drawingRef.current = false;
    liveStrokeRef.current = [];
    setCompletedCount(0);
    setLivePoints([]);
    setWrongFlash(null);
    setWrongReason(null);
    setMistakes(0);
    setConsecutiveMistakes(0);
    setShowGhostHint(false);
    setUsedHint(false);
  }, [character, resetToken, stopAnim]);

  // Honor manual hint request from parent toolbar
  useEffect(() => {
    if (forceHint && status === 'active') {
      setShowGhostHint(true);
      setUsedHint(true);
    }
  }, [forceHint, status]);

  // Clean up timers/raf on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Replay stroke order animation when replayToken increments on completed boxes
  useEffect(() => {
    if (replayToken <= 0 || !svgData || svgData.strokes.length === 0) return;
    stopAnim();

    let idx = 0;
    let start = performance.now();
    const total = svgData.strokes.length;

    const tick = (now: number) => {
      const s = svgData.strokes[idx];
      if (!s) {
        stopAnim();
        return;
      }
      const dur = Math.min(620, Math.max(300, s.length * 8));
      const pause = 120;
      const elapsed = now - start;

      if (elapsed <= dur) {
        setAnimIdx(idx);
        setAnimProgress(Math.min(1, elapsed / dur));
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      if (elapsed <= dur + pause) {
        setAnimIdx(idx);
        setAnimProgress(1);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      idx += 1;
      if (idx >= total) {
        stopAnim();
        return;
      }
      start = now;
      setAnimIdx(idx);
      setAnimProgress(0);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [replayToken, svgData, stopAnim]);

  const toSvgCoords = (e: React.PointerEvent<SVGSVGElement>): StrokePoint => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 109;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 109;
    return {
      x: Math.min(109, Math.max(0, x)),
      y: Math.min(109, Math.max(0, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (status !== 'active' || loading || !svgData || completedCalledRef.current) {
      return;
    }
    if (completedCount >= svgData.strokes.length) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = toSvgCoords(e);
    liveStrokeRef.current = [pt];
    setLivePoints([pt]);
    setWrongFlash(null);
    setWrongReason(null);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    const pt = toSvgCoords(e);
    liveStrokeRef.current.push(pt);
    setLivePoints([...liveStrokeRef.current]);
  };

  const handlePointerEnd = () => {
    if (!drawingRef.current || !svgData) return;
    drawingRef.current = false;
    const strokePts = [...liveStrokeRef.current];
    liveStrokeRef.current = [];
    setLivePoints([]);

    const targetStroke = svgData.strokes[completedCount];
    if (!targetStroke) return;

    const evaluation = evaluateStroke(strokePts, targetStroke);

    if (evaluation.ok) {
      const nextCompleted = completedCount + 1;
      setCompletedCount(nextCompleted);
      setConsecutiveMistakes(0);
      setShowGhostHint(false);
      setWrongFlash(null);
      setWrongReason(null);

      onStrokeFeedback?.({
        boxIndex,
        ok: true,
        consecutiveMistakes: 0,
        hintShown: false,
        strokeNumber: nextCompleted,
        totalStrokes: svgData.strokes.length,
      });

      if (nextCompleted >= svgData.strokes.length && !completedCalledRef.current) {
        completedCalledRef.current = true;
        onComplete({ mistakes, usedHint });
      }
    } else {
      const nextMistakes = mistakes + 1;
      const nextConsecutive = consecutiveMistakes + 1;
      const triggerHint = nextConsecutive >= 2;
      setMistakes(nextMistakes);
      setConsecutiveMistakes(nextConsecutive);
      setShakeKey((k) => k + 1);
      setWrongFlash(strokePts);
      setWrongReason(evaluation.reason ? REASON_LABEL[evaluation.reason] : 'Kurang tepat');

      if (triggerHint) {
        setShowGhostHint(true);
        setUsedHint(true);
      }

      onStrokeFeedback?.({
        boxIndex,
        ok: false,
        reason: evaluation.reason,
        consecutiveMistakes: nextConsecutive,
        hintShown: triggerHint,
        strokeNumber: completedCount + 1,
        totalStrokes: svgData.strokes.length,
      });

      window.setTimeout(() => {
        setWrongFlash((curr) => (curr === strokePts ? null : curr));
      }, 520);
    }
  };

  const toPolylineAttr = (pts: StrokePoint[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const currentHintStroke =
    status === 'active' && showGhostHint && svgData
      ? svgData.strokes[completedCount]
      : undefined;

  const isDone = status === 'done';
  const isActive = status === 'active';
  const isLocked = status === 'locked';

  const borderClass = isDone
    ? 'border-emerald-400 bg-emerald-50/40 dark:border-emerald-500/70 dark:bg-emerald-950/25'
    : wrongFlash
      ? 'border-rose-400 bg-rose-50/50 dark:border-rose-500/70 dark:bg-rose-950/25'
      : isActive
        ? 'border-[#0284C7] bg-white shadow-md shadow-sky-900/10 ring-2 ring-[#0284C7]/20 dark:border-sky-400 dark:bg-slate-900 dark:ring-sky-500/20'
        : 'border-[#CFE5F7] bg-[#F1F6FB]/80 opacity-75 dark:border-slate-700 dark:bg-slate-800/60';

  return (
    <div className={`flex flex-col items-center gap-1.5 ${sizeClass}`}>
      {/* Box label */}
      <div className="flex w-full items-center justify-between gap-1 px-0.5 text-[10px] font-semibold">
        <span
          className={
            isDone
              ? 'text-emerald-700 dark:text-emerald-300'
              : isActive
                ? 'text-[#0284C7] dark:text-sky-300'
                : 'text-[#4F6E8C] dark:text-slate-400'
          }
        >
          {totalBoxes > 1 ? `Kotak ${boxIndex + 1}` : 'Kanji'}
        </span>
        {svgData && (
          <span className="tabular-nums text-[#4F6E8C] dark:text-slate-400">
            {isDone ? svgData.strokes.length : completedCount}/{svgData.strokes.length}
          </span>
        )}
      </div>

      {/* Interactive SVG Canvas */}
      <div
        key={shakeKey > 0 && wrongFlash ? `shake-${shakeKey}` : 'steady'}
        className={`relative aspect-square w-full overflow-hidden rounded-2xl border-2 transition-colors ${borderClass} ${
          wrongFlash ? 'animate-stroke-shake' : ''
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 109 109"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label={`Kanvas kuis menulis kotak ${boxIndex + 1}`}
          className={`h-full w-full touch-none select-none ${
            isActive && !loading && svgData ? 'cursor-crosshair' : 'cursor-default'
          }`}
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
            opacity="0.7"
          />
          <line
            x1="0"
            y1="54.5"
            x2="109"
            y2="54.5"
            stroke="#9ACCF0"
            strokeWidth="0.9"
            strokeDasharray="3.5 3.5"
            opacity="0.7"
          />

          {/* Ghost hint stroke after 2 consecutive mistakes (or manual hint) */}
          {currentHintStroke && (
            <g className="animate-pulse">
              <path
                d={currentHintStroke.d}
                fill="none"
                stroke="#0284C7"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 4"
                opacity="0.58"
              />
              {currentHintStroke.points[0] && (
                <circle
                  cx={currentHintStroke.points[0].x}
                  cy={currentHintStroke.points[0].y}
                  r="4.2"
                  fill="#0284C7"
                  opacity="0.85"
                />
              )}
              <text
                x={currentHintStroke.numPos.x}
                y={currentHintStroke.numPos.y}
                fontSize="8.5"
                fontWeight="700"
                fill="#0369A1"
              >
                {currentHintStroke.index}
              </text>
            </g>
          )}

          {/* Locked completed strokes */}
          {svgData &&
            animIdx < 0 &&
            svgData.strokes.slice(0, isDone ? svgData.strokes.length : completedCount).map((s) => (
              <path
                key={`done-${s.id}`}
                d={s.d}
                fill="none"
                stroke={isDone ? '#047857' : '#0F2942'}
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={isDone ? 'dark:stroke-emerald-300' : 'dark:stroke-sky-200'}
              />
            ))}

          {/* Post-completion replay animation */}
          {svgData &&
            animIdx >= 0 &&
            svgData.strokes.map((s, idx) => {
              if (idx > animIdx) return null;
              const isCurrent = idx === animIdx;
              const len = Math.max(1, s.length || 120);
              return (
                <path
                  key={`replay-${s.id}`}
                  d={s.d}
                  fill="none"
                  stroke={isCurrent ? '#0284C7' : '#047857'}
                  strokeWidth={isCurrent ? '5.4' : '4.4'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={isCurrent ? `${len}` : undefined}
                  strokeDashoffset={
                    isCurrent ? `${len * (1 - animProgress)}` : undefined
                  }
                />
              );
            })}

          {/* Brief red trace flash on wrong stroke */}
          {wrongFlash && wrongFlash.length > 0 && (
            <polyline
              points={toPolylineAttr(wrongFlash)}
              fill="none"
              stroke="#E11D48"
              strokeWidth="4.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            />
          )}

          {/* Active finger/stylus stroke */}
          {livePoints.length > 0 && (
            <polyline
              points={toPolylineAttr(livePoints)}
              fill="none"
              stroke="#0284C7"
              strokeWidth="4.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>

        {/* Loading overlay */}
        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/75 dark:bg-slate-900/75">
            <Loader2 className="h-5 w-5 animate-spin text-[#0284C7]" aria-hidden="true" />
          </div>
        )}

        {/* Locked badge on subsequent Jukugo boxes */}
        {isLocked && !loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Lock className="h-5 w-5 text-[#4F6E8C]/60 dark:text-slate-500" aria-hidden="true" />
          </div>
        )}

        {/* Done checkmark badge */}
        {isDone && (
          <span
            aria-label="Selesai"
            className="pointer-events-none absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm"
          >
            <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
          </span>
        )}

        {/* Fallback button if KanjiVG SVG cannot load offline */}
        {loadFailed && !loading && isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 p-2 text-center dark:bg-slate-900/95">
            <p className="text-[10px] font-medium text-[#4F6E8C] dark:text-slate-300">
              Data coretan belum tersedia offline.
            </p>
            <button
              type="button"
              onClick={() => {
                if (!completedCalledRef.current) {
                  completedCalledRef.current = true;
                  onComplete({ mistakes: 0, usedHint: true });
                }
              }}
              className="mt-2 rounded-lg bg-[#0284C7] px-2.5 py-1 text-[10px] font-semibold text-white"
            >
              Lewati Kotak
            </button>
          </div>
        )}
      </div>

      {/* Compact status label below box */}
      {isActive && wrongReason && (
        <span className="text-center text-[10px] font-semibold text-rose-600 dark:text-rose-400">
          {wrongReason}
        </span>
      )}
      {isActive && !wrongReason && showGhostHint && (
        <span className="text-center text-[10px] font-semibold text-[#0284C7] dark:text-sky-300">
          Ikuti garis putus-putus
        </span>
      )}
    </div>
  );
}
