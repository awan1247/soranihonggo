export interface StrokePoint {
  x: number;
  y: number;
}

export interface KanjiVGStroke {
  index: number;
  id: string;
  d: string;
  points: StrokePoint[];
  numPos: StrokePoint;
  length: number;
}

export interface KanjiVGData {
  char: string;
  hex: string;
  strokes: KanjiVGStroke[];
}

export interface WordCharPart {
  char: string;
  isKanji: boolean;
}

const KANJIVG_CACHE_PREFIX = 'soranihongo_kvg_v1_';
const memoryCache = new Map<string, KanjiVGData>();
const inflightRequests = new Map<string, Promise<KanjiVGData | null>>();

export function charToKanjiVGHex(char: string): string {
  const cp = char.codePointAt(0);
  if (cp === undefined) return '';
  return cp.toString(16).padStart(5, '0').toLowerCase();
}

export function isKanjiChar(char: string): boolean {
  const cp = char.codePointAt(0);
  if (cp === undefined) return false;
  return (
    (cp >= 0x4e00 && cp <= 0x9fff) || // CJK Unified Ideographs
    (cp >= 0x3400 && cp <= 0x4dbf) || // Extension A
    cp === 0x3005 // Iteration mark 々
  );
}

export function extractWordParts(word: string): WordCharPart[] {
  return Array.from(word.trim()).map((char) => ({
    char,
    isKanji: isKanjiChar(char),
  }));
}

export function getKanjiVGUrl(char: string): string {
  const hex = charToKanjiVGHex(char);
  return `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`;
}

function samplePathPoints(d: string, sampleCount = 24): { points: StrokePoint[]; length: number } {
  if (typeof document === 'undefined') {
    return { points: [], length: 0 };
  }
  try {
    const svgNs = 'http://www.w3.org/2000/svg';
    const pathEl = document.createElementNS(svgNs, 'path');
    pathEl.setAttribute('d', d);
    const totalLength = pathEl.getTotalLength();
    if (!Number.isFinite(totalLength) || totalLength <= 0) {
      return { points: [], length: 0 };
    }
    const count = Math.max(8, sampleCount);
    const pts: StrokePoint[] = [];
    for (let i = 0; i <= count; i++) {
      const p = pathEl.getPointAtLength((totalLength * i) / count);
      pts.push({ x: p.x, y: p.y });
    }
    return { points: pts, length: totalLength };
  } catch {
    return { points: [], length: 0 };
  }
}

function parseNumberTransform(transform: string | null): StrokePoint | null {
  if (!transform) return null;
  const matrixMatch = transform.match(/matrix\([^)]+\s+([-\d.]+)\s+([-\d.]+)\)/i);
  if (matrixMatch) {
    const x = Number(matrixMatch[1]);
    const y = Number(matrixMatch[2]);
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
  }
  const translateMatch = transform.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/i);
  if (translateMatch) {
    const x = Number(translateMatch[1]);
    const y = Number(translateMatch[2]);
    if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
  }
  return null;
}

function parseKanjiVGSvg(char: string, hex: string, svgText: string): KanjiVGData | null {
  if (typeof DOMParser === 'undefined') return null;
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;

    // Locate paths inside StrokePaths group, or fall back to all <path> with d attr
    const strokePathsGroup = Array.from(doc.querySelectorAll('g')).find((g) => {
      const id = g.getAttribute('id') || '';
      return id.startsWith('kvg:StrokePaths_');
    });
    const pathEls = Array.from(
      (strokePathsGroup ?? doc).querySelectorAll('path[d]')
    );
    if (pathEls.length === 0) return null;

    // Locate stroke order text positions
    const numberGroup = Array.from(doc.querySelectorAll('g')).find((g) => {
      const id = g.getAttribute('id') || '';
      return id.startsWith('kvg:StrokeNumbers_');
    });
    const numberMap = new Map<number, StrokePoint>();
    if (numberGroup) {
      for (const t of Array.from(numberGroup.querySelectorAll('text'))) {
        const num = Number((t.textContent || '').trim());
        const pos = parseNumberTransform(t.getAttribute('transform'));
        if (Number.isInteger(num) && num > 0 && pos) {
          numberMap.set(num, pos);
        }
      }
    }

    const strokes: KanjiVGStroke[] = pathEls.map((el, idx) => {
      const d = (el.getAttribute('d') || '').trim();
      const id = el.getAttribute('id') || `kvg-${hex}-s${idx + 1}`;
      const { points, length } = samplePathPoints(d, 24);
      const fallbackPos = points[0]
        ? {
            x: Math.min(100, Math.max(8, points[0].x - 3)),
            y: Math.min(100, Math.max(11, points[0].y - 3)),
          }
        : { x: 12, y: 16 };
      return {
        index: idx + 1,
        id,
        d,
        points,
        numPos: numberMap.get(idx + 1) ?? fallbackPos,
        length,
      };
    });

    return { char, hex, strokes };
  } catch {
    return null;
  }
}

export async function fetchKanjiVG(char: string): Promise<KanjiVGData | null> {
  const firstChar = Array.from(char.trim())[0];
  if (!firstChar) return null;

  const hex = charToKanjiVGHex(firstChar);
  if (!hex) return null;

  const cachedMem = memoryCache.get(hex);
  if (cachedMem) return cachedMem;

  const existingReq = inflightRequests.get(hex);
  if (existingReq) return existingReq;

  const promise = (async (): Promise<KanjiVGData | null> => {
    // 1. Check localStorage SVG cache for instant offline access
    try {
      const raw = localStorage.getItem(`${KANJIVG_CACHE_PREFIX}${hex}`);
      if (raw) {
        const parsed = parseKanjiVGSvg(firstChar, hex, raw);
        if (parsed) {
          memoryCache.set(hex, parsed);
          return parsed;
        }
      }
    } catch {
      // Ignore storage access errors
    }

    // 2. Fetch from public jsDelivr KanjiVG CDN
    const url = getKanjiVGUrl(firstChar);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const svgText = await res.text();
      const parsed = parseKanjiVGSvg(firstChar, hex, svgText);
      if (!parsed) return null;

      memoryCache.set(hex, parsed);
      try {
        localStorage.setItem(`${KANJIVG_CACHE_PREFIX}${hex}`, svgText);
      } catch {
        // Ignore storage quota errors
      }
      return parsed;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      inflightRequests.delete(hex);
    }
  })();

  inflightRequests.set(hex, promise);
  return promise;
}

