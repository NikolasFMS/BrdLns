import type { Point, StraightSegment } from '../types/game';

export const CANVAS_SIZE = 1000;
export const MIN_STRAIGHT_LENGTH = 45;
export const MIN_CURVE_LENGTH = 75;

export type ValidationErrorCode =
  | 'TOO_SHORT'
  | 'SELF_INTERSECTION'
  | 'SHARP_CORNER'
  | 'DIRECTION_CHANGE'
  | 'SPIRAL_TOO_LONG';

export interface CurveValidationResult {
  valid: boolean;
  points?: Point[];
  error?: ValidationErrorCode;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function validateStraightLine(seg: StraightSegment): { valid: boolean; error?: ValidationErrorCode } {
  const len = distance(seg.start, seg.end);
  if (len < MIN_STRAIGHT_LENGTH) {
    return { valid: false, error: 'TOO_SHORT' };
  }
  return { valid: true };
}

/**
 * Uniformly resamples a polyline so points are spaced at `spacing` logical pixels.
 */
export function resamplePolyline(points: Point[], spacing = 20): Point[] {
  if (points.length < 2) return points;
  const out: Point[] = [points[0]];
  let accum = 0;

  for (let i = 1; i < points.length; i++) {
    let prev = points[i - 1];
    const curr = points[i];
    let d = distance(prev, curr);

    while (accum + d >= spacing && d > 0.0001) {
      const t = (spacing - accum) / d;
      const nx = prev.x + (curr.x - prev.x) * t;
      const ny = prev.y + (curr.y - prev.y) * t;
      const np = { x: nx, y: ny };
      out.push(np);
      prev = np;
      d = distance(prev, curr);
      accum = 0;
    }
    accum += d;
  }

  const last = points[points.length - 1];
  if (distance(out[out.length - 1], last) > spacing * 0.35) {
    out.push(last);
  }
  return out;
}

/**
 * Lightly smooths interior points to remove finger touch jitter while preserving true corners.
 */
function smoothPolyline(points: Point[], iterations = 2): Point[] {
  if (points.length < 4) return points;
  let current = points;
  for (let iter = 0; iter < iterations; iter++) {
    const next: Point[] = [current[0]];
    for (let i = 1; i < current.length - 1; i++) {
      next.push({
        x: current[i - 1].x * 0.22 + current[i].x * 0.56 + current[i + 1].x * 0.22,
        y: current[i - 1].y * 0.22 + current[i].y * 0.56 + current[i + 1].y * 0.22,
      });
    }
    next.push(current[current.length - 1]);
    current = next;
  }
  return current;
}

function orientation(a: Point, b: Point, c: Point): number {
  const val = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(val) < 1e-6) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(a: Point, b: Point, c: Point): boolean {
  return (
    b.x <= Math.max(a.x, c.x) + 1e-4 &&
    b.x >= Math.min(a.x, c.x) - 1e-4 &&
    b.y <= Math.max(a.y, c.y) + 1e-4 &&
    b.y >= Math.min(a.y, c.y) - 1e-4
  );
}

function segmentsIntersect(p1: Point, q1: Point, p2: Point, q2: Point): boolean {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

/**
 * Validates a freehand stroke against the official Broad Lines curve rules:
 * 1. Minimum length (no dots or tiny ticks).
 * 2. No self-intersections (loops/figure-8s banned; clean closed circle/oval allowed).
 * 3. No sharp corners / acute kinks.
 * 4. Consistent bend direction (only clockwise OR only counter-clockwise; no S-waves or zigzags).
 * 5. No multi-turn spirals (> 1 full revolution).
 */
export function validateCurve(rawPoints: Point[]): CurveValidationResult {
  if (rawPoints.length < 2) {
    return { valid: false, error: 'TOO_SHORT' };
  }

  // Compute total path length
  let totalLength = 0;
  for (let i = 1; i < rawPoints.length; i++) {
    totalLength += distance(rawPoints[i - 1], rawPoints[i]);
  }
  if (totalLength < MIN_CURVE_LENGTH) {
    return { valid: false, error: 'TOO_SHORT' };
  }

  // Uniform resampling for geometry analysis
  const resampled = resamplePolyline(rawPoints, 24);
  if (resampled.length < 3) {
    // Very short nearly straight arc — still valid if long enough
    return { valid: true, points: resamplePolyline(rawPoints, 12) };
  }

  // Analysis polyline (moderately smoothed) and render polyline (finer resolution)
  const analysisPts = smoothPolyline(resampled, 2);
  const renderPts = smoothPolyline(resamplePolyline(rawPoints, 10), 2);

  const n = analysisPts.length;
  const endGap = distance(analysisPts[0], analysisPts[n - 1]);
  const isClosedShape = endGap < 110 && totalLength > 240;

  // 1. Check for sharp kinks / corners on resampled points (before over-smoothing away corners)
  const cornerPts = resamplePolyline(rawPoints, 26);
  const segTurn = (a: Point, b: Point, c: Point): number => {
    const v1x = b.x - a.x;
    const v1y = b.y - a.y;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 8 || len2 < 8) return 0;
    const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);
    return Math.acos(Math.max(-1, Math.min(1, dot)));
  };

