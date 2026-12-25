import { describe, it, expect } from 'vitest'
import { upgradeWire } from './migrate'

describe('v8 → v9: images gain crop and mirrors', () => {
  const wire = () => ({
    schema_version: 8,
    compositions: { c: { tracks: [{ layers: [
      { params: { kind: 'ImageOverlay', media: 'm' } },
      { params: { kind: 'VideoClip', media: 'v', crop: null, flip_h: true, flip_v: false } },
    ] }] } },
  })

  it('writes the defaults on image layers and leaves video clips alone', () => {
    const input = wire()
    const { wire: out } = upgradeWire(input, 8, 9)
    const layers = (out as ReturnType<typeof wire>).compositions.c.tracks[0]!.layers
    expect(layers[0]!.params).toEqual({ kind: 'ImageOverlay', media: 'm', crop: null, flip_h: false, flip_v: false })
    expect(layers[1]!.params).toEqual(input.compositions.c.tracks[0]!.layers[1]!.params)
  })
})
