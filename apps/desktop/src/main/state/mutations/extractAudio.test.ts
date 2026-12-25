import { describe, it, expect } from 'vitest'
import { applyExtractAudio } from './extractAudio'
import { audioParams, videoClipParams } from './media'
import { locateLayer } from './helpers'
import { blankProject, type AudioParams, type Layer, type LayerParams, type MediaItem } from '../model'
import { seededGen } from '../ids'
import { root } from '../__tests__/fixtures/project'

const S = 1_000_000
function project(linked: boolean) {
  const gen = seededGen()
  const p = blankProject(gen, 't')
  p.media_pool.m = { id: 'm', kind: 'Video', metadata: { duration_us: 9 * S, video: { width: 10, height: 10 }, audio: { channels: 2 } } } as unknown as MediaItem
  const layer = (id: string, params: LayerParams): Layer => ({ id, label: null, t_start_us: 0, t_end_us: 2 * S, enabled: true, locked: false, metadata: {}, effects: [], params })
  root(p).tracks[0]!.layers = [layer('v', videoClipParams('m', S, 3 * S, { width: 10, height: 10 }))]
  if (linked) {
    root(p).tracks[0]!.layers.push(layer('a', audioParams('m', S, 3 * S)))
    root(p).links = [{ id: 'l', members: ['a', 'v'] }]
  }
  return { p, gen }
}

describe('extract audio', () => {
  it('frees the linked sound onto a track of its own', () => {
    const { p, gen } = project(true)
    const tracks = root(p).tracks.length
    expect(applyExtractAudio(p, gen, 'v').layer_id).toBe('a')
    expect(root(p).links).toEqual([])
    expect(root(p).tracks.length).toBe(tracks + 1)
    expect(locateLayer(p, 'a')!.track.id).not.toBe(locateLayer(p, 'v')!.track.id)
  })

  it('brings back the sound of a clip that has none on the timeline', () => {
    const { p, gen } = project(false)
    const made = locateLayer(p, applyExtractAudio(p, gen, 'v').layer_id)!.layer
    expect(made.params.kind).toBe('Audio')
    expect([made.t_start_us, made.t_end_us]).toEqual([0, 2 * S])
    expect([(made.params as AudioParams).src_in_us, (made.params as AudioParams).src_out_us]).toEqual([S, 3 * S])
  })
})