  for (let i = 1; i < cornerPts.length - 1; i++) {
    const localAngle = segTurn(cornerPts[i - 1], cornerPts[i], cornerPts[i + 1]);
    // Single-step sharp kink (> ~65 degrees)
    if (localAngle > 1.14) {
      return { valid: false, error: 'SHARP_CORNER' };
    }

    // Concentrated 2-step corner check (catches L/V corners whose apex fell between resampled points)
    if (i >= 2 && i <= cornerPts.length - 3) {
      const spanAngle = segTurn(cornerPts[i - 2], cornerPts[i], cornerPts[i + 2]);
      const prevAngle = segTurn(cornerPts[i - 2], cornerPts[i - 1], cornerPts[i]);
      const nextAngle = segTurn(cornerPts[i], cornerPts[i + 1], cornerPts[i + 2]);
      const outerStraightness = prevAngle + nextAngle;

      // High turn over a short span while adjacent arms are nearly straight (not a tight smooth circle)
      if (spanAngle > 1.18 && (localAngle > 0.78 || outerStraightness < spanAngle * 0.45)) {
        return { valid: false, error: 'SHARP_CORNER' };
      }
    }
  }

  // 2. Check for self-intersections (allowing clean closure near start & end of circle/oval)
  const segCount = n - 1;
  for (let i = 0; i < segCount; i++) {
    for (let j = i + 2; j < segCount; j++) {
      // If it's a closed oval/circle, allow the first 2 and last 2 segments to meet cleanly at the closure seam
      if (isClosedShape && i <= 2 && j >= segCount - 3) {
        continue;
      }
      if (segmentsIntersect(analysisPts[i], analysisPts[i + 1], analysisPts[j], analysisPts[j + 1])) {
        return { valid: false, error: 'SELF_INTERSECTION' };
      }
    }
  }

  // 3. Check curvature direction consistency (CW vs CCW) and total winding
  let posTurn = 0; // Clockwise in screen coords
  let negTurn = 0; // Counter-clockwise in screen coords
  let netTurn = 0;

  // Measure turns using 2-step vectors for robust resistance against small finger tremors
  const step = analysisPts.length >= 7 ? 2 : 1;
  for (let i = step; i < analysisPts.length - step; i++) {
    const v1x = analysisPts[i].x - analysisPts[i - step].x;
    const v1y = analysisPts[i].y - analysisPts[i - step].y;
    const v2x = analysisPts[i + step].x - analysisPts[i].x;
    const v2y = analysisPts[i + step].y - analysisPts[i].y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 10 || len2 < 10) continue;

    const cross = v1x * v2y - v1y * v2x;
    const dot = v1x * v2x + v1y * v2y;
    const signedAngle = Math.atan2(cross, dot) / step;

    // Ignore micro-jitter (< ~2.5 deg per segment)
    if (Math.abs(signedAngle) > 0.045) {
      if (signedAngle > 0) posTurn += signedAngle;
      else negTurn += -signedAngle;
    }
    netTurn += signedAngle;
  }

  // If the curve bends meaningfully in BOTH clockwise and counter-clockwise directions, it's an S-wave/zigzag
  const inflectionThreshold = 0.42; // ~24 degrees of opposing curvature
  if (posTurn > inflectionThreshold && negTurn > inflectionThreshold) {
    return { valid: false, error: 'DIRECTION_CHANGE' };
  }

  // Reject multi-turn spirals (> ~405 degrees)
  if (Math.abs(netTurn) > Math.PI * 2.25) {
    return { valid: false, error: 'SPIRAL_TOO_LONG' };
  }

  return { valid: true, points: renderPts };
}
