/** The names the finer color effects build their parameters from. */
export const HSL_HUES = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'] as const
export const CURVE_CHANNELS = ['all', 'red', 'green', 'blue'] as const
/** A curve is the heights of five points that stand a quarter apart. */
export const CURVE_POINTS = [0, 1, 2, 3, 4] as const
export const WHEELS = ['shadows', 'midtones', 'bright'] as const
export type HslHue = typeof HSL_HUES[number]
export type CurveChannel = typeof CURVE_CHANNELS[number]
export type Wheel = typeof WHEELS[number]

/** The effects that make up a clip's grade: what "copy color", a saved look and
 *  "reset color" mean. Everything else on the chain is left alone by them. */
export const GRADE_KINDS = [
  'exposure', 'brightness', 'contrast', 'highlights', 'shadows', 'whites', 'blacks', 'gamma',
  'temperature', 'tint', 'saturation', 'vibrance',
  'sharpen', 'clarity', 'fade', 'vignette', 'grain',
  'hsl', 'curves', 'color_wheels',
] as const
export type GradeKind = typeof GRADE_KINDS[number]
export const isGradeKind = (kind: string): kind is GradeKind => (GRADE_KINDS as readonly string[]).includes(kind)
