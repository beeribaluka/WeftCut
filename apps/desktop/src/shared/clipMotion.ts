// How a clip comes on, leaves and moves while it is up. Like the text presets
// it is tied to the clip's own ends, not to keyframes, so a trim keeps it in
// place; unlike them it is a visual effect with plain numbers, so a preset is
// only a starting point.

export const MOTION_KINDS = ['motion_in', 'motion_out', 'motion_loop'] as const
export type MotionKind = typeof MOTION_KINDS[number]
export const isMotionKind = (kind: string): kind is MotionKind => (MOTION_KINDS as readonly string[]).includes(kind)

/** What a frame adds to the clip's own transform. */
export interface MotionFrame {
  /** Fractions of the frame's width and height. */
  dx: number; dy: number
  scale: number; rotation: number; opacity: number
  /** 0..1 of the strongest blur. */
  blur: number
}
type Values = Readonly<Record<string, number>>

const REST: MotionFrame = { dx: 0, dy: 0, scale: 1, rotation: 0, opacity: 1, blur: 0 }
const easeOut = (p: number) => 1 - (1 - p) ** 3
/** Goes a little past its place and comes back. */
const easeOutBack = (p: number) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2

/** One end of the clip, `p` from away (0) to in place (1). */
function away(v: Values, p: number): MotionFrame {
  const left = 1 - (v.bounce! >= 0.5 ? easeOutBack(p) : easeOut(p))
  return {
    dx: v.x! / 100 * left, dy: v.y! / 100 * left,
    scale: Math.max(0, 1 + (v.scale! / 100 - 1) * left), rotation: v.rotation! * left,
    // Never past either end, or a bounce would flash.
    opacity: Math.min(1, Math.max(0, 1 + (v.opacity! / 100 - 1) * Math.max(0, left))),
    blur: Math.max(0, v.blur! / 100 * left),
  }
}

/** The part each end takes, shortened together when the clip is too short. */
export function motionSpans(inUs: number, outUs: number, lengthUs: number): { inUs: number; outUs: number } {
  const both = inUs + outUs
  const fit = both > lengthUs && both > 0 ? lengthUs / both : 1
  return { inUs: inUs * fit, outUs: outUs * fit }
}

export function motionAt(set: { in?: Values | undefined; out?: Values | undefined; loop?: Values | undefined }, tUs: number, lengthUs: number): MotionFrame {
  const { inUs, outUs } = motionSpans((set.in?.duration ?? 0) * 1e6, (set.out?.duration ?? 0) * 1e6, lengthUs)
  const parts: MotionFrame[] = []
  if (set.in && tUs < inUs) parts.push(away(set.in, tUs / inUs))
  if (set.out && tUs > lengthUs - outUs) parts.push(away(set.out, Math.max(0, lengthUs - tUs) / outUs))
  if (set.loop) {
    const v = set.loop
    const turn = 2 * Math.PI * tUs / (v.period! * 1e6)
    parts.push({
      // Two different beats, so a shake does not run along one line.
      dx: v.x! / 100 * Math.sin(turn), dy: v.y! / 100 * Math.sin(turn * 1.37 + 0.7),
      scale: (1 + v.pulse! / 100 * (1 - Math.cos(turn)) / 2) * (1 + v.zoom! / 100 * Math.min(1, tUs / Math.max(1, lengthUs))),
      rotation: v.rotation! * Math.sin(turn),
      opacity: 1 - v.blink! / 100 * (1 - Math.cos(turn)) / 2,
      blur: 0,
    })
  }
  return parts.reduce((a, b) => ({
    dx: a.dx + b.dx, dy: a.dy + b.dy, scale: a.scale * b.scale,
    rotation: a.rotation + b.rotation, opacity: a.opacity * b.opacity, blur: Math.max(a.blur, b.blur),
  }), REST)
}

export interface MotionPreset { id: string; params: Record<string, number> }
const end = (id: string, params: Record<string, number>): MotionPreset => ({ id, params: { opacity: 0, ...params } })
const ENDS: MotionPreset[] = [
  end('fade', {}),
  end('rise', { y: 25 }),
  end('drop', { y: -25 }),
  end('from_left', { x: -100, opacity: 100 }),
  end('from_right', { x: 100, opacity: 100 }),
  end('from_top', { y: -100, opacity: 100 }),
  end('from_bottom', { y: 100, opacity: 100 }),
  end('grow', { scale: 60 }),
  end('shrink', { scale: 150 }),
  end('pop', { scale: 30, bounce: 1 }),
  end('spin', { scale: 40, rotation: -180 }),
  end('tilt', { rotation: -14, y: 12, bounce: 1 }),
  end('focus', { blur: 100, scale: 110 }),
  end('whip', { x: -120, blur: 60, opacity: 100, duration: 0.35 }),
]
/** Ready starting points. The ends share one list: leaving is coming on
 *  backwards. */
export const MOTION_PRESETS: Readonly<Record<MotionKind, readonly MotionPreset[]>> = {
  motion_in: ENDS,
  motion_out: ENDS,
  motion_loop: [
    { id: 'slow_zoom', params: { zoom: 15 } },
    { id: 'slow_zoom_out', params: { zoom: -12 } },
    { id: 'pulse', params: { pulse: 8, period: 1 } },
    { id: 'heartbeat', params: { pulse: 14, period: 0.5 } },
    { id: 'swing', params: { rotation: 5, period: 2 } },
    { id: 'float', params: { x: 1.5, y: 2, period: 4 } },
    { id: 'shake', params: { x: 0.8, y: 0.8, rotation: 0.6, period: 0.12 } },
    { id: 'blink', params: { blink: 70, period: 0.6 } },
  ],
}
