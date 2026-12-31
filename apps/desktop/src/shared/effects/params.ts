// The GPU-free authority for visual effect parameter defaults, guidance ranges
// and editing steps. The realtime registry adds filter construction/apply;
// inspector fields and timeline channels derive their metadata from here.
// effectRegistry.test.ts checks that every declared parameter has a renderer.
//
// Ranges here are the same GUIDANCE the inspector draws its sliders from. The
// mutation layer deliberately enforces no range on stored effect params (a
// project written by a newer build stays openable, ADR 0027); the MCP parser is
// the one place that refuses, because an agent has no slider to see the bound.
// Audio kinds live in `../audioEffects/catalog.ts` and are merged by
// `effectParamSpecs` below.

import { AUDIO_EFFECTS } from '../audioEffects/catalog'
import { CURVE_CHANNELS, CURVE_POINTS, HSL_HUES, WHEELS } from './grading'

export interface EffectParamRange {
  default: number
  range: [number, number]
  step?: number
}

export const VISUAL_EFFECT_PARAMS: Readonly<Record<string, Readonly<Record<string, EffectParamRange>>>> = {
  blur: { strength: { default: 8, range: [0, 100], step: 1 } },
  chromakey: {
    keyR: { default: 0, range: [0, 1], step: 0.01 },
    keyG: { default: 1, range: [0, 1], step: 0.01 },
    keyB: { default: 0, range: [0, 1], step: 0.01 },
    balance: { default: 0.5, range: [0, 1], step: 0.01 },
    clipBlack: { default: 0, range: [0, 1], step: 0.01 },
    clipWhite: { default: 1, range: [0, 1], step: 0.01 },
    despill: { default: 1, range: [0, 1], step: 0.01 },
    feather: { default: 0, range: [0, 10], step: 0.5 },
    shrink: { default: 0, range: [-5, 5], step: 0.5 },
    viewMatte: { default: 0, range: [0, 1], step: 1 },
  },
  brightness: { amount: { default: 0, range: [-100, 100], step: 1 } },
  contrast: { amount: { default: 0, range: [-100, 100], step: 1 } },
  gamma: { amount: { default: 0, range: [-100, 100], step: 1 } },
  highlights: { amount: { default: 0, range: [-100, 100], step: 1 } },
  saturation: { amount: { default: 0, range: [-100, 100], step: 1 } },
  temperature: { amount: { default: 0, range: [-100, 100], step: 1 } },
  tint: { amount: { default: 0, range: [-100, 100], step: 1 } },
  sharpen: { amount: { default: 0, range: [0, 100], step: 1 } },
  exposure: { amount: both() },
  shadows: { amount: both() },
  whites: { amount: both() },
  blacks: { amount: both() },
  vibrance: { amount: both() },
  clarity: { amount: both() },
  fade: { amount: upward() },
  vignette: { amount: both(), size: upward(50), feather: upward(50) },
  grain: { amount: upward(), size: upward(25) },
  hsl: Object.fromEntries(HSL_HUES.flatMap((hue) => ['hue', 'saturation', 'lightness'].map((part) => [`${hue}_${part}`, both()]))),
  curves: Object.fromEntries(CURVE_CHANNELS.flatMap((channel) => CURVE_POINTS.map((i) => [`${channel}_${i}`, { default: i / 4, range: [0, 1], step: 0.01 }]))),
  color_wheels: Object.fromEntries(WHEELS.flatMap((wheel) => [
    [`${wheel}_x`, { default: 0, range: [-1, 1], step: 0.01 }], [`${wheel}_y`, { default: 0, range: [-1, 1], step: 0.01 }], [`${wheel}_level`, both()],
  ])),
  mask_rectangle: { ...maskBox(), radius: { default: 0, range: [0, 1], step: 0.01 }, ...maskEdge() },
  mask_ellipse: { ...maskBox(), ...maskEdge() },
  mask_linear: { x: maskCentre(), y: maskCentre(), rotation: maskRotation(), ...maskEdge() },
  mask_band: { x: maskCentre(), y: maskCentre(), height: { default: 0.4, range: [0, 3], step: 0.01 }, rotation: maskRotation(), ...maskEdge() },
  mask_star: { ...maskBox(), ...maskEdge() },
  mask_heart: { ...maskBox(), ...maskEdge() },
  motion_in: motionEnd(),
  motion_out: motionEnd(),
  motion_loop: {
    x: { default: 0, range: [0, 50], step: 0.1 }, y: { default: 0, range: [0, 50], step: 0.1 },
    pulse: { default: 0, range: [0, 100], step: 1 }, zoom: { default: 0, range: [-50, 100], step: 1 },
    rotation: { default: 0, range: [0, 90], step: 0.1 }, blink: { default: 0, range: [0, 100], step: 1 },
    period: { default: 1, range: [0.05, 20], step: 0.05 },
  },
  backdrop_blur: { amount: upward(60), dim: upward(15) },
  backdrop_color: colour('', [1, 1, 1]),
  backdrop_gradient: { ...colour('', [0.98, 0.72, 0.45]), ...colour('2', [0.45, 0.35, 0.85]), angle: { default: 90, range: [-360, 360], step: 1 } },
  gradient_fill: { ...colour('', [0.98, 0.72, 0.45]), ...colour('2', [0.45, 0.35, 0.85]), angle: { default: 90, range: [-360, 360], step: 1 } },
  text_gradient: { ...colour('', [1, 0.78, 0.35]), ...colour('2', [0.95, 0.35, 0.55]), angle: { default: 0, range: [-360, 360], step: 1 } },
  text_glow: { ...colour('', [0.45, 0.75, 1]), size: upward(40), strength: upward(60) },
  text_background: { ...colour('', [0, 0, 0]), opacity: upward(70), padding: upward(25), radius: upward(30), whole: { default: 0, range: [0, 1], step: 1 } },
  text_curve: { bend: { default: 30, range: [-100, 100], step: 1 } },
  text_split: { unit: { default: 1, range: [0, 2], step: 1 }, spread: upward(35) },
}

