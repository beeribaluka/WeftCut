import { describe, it, expect } from 'vitest'
import { applyFreezeFrame, freezePoint } from './freeze'
import { videoClipParams } from './media'
import { locateLayer } from './helpers'
import { blankProject, type ImageOverlayParams, type Layer, type MediaItem, type VideoClipParams } from '../model'
import { seededGen } from '../ids'
import { root } from '../__tests__/fixtures/project'
import { isCommandFailure } from '../errors'

const S = 1_000_000

// A clip covering 0..4 s of the timeline from source 10 s, then another clip after it.
function project() {
  const gen = seededGen()
  const p = blankProject(gen, 't')
  p.media_pool.m = { id: 'm', kind: 'Video', metadata: { duration_us: 60 * S, video: { width: 1920, height: 1080 } } } as unknown as MediaItem
  const clip = (id: string, t0: number, t1: number, src: number): Layer => ({
    id, label: null, t_start_us: t0, t_end_us: t1, enabled: true, locked: false, metadata: {},
    effects: id === 'a' ? [{ id: 'fx', kind: 'brightness', enabled: true, params: { amount: { mode: 'Static', value: 20 } } }] : [],
    params: videoClipParams('m', src, src + (t1 - t0), { width: 1920, height: 1080 }),
  })
  root(p).tracks[0]!.layers = [clip('a', 0, 4 * S, 10 * S), clip('b', 4 * S, 6 * S, 0)]
  const a = root(p).tracks[0]!.layers[0]!.params as VideoClipParams
  a.flip_h = true
  a.crop = { x: 0.1, y: 0, w: 0.8, h: 1 }
  return { p, gen }
}
const at = (p: ReturnType<typeof project>['p'], id: string) => locateLayer(p, id)!.layer

describe('freeze frame', () => {
  it('shows the source instant under the point, and the last frame at the clip end', () => {
    const { p } = project()
    expect(freezePoint(p, 'a', S).srcUs).toBe(11 * S)
    const end = freezePoint(p, 'a', 4 * S)
    expect(end.atUs).toBe(4 * S)
    // One composition frame before the end.
    expect(end.srcUs).toBeGreaterThan(13.9 * S)
    expect(end.srcUs).toBeLessThan(14 * S)
  })

  it('insert cuts the clip, pushes what follows and keeps framing and effects', () => {
    const { p, gen } = project()
    const made = applyFreezeFrame(p, gen, 'a', S, 2 * S, 'insert', 'still')
    const spans = root(p).tracks[0]!.layers.map((l) => [l.t_start_us, l.t_end_us]).sort((x, y) => x[0]! - y[0]!)
    expect(spans).toEqual([[0, S], [S, 3 * S], [3 * S, 6 * S], [6 * S, 8 * S]])
    const still = at(p, made.layer_id)
    const params = still.params as ImageOverlayParams
    expect(params.kind).toBe('ImageOverlay')
    expect(params.media).toBe('still')
    expect(params.flip_h).toBe(true)
    expect(params.crop).toEqual({ x: 0.1, y: 0, w: 0.8, h: 1 })
    expect(still.effects).toHaveLength(1)
    expect(still.effects[0]!.id).not.toBe('fx')
    expect(still.effects[0]!.params.amount).toEqual({ mode: 'Static', value: 20 })
    // The source clip still reads the same media from the same point.
    expect((at(p, 'a').params as VideoClipParams).src_in_us).toBe(10 * S)
  })

  it('at the end inserts after the clip without cutting it', () => {
    const { p, gen } = project()
    const made = applyFreezeFrame(p, gen, 'a', 4 * S, S, 'insert', 'still')
    expect([made.t_start_us, made.t_end_us]).toEqual([4 * S, 5 * S])
    expect(at(p, 'a').t_end_us).toBe(4 * S)
    expect(at(p, 'b').t_start_us).toBe(5 * S)
  })

  it('overlay opens a track above and moves nothing', () => {
    const { p, gen } = project()
    const tracks = root(p).tracks.length
    const made = applyFreezeFrame(p, gen, 'a', S, 2 * S, 'overlay', 'still')
    expect(root(p).tracks.length).toBe(tracks + 1)
    expect(made.track_id).not.toBe(root(p).tracks[0]!.id)
    expect(at(p, 'a').t_end_us).toBe(4 * S)
    expect(at(p, 'b').t_start_us).toBe(4 * S)
  })

  it('refuses a point outside the clip', () => {
    const { p, gen } = project()
    try {
      applyFreezeFrame(p, gen, 'a', 5 * S, S, 'insert', 'still')
      throw new Error('expected a refusal')
    } catch (e) {
      expect(isCommandFailure(e)).toBe(true)
    }
  })
})
