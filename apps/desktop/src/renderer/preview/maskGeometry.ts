// Outline and drag math for a mask, in SOURCE pixels (the space the mask
// shader works in), mapped to the screen through the source's full quad.
import { MASK_SHAPES, STAR_INNER, type MaskShape } from '../../shared/effects/mask';
import type { Pt } from './gizmoGeometry';

export interface MaskValues { x: number; y: number; width: number; height: number; rotation: number }
export interface SourceSize { w: number; h: number }
export type MaskHandle = 'move' | 'width' | 'height' | 'size' | 'rotate';

export const shapeOfKind = (kind: string): MaskShape | null =>
  MASK_SHAPES.find((s) => kind === `mask_${s}`) ?? null;

/** A point given relative to the mask centre, unrotated, in source pixels, as
 *  a source-normalized (u, v). */
export function maskPoint(m: MaskValues, size: SourceSize, lx: number, ly: number): Pt {
  const a = m.rotation * Math.PI / 180;
  return {
    x: m.x + (lx * Math.cos(a) - ly * Math.sin(a)) / size.w,
    y: m.y + (lx * Math.sin(a) + ly * Math.cos(a)) / size.h,
  };
}

export function maskOutline(shape: MaskShape, m: MaskValues, size: SourceSize): Pt[] {
  const hw = m.width * size.w / 2;
  const hh = m.height * size.h / 2;
  if (shape === 'rectangle') return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => maskPoint(m, size, x!, y!));
  if (shape === 'ellipse') return Array.from({ length: 64 }, (_, i) => {
    const a = i / 64 * 2 * Math.PI;
    return maskPoint(m, size, Math.cos(a) * hw, Math.sin(a) * hh);
  });
  if (shape === 'star') return Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * 2 * Math.PI;
    const r = i % 2 ? STAR_INNER : 1;
    return maskPoint(m, size, Math.sin(a) * r * hw, -Math.cos(a) * r * hh);
  });
  if (shape === 'heart') return heartPoints().map(({ x, y }) => maskPoint(m, size, x * hw, y * hh));
  const reach = Math.hypot(size.w, size.h);
  if (shape === 'band') return [[-reach, -hh], [reach, -hh], [reach, hh], [-reach, hh]].map(([x, y]) => maskPoint(m, size, x!, y!));
  return [maskPoint(m, size, -reach, 0), maskPoint(m, size, reach, 0)];
}

/** The heart's outline in the unit box, clockwise from its bottom tip. */
function heartPoints(): Pt[] {
  const lobe = Array.from({ length: 25 }, (_, i) => {
    const a = (-45 + i / 24 * 180) * Math.PI / 180;
    return { x: (0.25 + Math.cos(a) * Math.SQRT2 / 4) / 0.60355, y: 1 - (0.75 + Math.sin(a) * Math.SQRT2 / 4) / 0.55178 };
  });
  return [{ x: 0, y: 1 }, ...lobe, ...lobe.slice(0, -1).reverse().map(({ x, y }) => ({ x: -x, y }))];
}

/** Where the handles sit, source-normalized. */
export function maskHandles(shape: MaskShape, m: MaskValues, size: SourceSize): { handle: MaskHandle; at: Pt }[] {
  const hw = m.width * size.w / 2;
  const hh = m.height * size.h / 2;
  const lever = Math.min(size.w, size.h) * 0.12;
  const rotate = { handle: 'rotate' as const, at: maskPoint(m, size, 0, shape === 'linear' ? -lever : -hh - lever) };
  const move = { handle: 'move' as const, at: maskPoint(m, size, 0, 0) };
  if (shape === 'linear') return [move, rotate];
  if (shape === 'band') return [move, rotate, { handle: 'height', at: maskPoint(m, size, 0, hh) }];
  return [move, rotate,
    { handle: 'width', at: maskPoint(m, size, hw, 0) },
    { handle: 'height', at: maskPoint(m, size, 0, hh) },
    { handle: 'size', at: maskPoint(m, size, hw, hh) },
  ];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The values after dragging `handle` from `from` to `to` (source-normalized
 *  pointer positions). */
export function dragMask(m: MaskValues, size: SourceSize, handle: MaskHandle, from: Pt, to: Pt): MaskValues {
  if (handle === 'move') return { ...m, x: clamp(m.x + to.x - from.x, -1, 2), y: clamp(m.y + to.y - from.y, -1, 2) };
  const dx = (to.x - m.x) * size.w;
  const dy = (to.y - m.y) * size.h;
  if (handle === 'rotate') {
    // The handle sits straight above the centre at rotation 0.
    const degrees = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    return { ...m, rotation: Math.round(degrees > 180 ? degrees - 360 : degrees) };
  }
  const a = m.rotation * Math.PI / 180;
  const lx = dx * Math.cos(a) + dy * Math.sin(a);
  const ly = -dx * Math.sin(a) + dy * Math.cos(a);
  return {
    ...m,
    width: handle === 'height' ? m.width : clamp(2 * Math.abs(lx) / size.w, 0.01, 3),
    height: handle === 'width' ? m.height : clamp(2 * Math.abs(ly) / size.h, 0.01, 3),
  };
}