function both(): EffectParamRange { return { default: 0, range: [-100, 100], step: 1 } }
function upward(start = 0): EffectParamRange { return { default: start, range: [0, 100], step: 1 } }
function motionEnd(): Record<string, EffectParamRange> {
  return {
    duration: { default: 0.5, range: [0.05, 10], step: 0.05 },
    x: { default: 0, range: [-200, 200], step: 1 }, y: { default: 0, range: [-200, 200], step: 1 },
    scale: { default: 100, range: [0, 400], step: 1 }, rotation: { default: 0, range: [-720, 720], step: 1 },
    opacity: upward(100), blur: upward(), bounce: { default: 0, range: [0, 1], step: 1 },
  }
}
function colour(suffix: string, start: readonly number[]): Record<string, EffectParamRange> {
  return Object.fromEntries(['red', 'green', 'blue'].map((c, i) => [`${c}${suffix}`, { default: start[i]!, range: [0, 1], step: 0.01 }]))
}
function maskCentre(): EffectParamRange { return { default: 0.5, range: [-1, 2], step: 0.01 } }
function maskRotation(): EffectParamRange { return { default: 0, range: [-360, 360], step: 1 } }
function maskBox(): Record<string, EffectParamRange> {
  const side: EffectParamRange = { default: 0.6, range: [0, 3], step: 0.01 }
  return { x: maskCentre(), y: maskCentre(), width: { ...side }, height: { ...side }, rotation: maskRotation() }
}
function maskEdge(): Record<string, EffectParamRange> {
  return { feather: { default: 0, range: [0, 1], step: 0.01 }, invert: { default: 0, range: [0, 1], step: 1 } }
}

/** Every kind `add_effect` accepts: the visual catalog, then the `audio.*`
 *  catalog. Order is the advertised enum's order. */
export const EFFECT_KINDS: readonly string[] = [...Object.keys(VISUAL_EFFECT_PARAMS), ...Object.keys(AUDIO_EFFECTS)]

/** The params a KNOWN kind takes, with ranges, or null for a kind neither
 *  catalog describes — which stays permissive, because the project may have
 *  come from a build that knows more kinds than this one. */
export function effectParamSpecs(kind: string): Readonly<Record<string, EffectParamRange>> | null {
  const visual = VISUAL_EFFECT_PARAMS[kind]
  if (visual) return visual
  const audio = AUDIO_EFFECTS[kind]
  if (audio) {
    const out: Record<string, EffectParamRange> = {}
    for (const [k, spec] of Object.entries(audio.params)) out[k] = { default: spec.default, range: spec.range }
    return out
  }
  return null
}

/** What an unset param of a known kind stands for: its catalog default — the
 *  value the render and the inspector use — or null when there is none: a
 *  kind or key no catalog knows, or a sample-region bound, whose unset state
 *  means "no region yet" rather than any number. */
export function effectParamDefault(kind: string, key: string): number | null {
  const region = AUDIO_EFFECTS[kind]?.region
  if (region && (key === region.inKey || key === region.outKey)) return null
  return effectParamSpecs(kind)?.[key]?.default ?? null
}
