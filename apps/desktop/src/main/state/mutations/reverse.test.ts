import { describe, it, expect } from 'vitest'
import { applyReverseClip, applyUnreverseClip, reverseRecord } from './reverse'
import { audioParams, videoClipParams } from './media'
import { applySplitLayer } from './split'
import { locateLayer } from './helpers'
import { blankProject, type AudioParams, type Layer, type LayerParams, type MediaItem, type Project, type VideoClipParams } from '../model'
import { seededGen } from '../ids'
import { root } from '../__tests__/fixtures/project'
import { isCommandFailure } from '../errors'

const S = 1_000_000

/** A linked clip and its sound on 0..2 s of the timeline from source 3..5 s. The
 *  reversed copy covers source 2..6 s. */
function project() {
  const gen = seededGen()
  const p = blankProject(gen, 't')
  const media = (id: string, duration: number) => ({ id, kind: 'Video', metadata: { duration_us: duration, video: { width: 10, height: 10 }, audio: { channels: 2 } } } as unknown as MediaItem)
  p.media_pool.m = media('m', 10 * S)
  p.media_pool.r = media('r', 4 * S)
  const layer = (id: string, params: LayerParams): Layer => ({ id, label: null, t_start_us: 0, t_end_us: 2 * S, enabled: true, locked: false, metadata: {}, effects: [], params })
  root(p).tracks[0]!.layers = [layer('v', videoClipParams('m', 3 * S, 5 * S, { width: 10, height: 10 })), layer('a', audioParams('m', 3 * S, 5 * S))]
  root(p).links = [{ id: 'l', members: ['a', 'v'] }]
  return { p, gen }
}
const params = (p: Project, id: string) => locateLayer(p, id)!.layer.params as VideoClipParams | AudioParams
const window = (p: Project, id: string) => { const x = params(p, id); return [x.media, x.src_in_us, x.src_out_us] }

describe('reverse clip', () => {
  it('moves the picture and its sound to the mirrored window, and back', () => {
    const { p } = project()
    expect(applyReverseClip(p, 'v', 'r', 6 * S, 'reverse').audio_layer_ids).toEqual(['a'])
    // Source 3..5 s is 1..3 s of a file that counts back from 6 s.
    expect(window(p, 'v')).toEqual(['r', S, 3 * S])
    expect(window(p, 'a')).toEqual(['r', S, 3 * S])
    expect(reverseRecord(locateLayer(p, 'v')!.layer)?.media).toBe('m')
    applyUnreverseClip(p, 'v')
    expect(window(p, 'v')).toEqual(['m', 3 * S, 5 * S])
    expect(window(p, 'a')).toEqual(['m', 3 * S, 5 * S])
    expect(locateLayer(p, 'v')!.layer.metadata).toEqual({})
  })

  it('mute leaves the sound on its source, silent, and restores it', () => {
    const { p } = project()
    applyReverseClip(p, 'v', 'r', 6 * S, 'mute')
    expect(window(p, 'a')).toEqual(['m', 3 * S, 5 * S])
    expect((params(p, 'a') as AudioParams).mute).toBe(true)
    applyUnreverseClip(p, 'v')
    expect((params(p, 'a') as AudioParams).mute).toBe(false)
  })

  it('a half split off a reversed clip goes forward to its own stretch', () => {
    const { p, gen } = project()
    applyReverseClip(p, 'v', 'r', 6 * S, 'reverse')
    applySplitLayer(p, gen, 'v', S / 2, false)
    const right = root(p).tracks[0]!.layers.find((l) => l.params.kind === 'VideoClip' && l.t_start_us === S / 2)!
    applyUnreverseClip(p, right.id)
    // Timeline 0.5..2 s showed source 4.5 s back to 3 s.
    expect(window(p, right.id)).toEqual(['m', 3 * S, 4.5 * S])
  })

  it('keeps an anchored marker on the same picture', () => {
    const { p } = project()
    root(p).markers = [{ id: 'mk', t_us: S / 2, end_t_us: null, label: 'x', note: null, anchor: { layer: 'v', src_us: 3.5 * S } } as never]
    applyReverseClip(p, 'v', 'r', 6 * S, 'reverse')
    expect(root(p).markers[0]!.anchor!.src_us).toBe(2.5 * S)
    applyUnreverseClip(p, 'v')
    expect(root(p).markers[0]!.anchor!.src_us).toBe(3.5 * S)
  })

  it('refuses a second reverse, a locked track and a clip trimmed past the copy', () => {
    const { p } = project()
    const refuses = (work: () => unknown) => {
      try { work() } catch (e) { return isCommandFailure(e) }
      return false
    }
    expect(refuses(() => applyReverseClip(p, 'v', 'r', 4 * S, 'reverse'))).toBe(true)
    root(p).tracks[0]!.locked = true
    expect(refuses(() => applyReverseClip(p, 'v', 'r', 6 * S, 'reverse'))).toBe(true)
    root(p).tracks[0]!.locked = false
    applyReverseClip(p, 'v', 'r', 6 * S, 'reverse')
    expect(refuses(() => applyReverseClip(p, 'v', 'r', 6 * S, 'reverse'))).toBe(true)
    expect(refuses(() => applyUnreverseClip(p, 'a'))).toBe(true)
  })
})
