export type PortalPlaneAxis = 'X' | 'Y';

export interface PortalPlaneSpec {
  axis: PortalPlaneAxis;
  /** Grid line coordinate of the portal threshold (integer grid line for visual portals). */
  coord: number;
  /** Inclusive lower bound on the perpendicular coordinate (Y when axis==='X', X when axis==='Y'). */
  minSpan: number;
  /** Exclusive upper bound on the perpendicular coordinate. */
  maxSpan: number;
  /** Traversal / ray crossing direction along `axis` (+1 = +X/+Y, -1 = -X/-Y). */
  dir: 1 | -1;
  /** Optional vertical portal window bounds (world Z in source space). Rays outside continue in source world. */
  apertureMinZ?: number;
  apertureMaxZ?: number;
}

/**
 * Rigid orientation-preserving 2D rigid portal transform (in 90 deg CW steps in Y-down grid coords)
 * plus constant vertical elevation offsetZ.
 */
export interface PortalTransform {
  src: PortalPlaneSpec;
  dst: PortalPlaneSpec;
  /** Number of 90-degree clockwise rotations in grid coords (+X East, +Y South). */
  rotSteps: 0 | 1 | 2 | 3;
  anchorPx: number;
  anchorPy: number;
  anchorQx: number;
  anchorQy: number;
  offsetZ: number;
  width: number;
}

function planeHeadingIdx(plane: PortalPlaneSpec): 0 | 1 | 2 | 3 {
  // 0: East (+X), 1: South (+Y), 2: West (-X), 3: North (-Y)
  if (plane.axis === 'X') return plane.dir === 1 ? 0 : 2;
  return plane.dir === 1 ? 1 : 3;
}

export function getPlaneLeftAnchor(plane: PortalPlaneSpec): [number, number] {
  if (plane.axis === 'X') {
    // Facing East (+X): Left is -Y (minSpan). Facing West (-X): Left is +Y (maxSpan).
    return plane.dir === 1 ? [plane.coord, plane.minSpan] : [plane.coord, plane.maxSpan];
  }
  // Facing South (+Y): Left is +X (maxSpan). Facing North (-Y): Left is -X (minSpan).
  return plane.dir === 1 ? [plane.maxSpan, plane.coord] : [plane.minSpan, plane.coord];
}

export function rotateVecX(dx: number, dy: number, rotSteps: 0 | 1 | 2 | 3): number {
  if (rotSteps === 0) return dx;
  if (rotSteps === 1) return -dy;
  if (rotSteps === 2) return -dx;
  return dy;
}

export function rotateVecY(dx: number, dy: number, rotSteps: 0 | 1 | 2 | 3): number {
  if (rotSteps === 0) return dy;
  if (rotSteps === 1) return dx;
  if (rotSteps === 2) return -dy;
  return -dx;
}

export function computePortalTransform(
  src: PortalPlaneSpec,
  dst: PortalPlaneSpec,
  offsetZ = 0
): PortalTransform {
  const hSrc = planeHeadingIdx(src);
  const hDst = planeHeadingIdx(dst);
  const rotSteps = (((hDst - hSrc) % 4 + 4) % 4) as 0 | 1 | 2 | 3;
  const [anchorPx, anchorPy] = getPlaneLeftAnchor(src);
  const [anchorQx, anchorQy] = getPlaneLeftAnchor(dst);
  return {
    src,
    dst,
    rotSteps,
    anchorPx,
    anchorPy,
    anchorQx,
    anchorQy,
    offsetZ,
    width: Math.max(0, src.maxSpan - src.minSpan),
  };
}

export function applyPortalX(tr: PortalTransform, x: number, y: number): number {
  const dx = x - tr.anchorPx;
  const dy = y - tr.anchorPy;
  return tr.anchorQx + rotateVecX(dx, dy, tr.rotSteps);
}

export function applyPortalY(tr: PortalTransform, x: number, y: number): number {
  const dx = x - tr.anchorPx;
  const dy = y - tr.anchorPy;
  return tr.anchorQy + rotateVecY(dx, dy, tr.rotSteps);
}

export function applyInversePortalX(tr: PortalTransform, x: number, y: number): number {
  const invRot = ((4 - tr.rotSteps) & 3) as 0 | 1 | 2 | 3;
  const dx = x - tr.anchorQx;
  const dy = y - tr.anchorQy;
  return tr.anchorPx + rotateVecX(dx, dy, invRot);
}

export function applyInversePortalY(tr: PortalTransform, x: number, y: number): number {
  const invRot = ((4 - tr.rotSteps) & 3) as 0 | 1 | 2 | 3;
  const dx = x - tr.anchorQx;
  const dy = y - tr.anchorQy;
  return tr.anchorPy + rotateVecY(dx, dy, invRot);
}

/**
 * Signed distance to the entry side of `plane`:
 * >= 0 on the pre-crossing side, < 0 past the threshold in direction `plane.dir`.
 */
export function signedDistToPlane(x: number, y: number, plane: PortalPlaneSpec): number {
  const coordVal = plane.axis === 'X' ? x : y;
  return (plane.coord - coordVal) * plane.dir;
}

export function spanOnPlane(x: number, y: number, plane: PortalPlaneSpec): number {
  return plane.axis === 'X' ? y : x;
}

/**
 * Tests whether a movement segment `(prevX, prevY) -> (currX, currY)` crossed `plane`
 * along `plane.dir` inside `[minSpan, maxSpan]`. Completely independent of look angle.
 */
export function testSegmentPlaneCrossing(
  prevX: number,
  prevY: number,
  currX: number,
  currY: number,
  plane: PortalPlaneSpec,
  spanTolerance = 0.08
): { crossed: true; hitX: number; hitY: number; frac: number } | { crossed: false } {
  const s0 = signedDistToPlane(prevX, prevY, plane);
  const s1 = signedDistToPlane(currX, currY, plane);
  // Require strictly entering from front side (>= -1e-4) to past the plane (< 0)
  if (s0 < -1e-4 || s1 >= -1e-7) return { crossed: false };
  const denom = s0 - s1;
  const frac = denom > 1e-8 ? Math.max(0, Math.min(1, s0 / denom)) : 1;
  const hitX = prevX + (currX - prevX) * frac;
  const hitY = prevY + (currY - prevY) * frac;
  const sp = spanOnPlane(hitX, hitY, plane);
  if (sp < plane.minSpan - spanTolerance || sp > plane.maxSpan + spanTolerance) {
    return { crossed: false };
  }
  return { crossed: true, hitX, hitY, frac };
}

export function resolveExitPlane(
  visualPlane: PortalPlaneSpec,
  exitPlane?: PortalPlaneSpec,
  offsetX = 0,
  offsetY = 0
): PortalPlaneSpec {
  if (exitPlane) return exitPlane;
  if (visualPlane.axis === 'X') {
    return {
      axis: 'X',
      coord: visualPlane.coord + offsetX,
      minSpan: visualPlane.minSpan + offsetY,
      maxSpan: visualPlane.maxSpan + offsetY,
      dir: visualPlane.dir,
    };
  }
  return {
    axis: 'Y',
    coord: visualPlane.coord + offsetY,
    minSpan: visualPlane.minSpan + offsetX,
    maxSpan: visualPlane.maxSpan + offsetX,
    dir: visualPlane.dir,
  };
}
