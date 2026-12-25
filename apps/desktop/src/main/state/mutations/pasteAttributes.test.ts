import { describe, it, expect } from 'vitest'
import { produce } from 'immer'
import { applyPasteAttributes } from './pasteAttributes'
import { audioParams, videoClipParams } from './media'
import { colorParams } from './add'
import { locateLayer } from './helpers'
import { blankProject, type AudioParams, type Layer, type LayerParams, type MediaItem, type VideoClipParams } from '../model'
import { seededGen } from '../ids'
import { root } from '../__tests__/fixtures/project'
import { isCommandFailure } from '../errors'

const S = 1_000_000
const fx = (id: string, kind: string) => ({ id, kind, enabled: true, params: { amount: { mode: 'Static' as const, value: 5 } } })

function project() {
  const gen = seededGen()
  const p = blankProject(gen, 't')
  p.media_pool.m = { id: 'm', kind: 'Video', metadata: { duration_us: 60 * S, video: { width: 100, height: 100 }, audio: {} } } as unknown as MediaItem
  const layer = (id: string, t0: number, t1: number, params: LayerParams): Layer => ({ id, label: null, t_start_us: t0, t_end_us: t1, enabled: true, locked: false, metadata: {}, effects: [], params })
  const video = (src: number) => videoClipParams('m', src, src + 2 * S, { width: 100, height: 100 })
  root(p).tracks[0]!.layers = [layer('a', 0, 2 * S, video(0)), layer('b', 2 * S, 4 * S, video(10 * S)), layer('c', 4 * S, 6 * S, colorParams({ r: 0, g: 0, b: 0, a: 255 }, 10, 10))]
  root(p).tracks[1]!.layers = [layer('as', 0, 2 * S, audioParams('m', 0, 2 * S)), layer('bs', 2 * S, 4 * S, audioParams('m', 10 * S, 12 * S))]
  root(p).links = [{ id: 'l1', members: ['a', 'as'] }, { id: 'l2', members: ['b', 'bs'] }]
  const a = locateLayer(p, 'a')!.layer
  ;(a.params as VideoClipParams).crop = { x: 0, y: 0, w: 0.5, h: 1 }
  ;(a.params as VideoClipParams).flip_h = true
  ;(a.params as VideoClipParams).transform.rotation_deg = { mode: 'Keyframed', extrapolate: { before: 'Hold', after: 'Hold' } as never,
    value: [{ id: 'k', t_us: 0, value: 45 } as never] }
  ;(a.params as VideoClipParams).opacity = { mode: 'Static', value: 0.5 }
  a.effects = [fx('e1', 'brightness'), fx('e2', 'blur')]
  locateLayer(p, 'b')!.layer.effects = [fx('e3', 'contrast'), fx('e4', 'sharpen')]
  ;(locateLayer(p, 'as')!.layer.params as AudioParams).gain_db = { mode: 'Static', value: -6 }
  return { p, gen }
}
const params = <T = VideoClipParams>(p: ReturnType<typeof project>['p'], id: string) => locateLayer(p, id)!.layer.params as T
const kinds = (p: ReturnType<typeof project>['p'], id: string) => locateLayer(p, id)!.layer.effects.map((e) => e.kind)

describe('paste attributes', () => {
  it('works on the draft the actor edits', () => {
    const { p, gen } = project()
    const next = produce(p, (draft) => { applyPasteAttributes(draft, gen, 'a', ['b'], ['transform', 'crop', 'opacity', 'effects', 'color', 'volume']) })
    expect(params(next, 'b').transform.rotation_deg.mode).toBe('Keyframed')
  })

  it('copies only what was ticked', () => {
    const { p, gen } = project()
    applyPasteAttributes(p, gen, 'a', ['b'], ['crop', 'opacity'])
    expect(params(p, 'b').crop).toEqual({ x: 0, y: 0, w: 0.5, h: 1 })
    expect(params(p, 'b').opacity).toEqual({ mode: 'Static', value: 0.5 })
    expect(params(p, 'b').flip_h).toBe(false)
    expect(params(p, 'b').transform.rotation_deg).toEqual({ mode: 'Static', value: 0 })
    expect(kinds(p, 'b')).toEqual(['contrast', 'sharpen'])
  })

  it('transform brings mirrors and fresh keyframes', () => {
    const { p, gen } = project()
    applyPasteAttributes(p, gen, 'a', ['b'], ['transform'])
    const rotation = params(p, 'b').transform.rotation_deg
    expect(params(p, 'b').flip_h).toBe(true)
    expect(rotation.mode).toBe('Keyframed')
    if (rotation.mode === 'Keyframed') expect(rotation.value[0]!.id).not.toBe('k')
  })

  it('color and effects replace their own group only', () => {
    const { p, gen } = project()
    applyPasteAttributes(p, gen, 'a', ['b'], ['color'])
    expect(kinds(p, 'b')).toEqual(['sharpen', 'brightness'])
    applyPasteAttributes(p, gen, 'a', ['b'], ['effects'])
    expect(kinds(p, 'b')).toEqual(['brightness', 'blur'])
  })

  it('volume goes from one linked sound to the other', () => {
    const { p, gen } = project()
    applyPasteAttributes(p, gen, 'a', ['b'], ['volume'])
    expect(params<AudioParams>(p, 'bs').gain_db).toEqual({ mode: 'Static', value: -6 })
  })

  it('reports what a kind cannot take, and refuses when nothing applies', () => {
    const { p, gen } = project()
    expect(applyPasteAttributes(p, gen, 'a', ['b', 'c'], ['crop']).skipped).toEqual([{ layer_id: 'c', attribute: 'crop' }])
    try {
      applyPasteAttributes(p, gen, 'a', ['c'], ['crop'])
      throw new Error('expected a refusal')
    } catch (e) {
      expect(isCommandFailure(e)).toBe(true)
    }
  })
})
