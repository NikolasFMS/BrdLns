import type { Point, StraightSegment } from '../types/game';

export const CANVAS_SIZE = 1000;
export const MIN_STRAIGHT_LENGTH = 45;
export const ACCIDENTAL_TAP_LENGTH = 15;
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
  errorPoint?: Point;
}

export interface StraightValidationResult {
  valid: boolean;
  ignoreTap?: boolean;
  error?: ValidationErrorCode;
  errorPoint?: Point;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function validateStraightLine(seg: StraightSegment): StraightValidationResult {
  const len = distance(seg.start, seg.end);
  if (len < ACCIDENTAL_TAP_LENGTH) {
    return { valid: false, ignoreTap: true };
  }
  if (len < MIN_STRAIGHT_LENGTH) {
    return {
      valid: false,
      error: 'TOO_SHORT',
      errorPoint: {
        x: (seg.start.x + seg.end.x) / 2,
        y: (seg.start.y + seg.end.y) / 2,
      },
    };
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

function segmentIntersectionPoint(p1: Point, q1: Point, p2: Point, q2: Point): Point {
  const a1 = q1.y - p1.y;
  const b1 = p1.x - q1.x;
  const c1 = a1 * p1.x + b1 * p1.y;

  const a2 = q2.y - p2.y;
  const b2 = p2.x - q2.x;
  const c2 = a2 * p2.x + b2 * p2.y;

  const det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-5) {
    return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
  }
  return {
    x: (b2 * c1 - b1 * c2) / det,
    y: (a1 * c2 - a2 * c1) / det,
  };
}

/**
 * Validates a freehand stroke against the official Broad Lines curve rules:
 * 1. Minimum length (no dots or tiny ticks).
 * 2. No self-intersections (loops/figure-8s banned; clean closed circle/oval allowed).
 * 3. No sharp corners / acute kinks (adaptive spacing so small smooth circles pass cleanly).
 * 4. Consistent bend direction (only clockwise OR only counter-clockwise; no S-waves or zigzags).
 * 5. No multi-turn spirals (> 1 full revolution).
 */
export function validateCurve(rawPoints: Point[]): CurveValidationResult {
  if (rawPoints.length < 2) {
    return { valid: false, error: 'TOO_SHORT', errorPoint: rawPoints[0] };
  }

  // Compute total path length
  let totalLength = 0;
  for (let i = 1; i < rawPoints.length; i++) {
    totalLength += distance(rawPoints[i - 1], rawPoints[i]);
  }
  if (totalLength < MIN_CURVE_LENGTH) {
    const mid = rawPoints[Math.floor(rawPoints.length / 2)];
    return { valid: false, error: 'TOO_SHORT', errorPoint: mid };
  }

  // Adaptive spacing prevents false sharp-corner triggers on small smooth circles/ovals
  const analysisSpacing = Math.max(12, Math.min(24, totalLength / 18));
  const resampled = resamplePolyline(rawPoints, analysisSpacing);
  if (resampled.length < 3) {
    return { valid: true, points: resamplePolyline(rawPoints, 10) };
  }

  const analysisPts = smoothPolyline(resampled, 2);
  const renderPts = smoothPolyline(resamplePolyline(rawPoints, 9), 2);

  const n = analysisPts.length;
  const endGap = distance(analysisPts[0], analysisPts[n - 1]);
  const isClosedShape = endGap < Math.max(85, Math.min(125, totalLength * 0.32)) && totalLength > 140;

  // 1. Check for sharp kinks / corners on adaptively resampled points
  const cornerSpacing = Math.max(11, Math.min(26, totalLength / 20));
  const cornerPts = resamplePolyline(rawPoints, cornerSpacing);
  const segTurn = (a: Point, b: Point, c: Point): number => {
    const v1x = b.x - a.x;
    const v1y = b.y - a.y;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 6 || len2 < 6) return 0;
    const dot = (v1x * v2x + v1y * v2y) / (len1 * len2);
    return Math.acos(Math.max(-1, Math.min(1, dot)));
  };

  for (let i = 1; i < cornerPts.length - 1; i++) {
    const localAngle = segTurn(cornerPts[i - 1], cornerPts[i], cornerPts[i + 1]);
    // Extreme acute kink (> ~74 degrees in one step) is always a corner
    if (localAngle > 1.29) {
      return { valid: false, error: 'SHARP_CORNER', errorPoint: cornerPts[i] };
    }

    // Concentrated corner check: compares vertex turn against neighboring smoothness
    // A small smooth circle has steady curvature across prev/local/next, whereas an L/V corner spikes locally
    if (i >= 2 && i <= cornerPts.length - 3) {
      const spanAngle = segTurn(cornerPts[i - 2], cornerPts[i], cornerPts[i + 2]);
      const prevAngle = segTurn(cornerPts[i - 2], cornerPts[i - 1], cornerPts[i]);
      const nextAngle = segTurn(cornerPts[i], cornerPts[i + 1], cornerPts[i + 2]);
      const neighborAvg = (prevAngle + nextAngle) / 2;
      const isUniformTightCurve = prevAngle > 0.22 && nextAngle > 0.22 && localAngle < neighborAvg * 1.95;

      if (!isUniformTightCurve && localAngle > 1.12) {
        return { valid: false, error: 'SHARP_CORNER', errorPoint: cornerPts[i] };
      }

      const outerStraightness = prevAngle + nextAngle;
      if (!isUniformTightCurve && spanAngle > 1.22 && (localAngle > 0.82 || outerStraightness < spanAngle * 0.42)) {
        return { valid: false, error: 'SHARP_CORNER', errorPoint: cornerPts[i] };
      }
    }
  }

  // 2. Check for self-intersections (allowing clean closure near start & end of circle/oval)
  const segCount = n - 1;
  for (let i = 0; i < segCount; i++) {
    for (let j = i + 2; j < segCount; j++) {
      if (isClosedShape && i <= 2 && j >= segCount - 3) {
        continue;
      }
      if (segmentsIntersect(analysisPts[i], analysisPts[i + 1], analysisPts[j], analysisPts[j + 1])) {
        return {
          valid: false,
          error: 'SELF_INTERSECTION',
          errorPoint: segmentIntersectionPoint(
            analysisPts[i],
            analysisPts[i + 1],
            analysisPts[j],
            analysisPts[j + 1]
          ),
        };
      }
    }
  }

  // 3. Check curvature direction consistency (CW vs CCW) and total winding
  let posTurn = 0;
  let negTurn = 0;
  let netTurn = 0;
  let posPeakPoint: Point | undefined;
  let negPeakPoint: Point | undefined;
  let maxPosAngle = 0;
  let maxNegAngle = 0;

  const step = analysisPts.length >= 7 ? 2 : 1;
  for (let i = step; i < analysisPts.length - step; i++) {
    const v1x = analysisPts[i].x - analysisPts[i - step].x;
    const v1y = analysisPts[i].y - analysisPts[i - step].y;
    const v2x = analysisPts[i + step].x - analysisPts[i].x;
    const v2y = analysisPts[i + step].y - analysisPts[i].y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 8 || len2 < 8) continue;

    const cross = v1x * v2y - v1y * v2x;
    const dot = v1x * v2x + v1y * v2y;
    const signedAngle = Math.atan2(cross, dot) / step;

    if (Math.abs(signedAngle) > 0.045) {
      if (signedAngle > 0) {
        posTurn += signedAngle;
        if (signedAngle > maxPosAngle) {
          maxPosAngle = signedAngle;
          posPeakPoint = analysisPts[i];
        }
      } else {
        negTurn += -signedAngle;
        if (-signedAngle > maxNegAngle) {
          maxNegAngle = -signedAngle;
          negPeakPoint = analysisPts[i];
        }
      }
    }
    netTurn += signedAngle;
  }

  const inflectionThreshold = 0.42;
  if (posTurn > inflectionThreshold && negTurn > inflectionThreshold) {
    // Highlight the smaller opposing bend (where the S-wave reversed direction)
    const errorPoint = posTurn < negTurn ? posPeakPoint : negPeakPoint;
    return {
      valid: false,
      error: 'DIRECTION_CHANGE',
      errorPoint: errorPoint ?? analysisPts[Math.floor(n / 2)],
    };
  }

  if (Math.abs(netTurn) > Math.PI * 2.25) {
    return {
      valid: false,
      error: 'SPIRAL_TOO_LONG',
      errorPoint: analysisPts[n - 1],
    };
  }

  return { valid: true, points: renderPts };
}
