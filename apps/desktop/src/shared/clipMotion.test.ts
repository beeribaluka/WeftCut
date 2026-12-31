import { describe, expect, it } from 'vitest'
import { effectParamSpecs } from './effects/params'
import { MOTION_KINDS, MOTION_PRESETS, motionAt, motionSpans } from './clipMotion'

const full = (kind: string, params: Record<string, number>) =>
  ({ ...Object.fromEntries(Object.entries(effectParamSpecs(kind)!).map(([k, s]) => [k, s.default])), ...params })
const REST = { dx: 0, dy: 0, scale: 1, rotation: 0, opacity: 1, blur: 0 }

describe('clip motion', () => {
  it('every preset holds only numbers its effect takes', () => {
    for (const kind of MOTION_KINDS) for (const { id, params } of MOTION_PRESETS[kind]) {
      const specs = effectParamSpecs(kind)!
      for (const [key, value] of Object.entries(params)) {
        expect(specs[key], `${kind}.${id}.${key}`).toBeDefined()
        expect(value).toBeGreaterThanOrEqual(specs[key]!.range[0]); expect(value).toBeLessThanOrEqual(specs[key]!.range[1])
      }
    }
  })
  it('starts away, lands exactly in place and leaves the same way', () => {
    const v = full('motion_in', { duration: 1, x: -100, opacity: 0 })
    expect(motionAt({ in: v }, 0, 5e6)).toMatchObject({ dx: -1, opacity: 0 })
    expect(motionAt({ in: v }, 1e6, 5e6)).toEqual(REST)
    expect(motionAt({ out: v }, 4e6, 5e6)).toEqual(REST)
    expect(motionAt({ out: v }, 5e6, 5e6)).toMatchObject({ dx: -1, opacity: 0 })
  })
  it('shares a clip too short for both ends', () => {
    expect(motionSpans(2e6, 2e6, 1e6)).toEqual({ inUs: 5e5, outUs: 5e5 })
    const v = full('motion_in', { duration: 2, scale: 50 })
    expect(motionAt({ in: v, out: v }, 5e5, 1e6).scale).toBeCloseTo(1)
  })
  it('a bounce passes its place and never flashes', () => {
    const v = full('motion_in', { duration: 1, scale: 0, opacity: 0, bounce: 1 })
    const frames = Array.from({ length: 50 }, (_, i) => motionAt({ in: v }, i / 50 * 1e6, 5e6))
    expect(Math.max(...frames.map((f) => f.scale))).toBeGreaterThan(1)
    for (const f of frames) { expect(f.opacity).toBeGreaterThanOrEqual(0); expect(f.opacity).toBeLessThanOrEqual(1) }
  })
  it('zooms steadily to the end of the clip', () => {
    const v = full('motion_loop', { zoom: 20 })
    expect([0, 2.5e6, 5e6].map((at) => Number(motionAt({ loop: v }, at, 5e6).scale.toFixed(3)))).toEqual([1, 1.1, 1.2])
  })
})
