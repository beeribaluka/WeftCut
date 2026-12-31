import { describe, it, expect } from 'vitest'
import { applyFrameLayers } from './frame'
import { imageOverlayParams } from './media'
import { locateLayer } from './helpers'
import { blankProject } from '../model'
import { seededGen } from '../ids'
import { root } from '../__tests__/fixtures/project'
import type { ImageOverlayParams, Layer, MediaItem } from '../model'
import { isCommandFailure } from '../errors'

// A 1000×500 picture in a 1920×1080 frame.
function project() {
  const p = blankProject(seededGen(), 't')
  p.media_pool.m = { id: 'm', kind: 'Image', metadata: { duration_us: null, video: { width: 1000, height: 500 } } } as unknown as MediaItem
  const layer: Layer = { id: 'a', label: null, t_start_us: 0, t_end_us: 1_000_000, enabled: true, locked: false, metadata: {}, effects: [],
    params: imageOverlayParams('m', { width: 1000, height: 500 }) }
  root(p).tracks[0]!.layers = [layer]
  return p
}
const params = (p: ReturnType<typeof project>) => locateLayer(p, 'a')!.layer.params as ImageOverlayParams
const xy = (p: ReturnType<typeof project>) => {
  const pos = params(p).transform.position
  if (pos.mode !== 'XY') throw new Error('not XY')
  return [pos.x, pos.y].map((a) => (a.mode === 'Static' ? a.value : NaN))
}
const scale = (p: ReturnType<typeof project>) => {
  const s = params(p).transform.scale_x
  return s.mode === 'Static' ? s.value : NaN
}

describe('applyFrameLayers', () => {
  it('fit shows the whole picture, centred', () => {
    const p = project()
    applyFrameLayers(p, ['a'], 'fit')
    expect(scale(p)).toBeCloseTo(1.92)
    expect(xy(p)).toEqual([960, 540])
  })

  it('fill covers the frame, also after a quarter turn', () => {
    const p = project()
    applyFrameLayers(p, ['a'], 'fill')
    expect(scale(p)).toBeCloseTo(2.16)
    applyFrameLayers(p, ['a'], 'rotate_90')
    applyFrameLayers(p, ['a'], 'fill')
    // Turned: 500 wide by 1000 tall before scaling.
    expect(scale(p)).toBeCloseTo(Math.max(1920 / 500, 1080 / 1000))
  })

  it('aligns one side at a time, by the box the turned picture takes up', () => {
    const p = project()
    applyFrameLayers(p, ['a'], 'center')
    applyFrameLayers(p, ['a'], 'align_left')
    expect(xy(p)).toEqual([500, 540])
    applyFrameLayers(p, ['a'], 'align_bottom')
    expect(xy(p)).toEqual([500, 830])
    applyFrameLayers(p, ['a'], 'rotate_90')
    applyFrameLayers(p, ['a'], 'align_right')
    expect(xy(p)[0]).toBeCloseTo(1920 - 250)
    expect(xy(p)[1]).toBeCloseTo(830)
    applyFrameLayers(p, ['a'], 'align_center_x')
    applyFrameLayers(p, ['a'], 'align_center_y')
    expect(xy(p).map(Math.round)).toEqual([960, 540])
  })

  it('center puts the visible crop in the middle, mirrors included', () => {
    const p = project()
    params(p).crop = { x: 0, y: 0, w: 0.5, h: 1 }
    applyFrameLayers(p, ['a'], 'center')
    // The kept left half is centred 250 px left of the pivot.
    expect(xy(p)).toEqual([1210, 540])
    params(p).flip_h = true
    applyFrameLayers(p, ['a'], 'center')
    expect(xy(p)).toEqual([710, 540])
  })

  it('reset clears scale, rotation, crop and mirrors', () => {
    const p = project()
    const q = params(p)
    q.flip_h = true
    q.crop = { x: 0, y: 0, w: 0.5, h: 1 }
    applyFrameLayers(p, ['a'], 'rotate_90')
    applyFrameLayers(p, ['a'], 'reset')
    expect(params(p).flip_h).toBe(false)
    expect(params(p).crop).toBeNull()
    expect(params(p).transform.rotation_deg).toEqual({ mode: 'Static', value: 0 })
    expect(xy(p)).toEqual([960, 540])
  })

  it('refuses a layer with no source picture and an unknown action', () => {
    const p = project()
    for (const run of [
      () => applyFrameLayers(p, ['a'], 'stretch' as never),
      () => applyFrameLayers(p, [], 'fit'),
    ]) {
      try { run(); throw new Error('expected a refusal') } catch (e) { expect(isCommandFailure(e)).toBe(true) }
    }
  })
})