function dist(a: StrokePoint, b: StrokePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function polylineLength(points: StrokePoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += dist(points[i - 1], points[i]);
  }
  return total;
}

function resamplePolyline(points: StrokePoint[], targetCount = 24): StrokePoint[] {
  if (points.length === 0) return [];
  if (points.length === 1) return Array.from({ length: targetCount + 1 }, () => points[0]);

  const totalLen = polylineLength(points);
  if (totalLen <= 0.001) return Array.from({ length: targetCount + 1 }, () => points[0]);

  const result: StrokePoint[] = [points[0]];
  let acc = 0;
  let segIdx = 1;

  for (let k = 1; k < targetCount; k++) {
    const wanted = (totalLen * k) / targetCount;
    while (segIdx < points.length - 1 && acc + dist(points[segIdx - 1], points[segIdx]) < wanted) {
      acc += dist(points[segIdx - 1], points[segIdx]);
      segIdx++;
    }
    const p1 = points[segIdx - 1];
    const p2 = points[segIdx];
    const segLen = dist(p1, p2) || 1;
    const t = Math.min(1, Math.max(0, (wanted - acc) / segLen));
    result.push({
      x: p1.x + (p2.x - p1.x) * t,
      y: p1.y + (p2.y - p1.y) * t,
    });
  }
  result.push(points[points.length - 1]);
  return result;
}

export interface StrokeEvaluation {
  ok: boolean;
  reason?: 'short' | 'direction' | 'position' | 'shape';
}

/**
 * Evaluates a user-drawn stroke (in KanjiVG 0..109 coordinates) against the
 * expected KanjiVG stroke. Tuned to be fair for finger/stylus writing while
 * accurately rejecting wrong stroke order, reversed direction, or wrong shape.
 */
export function evaluateStroke(
  rawUserPoints: StrokePoint[],
  target: KanjiVGStroke
): StrokeEvaluation {
  if (rawUserPoints.length === 0 || target.points.length < 2) {
    return { ok: false, reason: 'short' };
  }

  const targetLen = target.length || polylineLength(target.points);
  const userLen = polylineLength(rawUserPoints);
  const isShortDot = targetLen < 14;

  // Reject tiny accidental taps on normal strokes
  if (!isShortDot && userLen < Math.max(8, targetLen * 0.28)) {
    return { ok: false, reason: 'short' };
  }
  if (isShortDot && userLen < 2.2) {
    return { ok: false, reason: 'short' };
  }

  const uStart = rawUserPoints[0];
  const uEnd = rawUserPoints[rawUserPoints.length - 1];
  const tStart = target.points[0];
  const tEnd = target.points[target.points.length - 1];

  const startDist = dist(uStart, tStart);
  const endDist = dist(uEnd, tEnd);

  // Check reversed stroke specifically for clearer learner feedback
  const reversedStartDist = dist(uStart, tEnd);
  const reversedEndDist = dist(uEnd, tStart);

  // Generous finger-friendly radius in 109x109 viewBox units
  const endpointTol = Math.min(34, Math.max(20, targetLen * 0.45));
  const avgDistTol = Math.min(24, Math.max(15, targetLen * 0.32));

  if (!isShortDot) {
    const tVec = { x: tEnd.x - tStart.x, y: tEnd.y - tStart.y };
    const uVec = { x: uEnd.x - uStart.x, y: uEnd.y - uStart.y };
    const tChord = Math.hypot(tVec.x, tVec.y);
    const uChord = Math.hypot(uVec.x, uVec.y);

    // For mostly non-closed strokes, ensure direction aligns with target
    if (tChord > 12 && uChord > 6) {
      const cosAngle = (tVec.x * uVec.x + tVec.y * uVec.y) / (tChord * uChord);
      if (cosAngle < -0.15) {
        return { ok: false, reason: 'direction' };
      }
      if (reversedStartDist + reversedEndDist + 14 < startDist + endDist) {
        return { ok: false, reason: 'direction' };
      }
      if (cosAngle < 0.28 && startDist > endpointTol * 0.65) {
        return { ok: false, reason: 'direction' };
      }
    }
  }

  if (startDist > endpointTol || endDist > endpointTol) {
    return { ok: false, reason: 'position' };
  }

  // Compare sampled points along both strokes in sequence
  const resampledUser = resamplePolyline(rawUserPoints, 20);
  const resampledTarget = resamplePolyline(target.points, 20);
  let sumDist = 0;
  for (let i = 0; i < resampledTarget.length; i++) {
    sumDist += dist(resampledUser[i], resampledTarget[i]);
  }
  const meanDist = sumDist / resampledTarget.length;

  // Reject drastically too-long strokes (e.g. combining 2 strokes into 1)
  if (!isShortDot && userLen > Math.max(targetLen * 1.95, targetLen + 36)) {
    return { ok: false, reason: 'shape' };
  }

  if (meanDist > avgDistTol) {
    return { ok: false, reason: 'shape' };
  }

  return { ok: true };
}
